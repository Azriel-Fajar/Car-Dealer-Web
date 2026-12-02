<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Order;
use App\Models\Payment;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;

/**
 * Aggregates for the dashboard overview and the admin reports. Months are grouped in PHP so the
 * same code runs on MariaDB and SQLite; the data set of a dealer is small.
 */
class SalesStats
{
    /** An order counts as a sale once its booking fee is approved and it is not cancelled. */
    public const SOLD = [OrderStatus::BookingPaid, OrderStatus::Processing, OrderStatus::Ready, OrderStatus::Completed];

    /**
     * @return list<array{month: string, label: string, orders: int, sold: int, sales_value: int, revenue: int}>
     */
    public function monthly(CarbonInterface $from, int $months): array
    {
        $start = CarbonImmutable::instance($from)->startOfMonth();
        $end = $start->addMonths($months);

        $orders = Order::query()
            ->where('created_at', '>=', $start)->where('created_at', '<', $end)
            ->get(['status', 'subtotal', 'created_at'])
            ->groupBy(fn (Order $order) => $order->created_at?->format('Y-m') ?? 'none');

        $payments = Payment::query()
            ->where('status', PaymentStatus::Approved)
            ->where('verified_at', '>=', $start)->where('verified_at', '<', $end)
            ->get(['amount', 'verified_at'])
            ->groupBy(fn (Payment $payment) => $payment->verified_at?->format('Y-m') ?? 'none');

        $rows = [];

        for ($i = 0; $i < $months; $i++) {
            $month = $start->addMonths($i);
            $key = $month->format('Y-m');
            /** @var Collection<int, Order> $inMonth */
            $inMonth = $orders->get($key, collect());
            $sold = $inMonth->filter(fn (Order $order) => in_array($order->status, self::SOLD, true));

            $rows[] = [
                'month' => $key,
                'label' => self::monthLabel($month),
                'orders' => $inMonth->count(),
                'sold' => $sold->count(),
                'sales_value' => (int) $sold->sum('subtotal'),
                'revenue' => (int) $payments->get($key, collect())->sum('amount'),
            ];
        }

        return $rows;
    }

    /**
     * @return list<array{car_name: string, sold: int, sales_value: int}>
     */
    public function topModels(?CarbonInterface $from = null, ?CarbonInterface $to = null, int $limit = 5): array
    {
        return array_values(Order::query()
            ->whereIn('status', self::SOLD)
            ->when($from, fn ($query) => $query->where('created_at', '>=', $from))
            ->when($to, fn ($query) => $query->where('created_at', '<', $to))
            ->selectRaw('car_name, COUNT(*) as sold, SUM(subtotal) as sales_value')
            ->groupBy('car_name')
            ->orderByDesc('sold')
            ->orderByDesc('sales_value')
            ->limit($limit)
            ->toBase()
            ->get()
            ->map(fn (object $row) => [
                'car_name' => (string) $row->car_name,
                'sold' => (int) $row->sold,
                'sales_value' => (int) $row->sales_value,
            ])
            ->all());
    }

    /**
     * @return list<int>
     */
    public function availableYears(): array
    {
        $currentYear = (int) now()->year;
        $firstOrder = Order::query()->min('created_at');
        $firstYear = $firstOrder === null ? $currentYear : min($currentYear, (int) CarbonImmutable::parse($firstOrder)->year);

        return range($currentYear, $firstYear);
    }

    /**
     * @param  list<int>|null  $years
     */
    public function resolveYear(int $requested, ?array $years = null): int
    {
        $years ??= $this->availableYears();

        return in_array($requested, $years, true) ? $requested : (int) now()->year;
    }

    public static function monthLabel(CarbonInterface $month): string
    {
        $names = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

        return $names[$month->month - 1].' '.$month->format('y');
    }
}
