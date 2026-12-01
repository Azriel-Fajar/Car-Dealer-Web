<?php

namespace App\Services\Ai;

use App\Enums\CarCondition;
use App\Http\Resources\CarCardResource;
use App\Models\Car;
use App\Models\Showroom;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

/**
 * The only knowledge the model gets: a compact list of published cars plus
 * dealer facts. Cached; flushed whenever a car, brand or category changes.
 */
class AdvisorCatalog
{
    public const CACHE_KEY = 'ai-advisor:catalog';

    public static function flush(): void
    {
        Cache::forget(self::CACHE_KEY);
    }

    public function summary(): string
    {
        return Cache::rememberForever(self::CACHE_KEY, function (): string {
            $cars = Car::published()
                ->with(['brand', 'category'])
                ->orderBy('base_price')
                ->get()
                ->map(fn (Car $car) => implode('|', [
                    $car->id,
                    "{$car->brand->name} {$car->name} {$car->year}".($car->condition === CarCondition::Used ? ' (bekas)' : ''),
                    $car->category->name,
                    round($car->base_price / 1_000_000).'jt',
                    $car->fuel_type->label(),
                    $car->transmission->label(),
                    $car->seats,
                    $car->power_hp,
                    $car->range_km ?? '-',
                    $car->stock,
                ]))
                ->implode("\n");

            $showrooms = Showroom::query()->orderBy('id')->pluck('city')->implode(', ');
            $credit = config('dealer.credit');

            return implode("\n", [
                'KATALOG (id|mobil|tipe|harga|BBM|transmisi|kursi|hp|jarak EV km|stok):',
                $cars === '' ? '(kosong)' : $cars,
                'DEALER: booking fee '.round((int) config('dealer.booking_fee') / 1_000_000).'jt (transfer + upload bukti di akun). Kredit bunga flat '.($credit['flat_interest_rate'] * 100).'%/thn, DP '.min($credit['down_payment_percents']).'-'.max($credit['down_payment_percents']).'%, tenor '.min($credit['tenor_months']).'-'.max($credit['tenor_months']).' bln; simulasi, test drive (login) & Configure ada di halaman detail mobil. Showroom: '.($showrooms === '' ? '-' : $showrooms).'.',
            ]);
        });
    }

    /**
     * Card data for the ids the model chose, published cars only, in its order.
     *
     * @param  list<int>  $ids
     * @return list<array<string, mixed>>
     */
    public function cards(array $ids, Request $request): array
    {
        if ($ids === []) {
            return [];
        }

        $cars = Car::published()
            ->with(['brand', 'category', 'showroom', 'cover'])
            ->whereIn('id', $ids)
            ->get()
            ->keyBy('id');

        return array_values(array_filter(array_map(
            fn (int $id) => isset($cars[$id]) ? (new CarCardResource($cars[$id]))->resolve($request) : null,
            $ids,
        )));
    }
}
