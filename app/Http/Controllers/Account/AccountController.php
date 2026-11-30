<?php

namespace App\Http\Controllers\Account;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\OrderSummaryResource;
use App\Http\Resources\TestDriveResource;
use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AccountController extends Controller
{
    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();

        $activeOrders = Order::query()
            ->whereBelongsTo($user)
            ->whereNotIn('status', [OrderStatus::Completed, OrderStatus::Cancelled])
            ->with('histories')
            ->latest('id')
            ->limit(3)
            ->get()
            ->map(fn (Order $order) => [
                ...(new OrderSummaryResource($order))->resolve($request),
                'timeline' => $order->histories->slice(-3)->map(fn (OrderStatusHistory $history) => [
                    'status' => $history->status->value,
                    'label' => $history->status->label(),
                    'note' => $history->note,
                    'at' => $history->created_at?->toIso8601String(),
                ])->values()->all(),
            ])
            ->all();

        return Inertia::render('account/index', [
            'active_orders' => $activeOrders,
            'wishlist_count' => $user->wishlistCars()->visible()->count(),
            'next_test_drive' => ($drive = $user->testDrives()
                ->with(['user', 'car.brand', 'showroom', 'sales'])
                ->active()
                ->where('scheduled_at', '>=', now())
                ->orderBy('scheduled_at')
                ->first()) === null ? null : (new TestDriveResource($drive))->resolve($request),
        ]);
    }
}
