<?php

namespace App\Http\Controllers\Dashboard;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Exceptions\InvalidOrderTransition;
use App\Http\Controllers\Controller;
use App\Http\Requests\Dashboard\OrderStatusRequest;
use App\Http\Requests\Dashboard\SettlementRequest;
use App\Http\Resources\OrderSummaryResource;
use App\Models\CarOption;
use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\Payment;
use App\Models\User;
use App\Services\OrderFulfillmentService;
use App\Services\OrderStatusService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function index(Request $request): Response
    {
        $q = $request->string('q')->trim()->toString();
        $status = OrderStatus::tryFrom($request->string('status')->toString());

        $items = Order::query()
            ->with(['user', 'sales'])
            ->when($q !== '', fn ($query) => $query->where(fn ($match) => $match
                ->where('code', 'like', "%{$q}%")
                ->orWhere('car_name', 'like', "%{$q}%")
                ->orWhereHas('user', fn ($user) => $user->where('name', 'like', "%{$q}%"))))
            ->when($status, fn ($query) => $query->where('status', $status))
            ->latest('id')
            ->paginate(10)
            ->withQueryString()
            ->through(fn (Order $order) => [
                ...(new OrderSummaryResource($order))->resolve($request),
                'customer' => $order->user->name,
                'payment_scheme' => $order->payment_scheme->label(),
                'sales' => $order->sales?->name,
            ]);

        return Inertia::render('dashboard/orders/index', [
            'items' => $items,
            'filters' => ['q' => $q === '' ? null : $q, 'status' => $status?->value],
            'statuses' => OrderStatus::options(),
        ]);
    }

    public function show(Request $request, Order $order, OrderStatusService $statuses): Response
    {
        $order->load([
            'user',
            'sales',
            'showroom',
            'histories.changedBy',
            'payments.verifiedBy',
            'configuration.options' => fn ($query) => $query->orderBy('car_options.id'),
        ]);

        return Inertia::render('dashboard/orders/show', [
            'order' => [
                ...(new OrderSummaryResource($order))->resolve($request),
                'customer' => ['name' => $order->user->name, 'email' => $order->user->email, 'phone' => $order->user->phone],
                'sales' => $order->sales === null ? null : ['id' => $order->sales->id, 'name' => $order->sales->name],
                'booking_fee' => $order->booking_fee,
                'payment_scheme' => $order->payment_scheme->label(),
                'dp_amount' => $order->dp_amount,
                'tenor_months' => $order->tenor_months,
                'monthly_installment' => $order->monthly_installment,
                'delivery_method' => $order->delivery_method->label(),
                'showroom' => $order->showroom === null ? null : ['name' => $order->showroom->name, 'city' => $order->showroom->city],
                'delivery_address' => $order->delivery_address,
                'notes' => $order->notes,
                'options' => $order->configuration->options->map(fn (CarOption $option) => [
                    'group' => $option->group->label(),
                    'name' => $option->name,
                    'price' => (int) $option->getRelationValue('pivot')->price,
                ])->values()->all(),
                'timeline' => $order->histories->map(fn (OrderStatusHistory $history) => [
                    'status' => $history->status->value,
                    'label' => $history->status->label(),
                    'note' => $history->note,
                    'at' => $history->created_at?->toIso8601String(),
                    'by' => $history->changedBy?->name,
                ])->values()->all(),
                'payments' => $order->payments->map(fn (Payment $payment) => [
                    'id' => $payment->id,
                    'type' => $payment->type->label(),
                    'amount' => $payment->amount,
                    'bank_destination' => $payment->bank_destination,
                    'sender_name' => $payment->sender_name,
                    'sender_bank' => $payment->sender_bank,
                    'transfer_date' => $payment->transfer_date->toDateString(),
                    'status' => ['value' => $payment->status->value, 'label' => $payment->status->label()],
                    'rejection_note' => $payment->rejection_note,
                    'verified_by' => $payment->verifiedBy?->name,
                    'proof_url' => $payment->proof_path === null ? null : route('payments.proof', $payment, false),
                ])->values()->all(),
                'paid_total' => (int) $order->payments->filter(fn (Payment $payment) => $payment->status === PaymentStatus::Approved)->sum('amount'),
            ],
            'actions' => [
                'can_assign' => $order->sales_id !== $request->user()?->id && ! in_array($order->status, [OrderStatus::Completed, OrderStatus::Cancelled], true),
                'next' => collect([OrderStatus::Processing, OrderStatus::Ready])
                    ->filter(fn (OrderStatus $to) => $statuses->canTransition($order->status, $to))
                    ->map(fn (OrderStatus $to) => ['value' => $to->value, 'label' => $to->label()])
                    ->values()->all(),
                'can_cancel' => $statuses->canTransition($order->status, OrderStatus::Cancelled),
                'can_settle' => $order->status === OrderStatus::Ready,
                'awaiting_verification' => $order->status === OrderStatus::WaitingVerification,
            ],
            'settlement' => [
                'default_amount' => max(0, $order->subtotal - $order->booking_fee),
                'destinations' => SettlementRequest::destinations(),
            ],
        ]);
    }

    public function assign(Request $request, Order $order, OrderFulfillmentService $fulfillment): RedirectResponse
    {
        /** @var User $staff */
        $staff = $request->user();
        $fulfillment->assign($order, $staff);

        return $this->toast('success', 'Pesanan ditugaskan ke Anda.');
    }

    public function status(OrderStatusRequest $request, Order $order, OrderFulfillmentService $fulfillment): RedirectResponse
    {
        /** @var User $staff */
        $staff = $request->user();
        $note = $request->filled('note') ? $request->string('note')->trim()->toString() : null;

        try {
            $order = $fulfillment->move($order, OrderStatus::from($request->string('status')->toString()), $staff, $note);
        } catch (InvalidOrderTransition $e) {
            return $this->toast('error', $e->getMessage());
        }

        return $this->toast('success', "Status pesanan diubah ke {$order->status->label()}.");
    }

    public function settle(SettlementRequest $request, Order $order, OrderFulfillmentService $fulfillment): RedirectResponse
    {
        /** @var User $staff */
        $staff = $request->user();

        try {
            /** @var array{amount: int|string, sender_name: string, sender_bank: string, bank_destination: string, transfer_date: string} $data */
            $data = $request->validated();
            $fulfillment->settle($order, $staff, $data);
        } catch (InvalidOrderTransition $e) {
            return $this->toast('error', $e->getMessage());
        }

        return $this->toast('success', 'Pelunasan dicatat. Pesanan selesai.');
    }

    private function toast(string $type, string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => $type, 'message' => $message]);

        return back(fallback: route('dashboard.orders.index'));
    }
}
