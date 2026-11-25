<?php

namespace App\Support;

use App\Models\Car;

class PriceMeter
{
    private const MIN_CARS = 3;

    /**
     * Median base_price of published cars per category (categories with fewer than 3 are omitted).
     *
     * @return array<int, int>
     */
    public static function medians(): array
    {
        $medians = [];

        Car::published()->orderBy('base_price')->get(['category_id', 'base_price'])
            ->groupBy('category_id')
            ->each(function ($cars, $categoryId) use (&$medians): void {
                if ($cars->count() < self::MIN_CARS) {
                    return;
                }

                /** @var list<int> $prices */
                $prices = $cars->pluck('base_price')->values()->all();
                $mid = intdiv(count($prices), 2);

                $medians[(int) $categoryId] = count($prices) % 2 === 1
                    ? $prices[$mid]
                    : (int) round(($prices[$mid - 1] + $prices[$mid]) / 2);
            });

        return $medians;
    }

    /**
     * @return 'great'|'fair'|null
     */
    public static function rate(int $price, ?int $median): ?string
    {
        if ($median === null) {
            return null;
        }

        return match (true) {
            $price <= $median * 0.9 => 'great',
            $price <= $median * 1.1 => 'fair',
            default => null,
        };
    }
}
