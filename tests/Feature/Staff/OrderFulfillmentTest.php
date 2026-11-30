<?php

namespace Tests\Feature\Staff;

use App\Enums\CarStatus;
use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\PaymentType;
use App\Models\Order;
use App\Models\User;
use App\Notifications\OrderStatusChanged;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class OrderFulfillmentTest extends TestCase
{
    use RefreshDatabase;

    private User $sales;

    protected function setUp(): void
    {
        parent::setUp();

        Notification::fake();
        $this->sales = User::factory()->sales()->create();
    }

    private function order(OrderStatus $status): Order
    {
        return Order::factory()->create(['status' => $status]);
    }

    private function move(Order $order, string $status, ?string $note = null)
    {
        return $this->actingAs($this->sales)->post(route('dashboard.orders.status', $order), array_filter(['status' => $status, 'note' => $note]));
    }

    public function test_index_filters_by_status_and_search(): void
    {
        $paid = $this->order(OrderStatus::BookingPaid);
        $this->order(OrderStatus::PendingPayment);

        $this->actingAs($this->sales)->get(route('dashboard.orders.index', ['status' => 'booking_paid']))
            ->assertInertia(fn (Assert $page) => $page->component('dashboard/orders/index')->has('items.data', 1)->where('items.data.0.code', $paid->code));

        $this->actingAs($this->sales)->get(route('dashboard.orders.index', ['q' => $paid->code]))
            ->assertInertia(fn (Assert $page) => $page->has('items.data', 1));
    }

    public function test_show_offers_only_valid_next_steps(): void
    {
        $order = $this->order(OrderStatus::BookingPaid);

        $this->actingAs($this->sales)->get(route('dashboard.orders.show', $order))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard/orders/show')
                ->where('order.code', $order->code)
                ->where('actions.next', [['value' => 'processing', 'label' => 'Diproses']])
                ->where('actions.can_cancel', true)
                ->where('actions.can_settle', false)
                ->where('actions.can_assign', true)
                ->where('settlement.default_amount', $order->subtotal - $order->booking_fee));
    }

    public function test_assign_sets_the_current_staff(): void
    {
        $order = $this->order(OrderStatus::BookingPaid);

        $this->actingAs($this->sales)->post(route('dashboard.orders.assign', $order))->assertRedirect();

        $this->assertSame($this->sales->id, $order->fresh()->sales_id);
    }

    public function test_full_processing_flow_to_completed_with_settlement(): void
    {
        $order = $this->order(OrderStatus::BookingPaid);

        $this->move($order, 'processing')->assertSessionHasNoErrors();
        $this->assertSame(OrderStatus::Processing, $order->fresh()->status);
        $this->assertSame($this->sales->id, $order->fresh()->sales_id);

        $this->move($order, 'ready');
        $this->assertSame(OrderStatus::Ready, $order->fresh()->status);

        $this->actingAs($this->sales)->post(route('dashboard.orders.settle', $order), [
            'amount' => $order->subtotal - $order->booking_fee,
            'bank_destination' => 'Leasing',
            'sender_name' => 'PT Leasing Maju',
            'sender_bank' => 'BCA',
            'transfer_date' => now()->toDateString(),
        ])->assertSessionHasNoErrors();

        $order->refresh();
        $this->assertSame(OrderStatus::Completed, $order->status);
        $settlement = $order->payments()->firstOrFail();
        $this->assertSame(PaymentType::Remaining, $settlement->type);
        $this->assertSame(PaymentStatus::Approved, $settlement->status);
        $this->assertNull($settlement->proof_path);
        $this->assertSame(['processing', 'ready', 'completed'], $order->histories()->pluck('status')->map->value->all());
        Notification::assertSentToTimes($order->user, OrderStatusChanged::class, 3);
    }

    public function test_settlement_requires_ready_status_and_valid_data(): void
    {
        $order = $this->order(OrderStatus::Processing);

        $this->actingAs($this->sales)->post(route('dashboard.orders.settle', $order), [
            'amount' => 1000, 'bank_destination' => 'BCA', 'sender_name' => 'Budi', 'sender_bank' => 'BCA', 'transfer_date' => now()->toDateString(),
        ])->assertRedirect();
        $this->assertSame(OrderStatus::Processing, $order->fresh()->status);
        $this->assertSame(0, $order->payments()->count());

        $ready = $this->order(OrderStatus::Ready);
        $this->actingAs($this->sales)->post(route('dashboard.orders.settle', $ready), [
            'amount' => 0, 'bank_destination' => 'Bank Hantu', 'sender_name' => '', 'sender_bank' => 'B', 'transfer_date' => now()->addDay()->toDateString(),
        ])->assertSessionHasErrors(['amount', 'bank_destination', 'sender_name', 'sender_bank', 'transfer_date']);
        $this->assertSame(OrderStatus::Ready, $ready->fresh()->status);
    }

    public function test_invalid_or_payment_only_transitions_are_refused(): void
    {
        $pending = $this->order(OrderStatus::PendingPayment);
        $this->move($pending, 'processing')->assertRedirect();
        $this->assertSame(OrderStatus::PendingPayment, $pending->fresh()->status);

        $this->move($pending, 'booking_paid')->assertSessionHasErrors('status');
        $this->move($pending, 'completed')->assertSessionHasErrors('status');
        $this->assertSame(OrderStatus::PendingPayment, $pending->fresh()->status);
        Notification::assertNothingSent();
    }

    public function test_cancel_requires_reason_and_returns_stock_after_booking(): void
    {
        $order = $this->order(OrderStatus::Processing);
        $car = $order->configuration->car()->firstOrFail();
        $car->update(['stock' => 0, 'status' => CarStatus::SoldOut]);

        $this->move($order, 'cancelled')->assertSessionHasErrors('note');
        $this->assertSame(OrderStatus::Processing, $order->fresh()->status);

        $this->move($order, 'cancelled', 'Customer membatalkan')->assertSessionHasNoErrors();

        $this->assertSame(OrderStatus::Cancelled, $order->fresh()->status);
        $this->assertSame(1, $car->fresh()->stock);
        $this->assertSame(CarStatus::Published, $car->fresh()->status);
        Notification::assertSentTo($order->user, OrderStatusChanged::class, fn (OrderStatusChanged $n) => $n->note === 'Customer membatalkan');
    }

    public function test_cancelling_before_booking_leaves_stock_alone(): void
    {
        $order = $this->order(OrderStatus::PendingPayment);
        $car = $order->configuration->car()->firstOrFail();
        $stock = $car->stock;

        $this->move($order, 'cancelled', 'Tidak dibayar');

        $this->assertSame(OrderStatus::Cancelled, $order->fresh()->status);
        $this->assertSame($stock, $car->fresh()->stock);
    }

    public function test_customer_sees_the_new_status_in_the_timeline(): void
    {
        $order = $this->order(OrderStatus::BookingPaid);
        $this->move($order, 'processing');

        $this->actingAs($order->user)->get(route('account.orders.show', $order))
            ->assertInertia(fn (Assert $page) => $page
                ->where('order.status.value', 'processing')
                ->where('order.timeline.0.status', 'processing'));
    }

    public function test_customers_cannot_reach_staff_order_routes(): void
    {
        $order = $this->order(OrderStatus::BookingPaid);
        $customer = $order->user;

        $this->actingAs($customer)->get(route('dashboard.orders.index'))->assertForbidden();
        $this->actingAs($customer)->get(route('dashboard.orders.show', $order))->assertForbidden();
        $this->actingAs($customer)->post(route('dashboard.orders.status', $order), ['status' => 'processing'])->assertForbidden();
        $this->assertSame(OrderStatus::BookingPaid, $order->fresh()->status);
    }
}
