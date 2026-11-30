<?php

namespace App\Http\Controllers\Dashboard;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\PaymentType;
use App\Exceptions\InvalidOrderTransition;
use App\Http\Controllers\Controller;
use App\Http\Requests\Dashboard\RejectPaymentRequest;
use App\Models\Payment;
use App\Models\User;
use App\Services\PaymentVerificationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PaymentVerificationController extends Controller
{
    public function index(Request $request): Response
    {
        $status = PaymentStatus::tryFrom($request->string('status')->toString()) ?? PaymentStatus::Submitted;
        $q = $request->string('q')->trim()->toString();

        $items = Payment::query()
            ->with(['order.user', 'verifiedBy'])
            ->where('type', PaymentType::BookingFee)
            ->where('status', $status)
            ->when($q !== '', fn ($query) => $query->whereHas('order', fn ($order) => $order->where(fn ($match) => $match
                ->where('code', 'like', "%{$q}%")
                ->orWhere('car_name', 'like', "%{$q}%")
                ->orWhereHas('user', fn ($user) => $user->where('name', 'like', "%{$q}%")))))
            ->when($status === PaymentStatus::Submitted, fn ($query) => $query->oldest('id'), fn ($query) => $query->latest('id'))
            ->paginate(10)
            ->withQueryString()
            ->through(fn (Payment $payment) => [
                'id' => $payment->id,
                'order' => [
                    'code' => $payment->order->code,
                    'car_name' => $payment->order->car_name,
                    'status' => ['value' => $payment->order->status->value, 'label' => $payment->order->status->label(), 'tone' => $payment->order->status->tone()],
                ],
                'customer' => ['name' => $payment->order->user->name, 'email' => $payment->order->user->email],
                'amount' => $payment->amount,
                'bank_destination' => $payment->bank_destination,
                'sender_name' => $payment->sender_name,
                'sender_bank' => $payment->sender_bank,
                'transfer_date' => $payment->transfer_date->toDateString(),
                'status' => ['value' => $payment->status->value, 'label' => $payment->status->label()],
                'rejection_note' => $payment->rejection_note,
                'proof_url' => $payment->proof_path === null ? null : route('payments.proof', $payment, false),
                'proof_is_pdf' => str_ends_with(strtolower((string) $payment->proof_path), '.pdf'),
                'verified_by' => $payment->verifiedBy?->name,
                'verified_at' => $payment->verified_at?->toIso8601String(),
                'created_at' => $payment->created_at?->toIso8601String(),
                'can_verify' => $payment->status === PaymentStatus::Submitted && $payment->order->status === OrderStatus::WaitingVerification,
            ]);

        return Inertia::render('dashboard/payments/index', [
            'items' => $items,
            'filters' => ['q' => $q === '' ? null : $q, 'status' => $status->value],
            'counts' => collect(PaymentStatus::cases())->mapWithKeys(fn (PaymentStatus $s) => [
                $s->value => Payment::query()->where('type', PaymentType::BookingFee)->where('status', $s)->count(),
            ]),
            'statuses' => PaymentStatus::options(),
        ]);
    }

    public function approve(Request $request, Payment $payment, PaymentVerificationService $verification): RedirectResponse
    {
        /** @var User $staff */
        $staff = $request->user();

        try {
            $order = $verification->approve($payment, $staff);
        } catch (InvalidOrderTransition $e) {
            return $this->toast('error', $e->getMessage());
        }

        return $this->toast('success', "Pembayaran {$order->code} disetujui.");
    }

    public function reject(RejectPaymentRequest $request, Payment $payment, PaymentVerificationService $verification): RedirectResponse
    {
        /** @var User $staff */
        $staff = $request->user();

        try {
            $order = $verification->reject($payment, $staff, $request->string('rejection_note')->trim()->toString());
        } catch (InvalidOrderTransition $e) {
            return $this->toast('error', $e->getMessage());
        }

        return $this->toast('success', "Pembayaran {$order->code} ditolak. Pelanggan diminta unggah ulang.");
    }

    private function toast(string $type, string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => $type, 'message' => $message]);

        return back(fallback: route('dashboard.payments.index'));
    }
}
