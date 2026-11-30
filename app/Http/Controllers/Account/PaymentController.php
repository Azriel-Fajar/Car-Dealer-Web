<?php

namespace App\Http\Controllers\Account;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\PaymentType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Account\PaymentProofRequest;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Services\OrderStatusService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class PaymentController extends Controller
{
    public function store(PaymentProofRequest $request, Order $order, OrderStatusService $statuses): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        $path = null;

        $accepted = DB::transaction(function () use ($request, $order, $user, $statuses, &$path): bool {
            $locked = Order::query()->lockForUpdate()->findOrFail($order->id);

            if ($locked->status !== OrderStatus::PendingPayment) {
                return false;
            }

            $path = $request->file('proof')?->store('payments/'.$locked->id, 'local');

            if (! is_string($path)) {
                return false;
            }

            $payment = new Payment($request->safe()->only(['bank_destination', 'sender_name', 'sender_bank', 'transfer_date']) + ['proof_path' => $path]);
            $payment->order_id = $locked->id;
            $payment->type = PaymentType::BookingFee;
            $payment->amount = $locked->booking_fee;
            $payment->status = PaymentStatus::Submitted;
            $payment->save();

            $statuses->transition($locked, OrderStatus::WaitingVerification, $user, 'Bukti transfer dikirim');

            return true;
        });

        if (! $accepted) {
            if (is_string($path)) {
                Storage::disk('local')->delete($path);
            }

            Inertia::flash('toast', ['type' => 'error', 'message' => 'Bukti transfer tidak bisa dikirim pada status pesanan ini.']);

            return to_route('account.orders.show', $order);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Bukti transfer terkirim. Kami akan memverifikasinya segera.']);

        return to_route('account.orders.show', $order);
    }
}
