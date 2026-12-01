<?php

namespace App\Http\Controllers\Account;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\OrderSummaryResource;
use App\Models\CarOption;
use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\Payment;
use App\Models\User;
use App\Services\OrderStatusService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();

        $orders = Order::query()
            ->whereBelongsTo($user)
            ->latest('id')
            ->paginate(10)
            ->withQueryString()
            ->through(fn (Order $order) => (new OrderSummaryResource($order))->resolve($request));

        return Inertia::render('account/orders/index', [
            'orders' => $orders,
        ]);
    }

    public function show(Request $request, Order $order): Response
    {
        Gate::authorize('view', $order);

        $order->load([
            'showroom',
            'histories',
            'payments',
            'latestRejectedPayment',
            'configuration.options' => fn ($query) => $query->orderBy('car_options.id'),
        ]);

        return Inertia::render('account/orders/show', [
            'order' => [
                ...(new OrderSummaryResource($order))->resolve($request),
                'booking_fee' => $order->booking_fee,
                'payment_scheme' => ['value' => $order->payment_scheme->value, 'label' => $order->payment_scheme->label()],
                'dp_amount' => $order->dp_amount,
                'tenor_months' => $order->tenor_months,
                'monthly_installment' => $order->monthly_installment,
                'delivery_method' => ['value' => $order->delivery_method->value, 'label' => $order->delivery_method->label()],
                'showroom' => $order->showroom === null ? null : ['name' => $order->showroom->name, 'city' => $order->showroom->city],
                'delivery_address' => $order->delivery_address,
                'notes' => $order->notes,
                'payment_due_at' => $order->payment_due_at?->toIso8601String(),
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
                ])->values()->all(),
                'payments' => $order->payments->map(fn (Payment $payment) => [
                    'id' => $payment->id,
                    'amount' => $payment->amount,
                    'bank_destination' => $payment->bank_destination,
                    'sender_name' => $payment->sender_name,
                    'sender_bank' => $payment->sender_bank,
                    'transfer_date' => $payment->transfer_date->toDateString(),
                    'status' => $payment->status->value,
                    'rejection_note' => $payment->rejection_note,
                    'type' => ['value' => $payment->type->value, 'label' => $payment->type->label()],
                    'proof_url' => $payment->proof_path === null ? null : route('payments.proof', $payment, false),
                    'created_at' => $payment->created_at?->toIso8601String(),
                ])->values()->all(),
                'rejection_note' => $order->latestRejectedPayment?->rejection_note,
                'can_upload' => Gate::allows('uploadPayment', $order),
                'can_cancel' => Gate::allows('cancel', $order),
            ],
            'bank_accounts' => config('dealer.bank_accounts'),
        ]);
    }

    public function cancel(Request $request, Order $order, OrderStatusService $statuses): RedirectResponse
    {
        Gate::authorize('cancel', $order);

        /** @var User $user */
        $user = $request->user();

        $statuses->transition($order, OrderStatus::Cancelled, $user, 'Dibatalkan oleh customer.');

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Pesanan dibatalkan.']);

        return to_route('account.orders.show', $order);
    }
}
