<?php

namespace Tests\Feature\Account;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Services\OrderStatusService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class OrderPageTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_sees_only_own_orders_in_index(): void
    {
        $customer = User::factory()->customer()->create();
        $mine = Order::factory()->create(['user_id' => $customer->id]);
        Order::factory()->create();

        $this->actingAs($customer)
            ->get(route('account.orders.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('account/orders/index')
                ->has('orders.data', 1)
                ->where('orders.data.0.code', $mine->code)
                ->where('orders.data.0.status.value', 'pending_payment')
                ->where('orders.data.0.status.label', 'Menunggu Pembayaran')
                ->where('orders.data.0.status.tone', 'warning'));
    }

    public function test_owner_sees_order_detail_with_timeline_and_bank_accounts(): void
    {
        $customer = User::factory()->customer()->create();
        $order = Order::factory()->create(['user_id' => $customer->id]);
        app(OrderStatusService::class)->record($order, $customer, 'Pesanan dibuat');

        $this->actingAs($customer)
            ->get(route('account.orders.show', $order))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('account/orders/show')
                ->where('order.code', $order->code)
                ->where('order.booking_fee', 5_000_000)
                ->where('order.can_upload', true)
                ->where('order.rejection_note', null)
                ->has('order.timeline', 1)
                ->where('order.timeline.0.status', 'pending_payment')
                ->where('order.timeline.0.note', 'Pesanan dibuat')
                ->has('order.payments', 0)
                ->where('bank_accounts', config('dealer.bank_accounts')));
    }

    public function test_other_customer_cannot_view_order(): void
    {
        $order = Order::factory()->create();

        $this->actingAs(User::factory()->customer()->create())
            ->get(route('account.orders.show', $order))
            ->assertForbidden();
    }

    public function test_can_upload_only_while_pending_payment(): void
    {
        $customer = User::factory()->customer()->create();
        $order = Order::factory()->waitingVerification()->create(['user_id' => $customer->id]);

        $this->actingAs($customer)
            ->get(route('account.orders.show', $order))
            ->assertInertia(fn (Assert $page) => $page->where('order.can_upload', false));
    }

    public function test_rejected_payment_note_is_surfaced(): void
    {
        $customer = User::factory()->customer()->create();
        $order = Order::factory()->create(['user_id' => $customer->id]);
        Payment::factory()->rejected('Nominal tidak sesuai.')->create(['order_id' => $order->id]);

        $this->actingAs($customer)
            ->get(route('account.orders.show', $order))
            ->assertInertia(fn (Assert $page) => $page
                ->where('order.rejection_note', 'Nominal tidak sesuai.')
                ->where('order.can_upload', true)
                ->has('order.payments', 1)
                ->where('order.payments.0.status', 'rejected')
                ->where('order.payments.0.proof_url', route('payments.proof', Payment::query()->firstOrFail(), false)));
    }

    public function test_guest_is_redirected_and_staff_is_forbidden(): void
    {
        $order = Order::factory()->create();

        $this->get(route('account.orders.index'))->assertRedirect(route('login'));
        $this->actingAs(User::factory()->sales()->create())
            ->get(route('account.orders.show', $order))
            ->assertForbidden();
    }

    public function test_status_is_a_valid_enum_for_pill(): void
    {
        $this->assertSame('warning', OrderStatus::PendingPayment->tone());
    }

    public function test_customer_cancels_own_pending_order_only(): void
    {
        $customer = User::factory()->customer()->create();
        $order = Order::factory()->create(['user_id' => $customer->id]);

        $this->actingAs(User::factory()->customer()->create())
            ->post(route('account.orders.cancel', $order))
            ->assertForbidden();

        $this->actingAs($customer)
            ->post(route('account.orders.cancel', $order))
            ->assertRedirect(route('account.orders.show', $order));

        $this->assertSame(OrderStatus::Cancelled, $order->fresh()->status);

        $this->actingAs($customer)
            ->post(route('account.orders.cancel', $order))
            ->assertForbidden();
    }

    public function test_customer_cannot_cancel_after_proof_submitted(): void
    {
        $customer = User::factory()->customer()->create();
        $order = Order::factory()->create(['user_id' => $customer->id, 'status' => OrderStatus::WaitingVerification]);

        $this->actingAs($customer)
            ->post(route('account.orders.cancel', $order))
            ->assertForbidden();
    }
}
