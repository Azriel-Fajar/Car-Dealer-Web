<?php

namespace App\Services\Ai;

use App\Http\Resources\CarCardResource;
use App\Models\Car;
use App\Models\Showroom;
use App\Support\Rupiah;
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
                ->map(fn (Car $car) => implode(' | ', array_filter([
                    "id={$car->id}",
                    "{$car->brand->name} {$car->name} {$car->year}",
                    $car->category->name,
                    Rupiah::format($car->base_price),
                    $car->fuel_type->label(),
                    $car->transmission->label(),
                    "{$car->seats} kursi",
                    "{$car->power_hp} hp",
                    $car->range_km ? "jarak tempuh {$car->range_km} km" : null,
                    $car->condition->label(),
                    $car->stock > 0 ? "stok {$car->stock}" : 'stok habis',
                ])))
                ->implode("\n");

            $showrooms = Showroom::query()->orderBy('id')->get()
                ->map(fn (Showroom $showroom) => "{$showroom->name} ({$showroom->city})")
                ->implode(', ');

            $credit = config('dealer.credit');

            return implode("\n", [
                'KATALOG (hanya mobil ini yang boleh direkomendasikan):',
                $cars === '' ? '(katalog kosong)' : $cars,
                '',
                'INFO DEALER:',
                '- Booking fee: '.Rupiah::format((int) config('dealer.booking_fee')).', dibayar via transfer bank lalu upload bukti di akun.',
                '- Kredit: bunga flat '.($credit['flat_interest_rate'] * 100).'% per tahun, DP '.min($credit['down_payment_percents']).'-'.max($credit['down_payment_percents']).'%, tenor '.min($credit['tenor_months']).'-'.max($credit['tenor_months']).' bulan. Simulasi ada di halaman detail mobil.',
                '- Test drive: login lalu pilih showroom dan jadwal di halaman detail mobil.',
                '- Showroom: '.($showrooms === '' ? '-' : $showrooms).'.',
                '- Konfigurasi warna, velg, interior dan paket ada di tombol Configure di halaman detail.',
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
