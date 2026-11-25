<?php

namespace App\Http\Resources;

use App\Enums\CarBadge;
use App\Enums\CarCondition;
use App\Enums\FuelType;
use App\Enums\Transmission;
use App\Models\Car;
use App\Services\CreditSimulator;
use App\Support\PriceMeter;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Public car card. Callers must eager-load brand, category, showroom and cover.
 *
 * Price-meter medians are cached on the Request instance given to toArray()
 * (the one the resource is resolved with, i.e. the controller's request), never on
 * a global. Pass precomputed ones with CarCardResource::useMedians($request, ...).
 *
 * @mixin Car
 */
class CarCardResource extends JsonResource
{
    private const MEDIANS_KEY = 'price_meter_medians';

    /**
     * @param  array<int, int>  $medians
     */
    public static function useMedians(Request $request, array $medians): void
    {
        $request->attributes->set(self::MEDIANS_KEY, $medians);
    }

    /**
     * @return array<int, int>
     */
    protected static function medians(Request $request): array
    {
        $attributes = $request->attributes;

        if (! $attributes->has(self::MEDIANS_KEY)) {
            $attributes->set(self::MEDIANS_KEY, PriceMeter::medians());
        }

        /** @var array<int, int> */
        return $attributes->get(self::MEDIANS_KEY);
    }

    /**
     * @return array{value: string, label: string}
     */
    protected static function option(CarBadge|CarCondition|FuelType|Transmission $enum): array
    {
        return ['value' => $enum->value, 'label' => $enum->label()];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'year' => $this->year,
            'brand' => ['name' => $this->brand->name, 'slug' => $this->brand->slug],
            'category' => ['name' => $this->category->name, 'slug' => $this->category->slug],
            'badge' => $this->badge ? self::option($this->badge) : null,
            'status' => $this->status->value,
            'cover_url' => $this->cover?->url,
            'mileage_km' => $this->mileage_km,
            'transmission' => self::option($this->transmission),
            'fuel_type' => self::option($this->fuel_type),
            'accel_0_100' => $this->accel_0_100,
            'power_hp' => $this->power_hp,
            'engine' => $this->engine,
            'range_km' => $this->range_km,
            'base_price' => $this->base_price,
            'monthly_installment' => CreditSimulator::startingMonthly($this->base_price),
            'price_meter' => PriceMeter::rate($this->base_price, self::medians($request)[$this->category_id] ?? null),
            'showroom_city' => $this->showroom?->city,
        ];
    }
}
