<?php

namespace Tests\Feature\Staff;

use App\Enums\CarStatus;
use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Car;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Notifications\PaymentApproved;
use App\Notifications\PaymentRejected;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PaymentVerificationTest extends TestCase
{
    use RefreshDatabase;

    private User $sales;

    private Order $order;

    private Payment $payment;

    protected function setUp(): void
    {
        parent::setUp();

        Notification::fake();
        $this->sales = User::factory()->sales()->create();
        $this->order = Order::factory()->waitingVerification()->create();
        $this->payment = Payment::factory()->create(['order_id' => $this->order->id]);
    }

    private function car(): Car
    {
        return $this->order->configuration->car()->firstOrFail();
    }

    public function test_queue_lists_submitted_payments_with_proof_link(): void
    {
        Payment::factory()->rejected()->create();

        $this->actingAs($this->sales)->get(route('dashboard.payments.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard/payments/index')
                ->has('items.data', 1)
                ->where('items.data.0.id', $this->payment->id)
                ->where('items.data.0.order.code', $this->order->code)
                ->where('items.data.0.can_verify', true)
                ->where('items.data.0.proof_url', "/payments/{$this->payment->id}/proof")
                ->where('counts.submitted', 1)
                ->where('counts.rejected', 1));
    }

    public function test_approve_marks_payment_books_order_takes_stock_and_mails_customer(): void
    {
        $car = $this->car();
        $car->update(['stock' => 2]);

        $this->actingAs($this->sales)->post(route('dashboard.payments.approve', $this->payment))->assertRedirect();

        $this->payment->refresh();
        $this->order->refresh();
        $this->assertSame(PaymentStatus::Approved, $this->payment->status);
        $this->assertSame($this->sales->id, $this->payment->verified_by);
        $this->assertNotNull($this->payment->verified_at);
        $this->assertSame(OrderStatus::BookingPaid, $this->order->status);
        $this->assertSame($this->sales->id, $this->order->sales_id);
        $this->assertSame('Pembayaran booking fee disetujui', $this->order->histories()->latest('id')->value('note'));
        $this->assertSame(1, $car->fresh()->stock);
        Notification::assertSentTo($this->order->user, PaymentApproved::class);
    }

    public function test_approving_the_last_unit_marks_the_car_sold_out(): void
    {
        $car = $this->car();
        $car->update(['stock' => 1]);

        $this->actingAs($this->sales)->post(route('dashboard.payments.approve', $this->payment));

        $this->assertSame(0, $car->fresh()->stock);
        $this->assertSame(CarStatus::SoldOut, $car->fresh()->status);
    }

    public function test_reject_requires_reason_then_returns_order_to_pending_payment(): void
    {
        $this->actingAs($this->sales)->post(route('dashboard.payments.reject', $this->payment), ['rejection_note' => ''])
            ->assertSessionHasErrors('rejection_note');
        $this->assertSame(OrderStatus::WaitingVerification, $this->order->fresh()->status);

        $this->actingAs($this->sales)->post(route('dashboard.payments.reject', $this->payment), ['rejection_note' => 'Nominal tidak sesuai'])
            ->assertRedirect();

        $this->assertSame(PaymentStatus::Rejected, $this->payment->fresh()->status);
        $this->assertSame('Nominal tidak sesuai', $this->payment->fresh()->rejection_note);
        $this->assertSame(OrderStatus::PendingPayment, $this->order->fresh()->status);
        Notification::assertSentTo($this->order->user, PaymentRejected::class, fn (PaymentRejected $n) => $n->reason === 'Nominal tidak sesuai');
    }

    public function test_rejected_customer_sees_the_reason_and_may_upload_again(): void
    {
        $this->actingAs($this->sales)->post(route('dashboard.payments.reject', $this->payment), ['rejection_note' => 'Bukti buram']);

        $this->actingAs($this->order->user)->get(route('account.orders.show', $this->order))
            ->assertInertia(fn (Assert $page) => $page
                ->where('order.rejection_note', 'Bukti buram')
                ->where('order.can_upload', true));
    }

    public function test_payment_cannot_be_verified_twice(): void
    {
        $this->actingAs($this->sales)->post(route('dashboard.payments.approve', $this->payment));
        $stock = $this->car()->fresh()->stock;

        $this->actingAs($this->sales)->post(route('dashboard.payments.approve', $this->payment))->assertRedirect();
        $this->actingAs($this->sales)->post(route('dashboard.payments.reject', $this->payment), ['rejection_note' => 'Terlambat'])->assertRedirect();

        $this->assertSame(PaymentStatus::Approved, $this->payment->fresh()->status);
        $this->assertSame(OrderStatus::BookingPaid, $this->order->fresh()->status);
        $this->assertSame($stock, $this->car()->fresh()->stock);
        $this->assertSame(1, $this->order->histories()->count());
    }

    public function test_admin_may_verify_but_customers_and_guests_may_not(): void
    {
        $customer = User::factory()->customer()->create();

        $this->post(route('dashboard.payments.approve', $this->payment))->assertRedirect(route('login'));
        $this->actingAs($customer)->post(route('dashboard.payments.approve', $this->payment))->assertForbidden();
        $this->actingAs($customer)->get(route('dashboard.payments.index'))->assertForbidden();
        $this->assertSame(PaymentStatus::Submitted, $this->payment->fresh()->status);

        $this->actingAs(User::factory()->admin()->create())->post(route('dashboard.payments.approve', $this->payment));
        $this->assertSame(PaymentStatus::Approved, $this->payment->fresh()->status);
    }
}
