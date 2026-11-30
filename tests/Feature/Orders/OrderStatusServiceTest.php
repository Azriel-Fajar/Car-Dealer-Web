<?php

namespace Tests\Feature\Orders;

use App\Enums\OrderStatus;
use App\Exceptions\InvalidOrderTransition;
use App\Models\Order;
use App\Models\User;
use App\Services\OrderCode;
use App\Services\OrderStatusService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class OrderStatusServiceTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return array<string, array{OrderStatus, OrderStatus}>
     */
    public static function allowedEdges(): array
    {
        $edges = [];
        foreach (OrderStatusService::ALLOWED as $from => $targets) {
            foreach ($targets as $to) {
                $edges["$from -> {$to->value}"] = [OrderStatus::from($from), $to];
            }
        }

        return $edges;
    }

    /**
     * @return array<string, array{OrderStatus, OrderStatus}>
     */
    public static function invalidEdges(): array
    {
        return [
            'pending_payment -> booking_paid' => [OrderStatus::PendingPayment, OrderStatus::BookingPaid],
            'completed -> cancelled' => [OrderStatus::Completed, OrderStatus::Cancelled],
            'cancelled -> pending_payment' => [OrderStatus::Cancelled, OrderStatus::PendingPayment],
            'ready -> processing' => [OrderStatus::Ready, OrderStatus::Processing],
        ];
    }

    public function test_allowed_edges_cover_the_ruling(): void
    {
        $this->assertCount(11, self::allowedEdges());
    }

    #[DataProvider('allowedEdges')]
    public function test_allowed_transition_writes_one_history_row(OrderStatus $from, OrderStatus $to): void
    {
        $order = Order::factory()->create(['status' => $from]);
        $staff = User::factory()->create();

        $result = (new OrderStatusService)->transition($order, $to, $staff, 'Catatan');

        $this->assertSame($to, $result->fresh()->status);
        $this->assertCount(1, $order->histories);
        $history = $order->histories->first();
        $this->assertSame($to, $history->status);
        $this->assertSame($staff->id, $history->changed_by);
        $this->assertSame('Catatan', $history->note);
    }

    #[DataProvider('invalidEdges')]
    public function test_invalid_transition_throws_and_writes_nothing(OrderStatus $from, OrderStatus $to): void
    {
        $order = Order::factory()->create(['status' => $from]);

        try {
            (new OrderStatusService)->transition($order, $to, null);
            $this->fail('Expected InvalidOrderTransition.');
        } catch (InvalidOrderTransition $e) {
            $this->assertSame("Status {$from->label()} tidak bisa diubah ke {$to->label()}.", $e->getMessage());
        }

        $this->assertSame($from, $order->fresh()->status);
        $this->assertCount(0, $order->histories);
    }

    public function test_record_writes_current_status(): void
    {
        $order = Order::factory()->create();

        (new OrderStatusService)->record($order, $order->user, 'Pesanan dibuat');

        $history = $order->histories()->firstOrFail();
        $this->assertSame(OrderStatus::PendingPayment, $history->status);
        $this->assertSame('Pesanan dibuat', $history->note);
        $this->assertSame($order->user_id, $history->changed_by);
    }

    public function test_order_code_sequence_restarts_monthly(): void
    {
        $nov = Carbon::create(2026, 11, 15);

        $this->assertSame('PM-2611-0001', OrderCode::next($nov));

        foreach (range(1, 3) as $_) {
            Order::factory()->create(['created_at' => $nov]);
        }

        $this->assertSame('PM-2611-0004', OrderCode::next($nov));
        $this->assertSame('PM-2612-0001', OrderCode::next(Carbon::create(2026, 12, 1)));
    }
}
