<?php

namespace App\Http\Controllers\Dashboard;

use App\Enums\OrderStatus;
use App\Enums\TestDriveStatus;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\TestDrive;
use App\Services\SalesStats;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ReportController extends Controller
{
    public function __invoke(Request $request, SalesStats $stats): Response
    {
        $currentYear = (int) now()->year;
        $firstOrder = Order::query()->min('created_at');
        $firstYear = $firstOrder === null ? $currentYear : min($currentYear, (int) CarbonImmutable::parse($firstOrder)->year);
        $years = range($currentYear, $firstYear);

        $year = (int) $request->integer('year', $currentYear);
        $year = in_array($year, $years, true) ? $year : $currentYear;

        $from = CarbonImmutable::create($year, 1, 1)->startOfDay();
        $to = $from->addYear();
        $monthly = $stats->monthly($from, 12);

        $orderCounts = Order::query()
            ->where('created_at', '>=', $from)->where('created_at', '<', $to)
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->toBase()
            ->pluck('total', 'status');

        $driveCounts = TestDrive::query()
            ->where('scheduled_at', '>=', $from)->where('scheduled_at', '<', $to)
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->toBase()
            ->pluck('total', 'status');

        return Inertia::render('dashboard/reports/index', [
            'year' => $year,
            'years' => $years,
            'monthly' => $monthly,
            'totals' => [
                'orders' => array_sum(array_column($monthly, 'orders')),
                'sold' => array_sum(array_column($monthly, 'sold')),
                'sales_value' => array_sum(array_column($monthly, 'sales_value')),
                'revenue' => array_sum(array_column($monthly, 'revenue')),
            ],
            'top_models' => $stats->topModels($from, $to, 10),
            'order_statuses' => array_map(fn (OrderStatus $status) => [
                'label' => $status->label(),
                'tone' => $status->tone(),
                'total' => (int) ($orderCounts[$status->value] ?? 0),
            ], OrderStatus::cases()),
            'test_drive_statuses' => array_map(fn (TestDriveStatus $status) => [
                'label' => $status->label(),
                'tone' => $status->tone(),
                'total' => (int) ($driveCounts[$status->value] ?? 0),
            ], TestDriveStatus::cases()),
        ]);
    }
}
