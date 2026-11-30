<?php

namespace App\Services;

use App\Models\Car;
use App\Models\CarColor;
use App\Models\CarOption;
use Illuminate\Support\Collection;

class PricingService
{
    /**
     * @param  Collection<int, CarOption>  $options
     * @return array{base_price: int, color_delta: int, options_total: int, total: int}
     */
    public function quote(Car $car, ?CarColor $color, Collection $options): array
    {
        $basePrice = (int) $car->base_price;
        $colorDelta = $color === null ? 0 : $color->price_delta;
        $optionsTotal = (int) $options->sum('price');

        return [
            'base_price' => $basePrice,
            'color_delta' => $colorDelta,
            'options_total' => $optionsTotal,
            'total' => $basePrice + $colorDelta + $optionsTotal,
        ];
    }
}
