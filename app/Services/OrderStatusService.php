<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Exceptions\InvalidOrderTransition;
use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class OrderStatusService
{
    /** @var array<string, list<OrderStatus>> */
    public const ALLOWED = [
        'pending_payment' => [OrderStatus::WaitingVerification, OrderStatus::Cancelled],
        'waiting_verification' => [OrderStatus::BookingPaid, OrderStatus::PendingPayment, OrderStatus::Cancelled],
        'booking_paid' => [OrderStatus::Processing, OrderStatus::Cancelled],
        'processing' => [OrderStatus::Ready, OrderStatus::Cancelled],
        'ready' => [OrderStatus::Completed, OrderStatus::Cancelled],
        'completed' => [],
        'cancelled' => [],
    ];

    public function canTransition(OrderStatus $from, OrderStatus $to): bool
    {
        return in_array($to, self::ALLOWED[$from->value], true);
    }

    public function transition(Order $order, OrderStatus $to, ?User $by, ?string $note = null): Order
    {
        $from = $order->status;

        if (! $this->canTransition($from, $to)) {
            throw InvalidOrderTransition::between($from, $to);
        }

        DB::transaction(function () use ($order, $to, $by, $note): void {
            $order->status = $to;
            $order->save();
            $this->record($order, $by, $note);
        });

        return $order;
    }

    /**
     * Write the order's current status as a history row.
     */
    public function record(Order $order, ?User $by, ?string $note): void
    {
        $history = new OrderStatusHistory(['note' => $note === null ? null : mb_substr($note, 0, 255)]);
        $history->order_id = $order->id;
        $history->status = $order->status;
        $history->changed_by = $by?->id;
        $history->save();
    }
}
