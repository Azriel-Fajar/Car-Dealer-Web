<?php

namespace App\Http\Controllers\Dashboard;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\PaymentType;
use App\Http\Controllers\Controller;
use App\Http\Resources\OrderSummaryResource;
use App\Http\Resources\TestDriveResource;
use App\Models\Order;
use App\Models\Payment;
use App\Models\TestDrive;
use App\Services\SalesStats;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request, SalesStats $stats): Response
    {
        $monthStart = now()->startOfMonth();

        return Inertia::render('dashboard/index', [
            'kpis' => [
                'revenue_month' => (int) Payment::query()
                    ->where('type', PaymentType::BookingFee)
                    ->where('status', PaymentStatus::Approved)
                    ->where('verified_at', '>=', $monthStart)
                    ->sum('amount'),
                'orders_month' => Order::query()
                    ->where('created_at', '>=', $monthStart)
                    ->where('status', '!=', OrderStatus::Cancelled)
                    ->count(),
                'pending_payments' => Payment::query()
                    ->where('type', PaymentType::BookingFee)
                    ->where('status', PaymentStatus::Submitted)
                    ->count(),
                'test_drives_today' => TestDrive::query()->active()->whereDate('scheduled_at', today())->count(),
            ],
            'monthly' => $stats->monthly(now()->subMonths(5), 6),
            'top_models' => $stats->topModels(limit: 5),
            'recent_orders' => Order::query()
                ->with('user')
                ->latest('id')
                ->limit(5)
                ->get()
                ->map(fn (Order $order) => [
                    ...(new OrderSummaryResource($order))->resolve($request),
                    'customer' => $order->user->name,
                ])
                ->all(),
            'upcoming_test_drives' => TestDrive::query()
                ->with(['user', 'car.brand', 'showroom', 'sales'])
                ->active()
                ->where('scheduled_at', '>=', now()->startOfDay())
                ->orderBy('scheduled_at')
                ->limit(5)
                ->get()
                ->map(fn (TestDrive $drive) => (new TestDriveResource($drive))->resolve($request))
                ->all(),
        ]);
    }
}
