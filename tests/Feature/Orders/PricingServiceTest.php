<?php

namespace Tests\Feature\Orders;

use App\Models\Car;
use App\Models\CarColor;
use App\Models\CarOption;
use App\Services\PricingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PricingServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_quote_matches_ruling_fixture(): void
    {
        $car = Car::factory()->create(['base_price' => 485_000_000]);
        $color = CarColor::factory()->create(['car_id' => $car->id, 'price_delta' => 7_500_000]);
        $options = collect([
            CarOption::factory()->create(['car_id' => $car->id, 'price' => 12_000_000]),
            CarOption::factory()->create(['car_id' => $car->id, 'price' => 3_500_000]),
        ]);

        $this->assertSame([
            'base_price' => 485_000_000,
            'color_delta' => 7_500_000,
            'options_total' => 15_500_000,
            'total' => 508_000_000,
        ], (new PricingService)->quote($car, $color, $options));
    }

    public function test_null_color_and_no_options_gives_base_price(): void
    {
        $car = Car::factory()->create(['base_price' => 485_000_000]);

        $this->assertSame([
            'base_price' => 485_000_000,
            'color_delta' => 0,
            'options_total' => 0,
            'total' => 485_000_000,
        ], (new PricingService)->quote($car, null, collect()));
    }
}
