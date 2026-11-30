<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\PaymentType;
use App\Exceptions\InvalidOrderTransition;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Notifications\OrderStatusChanged;
use Illuminate\Support\Facades\DB;

/**
 * Staff-side order processing after the booking fee is paid.
 */
class OrderFulfillmentService
{
    /** Statuses staff may move an order to directly; the rest come from payments. */
    public const STAFF_TARGETS = [OrderStatus::Processing, OrderStatus::Ready, OrderStatus::Cancelled];

    /** Statuses at which the booked unit has already been taken from stock. */
    private const STOCK_RESERVED = [OrderStatus::BookingPaid, OrderStatus::Processing, OrderStatus::Ready];

    public function __construct(
        private OrderStatusService $statuses,
        private CarStockService $stock,
    ) {}

    public function assign(Order $order, User $staff): Order
    {
        return DB::transaction(function () use ($order, $staff): Order {
            $locked = Order::query()->lockForUpdate()->findOrFail($order->id);
            $locked->sales_id = $staff->id;
            $locked->save();

            return $locked;
        });
    }

    /**
     * @throws InvalidOrderTransition
     */
    public function move(Order $order, OrderStatus $to, User $staff, ?string $note = null): Order
    {
        if (! in_array($to, self::STAFF_TARGETS, true)) {
            throw new InvalidOrderTransition('Status ini tidak bisa diubah manual.');
        }

        $order = DB::transaction(function () use ($order, $to, $staff, $note): Order {
            $locked = Order::query()->lockForUpdate()->findOrFail($order->id);
            $from = $locked->status;
            $locked->sales_id ??= $staff->id;

            $this->statuses->transition($locked, $to, $staff, $note ?? $this->defaultNote($to));

            if ($to === OrderStatus::Cancelled && in_array($from, self::STOCK_RESERVED, true)) {
                $this->stock->release($locked);
            }

            return $locked;
        });

        $order->user->notify(new OrderStatusChanged($order, $note));

        return $order;
    }

    /**
     * Record the manual settlement of the remaining price and complete the order.
     *
     * @param  array{amount: int|string, sender_name: string, sender_bank: string, bank_destination: string, transfer_date: string}  $data
     *
     * @throws InvalidOrderTransition
     */
    public function settle(Order $order, User $staff, array $data): Order
    {
        $order = DB::transaction(function () use ($order, $staff, $data): Order {
            $locked = Order::query()->lockForUpdate()->findOrFail($order->id);

            if ($locked->status !== OrderStatus::Ready) {
                throw new InvalidOrderTransition('Pelunasan hanya bisa dicatat saat unit siap.');
            }

            $payment = new Payment([
                'bank_destination' => $data['bank_destination'],
                'sender_name' => $data['sender_name'],
                'sender_bank' => $data['sender_bank'],
                'transfer_date' => $data['transfer_date'],
            ]);
            $payment->order_id = $locked->id;
            $payment->type = PaymentType::Remaining;
            $payment->amount = (int) $data['amount'];
            $payment->status = PaymentStatus::Approved;
            $payment->verified_by = $staff->id;
            $payment->verified_at = now();
            $payment->save();

            $locked->sales_id ??= $staff->id;
            $this->statuses->transition($locked, OrderStatus::Completed, $staff, 'Pelunasan dicatat, unit diserahkan');

            return $locked;
        });

        $order->user->notify(new OrderStatusChanged($order));

        return $order;
    }

    private function defaultNote(OrderStatus $to): string
    {
        return match ($to) {
            OrderStatus::Processing => 'Pesanan diproses (verifikasi dokumen)',
            OrderStatus::Ready => 'Unit siap diserahkan',
            default => 'Status diperbarui',
        };
    }
}
