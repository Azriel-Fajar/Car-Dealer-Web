<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\PaymentType;
use App\Exceptions\InvalidOrderTransition;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Notifications\PaymentApproved;
use App\Notifications\PaymentRejected;
use Illuminate\Support\Facades\DB;

class PaymentVerificationService
{
    public function __construct(
        private OrderStatusService $statuses,
        private CarStockService $stock,
    ) {}

    /**
     * @throws InvalidOrderTransition when the payment or its order is no longer awaiting verification
     */
    public function approve(Payment $payment, User $staff): Order
    {
        $order = DB::transaction(function () use ($payment, $staff): Order {
            [$payment, $order] = $this->lockPending($payment);

            $payment->status = PaymentStatus::Approved;
            $payment->verified_by = $staff->id;
            $payment->verified_at = now();
            $payment->save();

            $order->sales_id ??= $staff->id;
            $this->statuses->transition($order, OrderStatus::BookingPaid, $staff, 'Pembayaran booking fee disetujui');
            $this->stock->reserve($order);

            return $order;
        });

        $order->user->notify(new PaymentApproved($order));

        return $order;
    }

    /**
     * @throws InvalidOrderTransition when the payment or its order is no longer awaiting verification
     */
    public function reject(Payment $payment, User $staff, string $note): Order
    {
        $order = DB::transaction(function () use ($payment, $staff, $note): Order {
            [$payment, $order] = $this->lockPending($payment);

            $payment->status = PaymentStatus::Rejected;
            $payment->verified_by = $staff->id;
            $payment->verified_at = now();
            $payment->rejection_note = mb_substr($note, 0, 255);
            $payment->save();

            $this->statuses->transition($order, OrderStatus::PendingPayment, $staff, 'Bukti transfer ditolak: '.$note);

            return $order;
        });

        $order->user->notify(new PaymentRejected($order, $note));

        return $order;
    }

    /**
     * @return array{0: Payment, 1: Order}
     */
    private function lockPending(Payment $payment): array
    {
        $order = Order::query()->lockForUpdate()->findOrFail($payment->order_id);
        $payment = Payment::query()->lockForUpdate()->findOrFail($payment->id);

        if ($payment->type !== PaymentType::BookingFee || $payment->status !== PaymentStatus::Submitted || $order->status !== OrderStatus::WaitingVerification) {
            throw new InvalidOrderTransition('Pembayaran ini sudah diverifikasi atau pesanannya tidak lagi menunggu verifikasi.');
        }

        return [$payment, $order];
    }
}
