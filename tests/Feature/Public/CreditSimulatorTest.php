<?php

namespace Tests\Feature\Public;

use App\Http\Resources\CarCardResource;
use App\Http\Resources\CarDetailResource;
use App\Models\Car;
use App\Models\Category;
use App\Services\CreditSimulator;
use App\Support\PriceMeter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CreditSimulatorTest extends TestCase
{
    use RefreshDatabase;

    public function test_simulate_matches_ruling_fixture(): void
    {
        $this->assertSame([
            'down_payment' => 145_500_000,
            'principal' => 339_500_000,
            'interest' => 50_925_000,
            'monthly_installment' => 10_845_139,
            'total_payment' => 535_925_000,
        ], CreditSimulator::simulate(485_000_000, 30, 36));
    }

    public function test_simulate_dp_50_tenor_12(): void
    {
        $result = CreditSimulator::simulate(100_000_000, 50, 12);

        $this->assertSame(50_000_000, $result['down_payment']);
        $this->assertSame(2_500_000, $result['interest']);
        $this->assertSame(4_375_000, $result['monthly_installment']);
    }

    public function test_starting_monthly_uses_first_dp_and_last_tenor(): void
    {
        $this->assertSame(
            CreditSimulator::simulate(485_000_000, 20, 60)['monthly_installment'],
            CreditSimulator::startingMonthly(485_000_000),
        );
    }

    public function test_price_meter_rate_boundaries(): void
    {
        $this->assertSame('great', PriceMeter::rate(900, 1000));
        $this->assertSame('fair', PriceMeter::rate(901, 1000));
        $this->assertSame('fair', PriceMeter::rate(1100, 1000));
        $this->assertNull(PriceMeter::rate(1101, 1000));
        $this->assertNull(PriceMeter::rate(500, null));
    }

    public function test_medians_ignore_drafts_and_small_categories(): void
    {
        $big = Category::factory()->create();
        $small = Category::factory()->create();

        foreach ([100, 300, 200] as $price) {
            Car::factory()->published()->create(['category_id' => $big->id, 'base_price' => $price]);
        }
        Car::factory()->create(['category_id' => $big->id, 'base_price' => 99_999]);
        Car::factory()->published()->count(2)->create(['category_id' => $small->id]);
        Car::factory()->count(3)->create(['category_id' => $small->id]);

        $this->assertSame([$big->id => 200], PriceMeter::medians());
    }

    public function test_visible_scope_excludes_draft_and_trashed(): void
    {
        $published = Car::factory()->published()->create();
        $soldOut = Car::factory()->create(['status' => 'sold_out']);
        Car::factory()->create();
        Car::factory()->published()->create()->delete();

        $this->assertEqualsCanonicalizing(
            [$published->id, $soldOut->id],
            Car::visible()->pluck('id')->all(),
        );
        $this->assertSame([$published->id], Car::published()->pluck('id')->all());
    }

    public function test_card_resources_emit_shape_without_n_plus_one(): void
    {
        Car::factory()->published()->count(4)->create();
        $request = Request::create('/');
        $cars = fn () => Car::published()->with(['brand', 'category', 'showroom', 'cover'])->get();
        $cars();

        DB::enableQueryLog();
        $rows = CarCardResource::collection($cars())->resolve($request);
        $queries = count(DB::getQueryLog());
        DB::disableQueryLog();

        $this->assertCount(4, $rows);
        $this->assertSame(
            ['id', 'slug', 'name', 'year', 'brand', 'category', 'badge', 'status', 'cover_url', 'mileage_km', 'transmission', 'fuel_type', 'accel_0_100', 'power_hp', 'engine', 'range_km', 'base_price', 'monthly_installment', 'price_meter', 'showroom_city'],
            array_keys($rows[0]),
        );
        $this->assertLessThanOrEqual(6, $queries);

        $detail = (new CarDetailResource(Car::published()->first()))->resolve($request);
        $this->assertSame([], $detail['images']);
        $this->assertSame([], $detail['hotspots']);
        $this->assertArrayHasKey('showroom', $detail);
    }

    public function test_medians_are_scoped_to_the_given_request(): void
    {
        $car = Car::factory()->published()->create(['base_price' => 1000]);
        $car->load(['brand', 'category', 'showroom', 'cover']);
        $a = Request::create('/');
        $b = Request::create('/');
        CarCardResource::useMedians($a, [$car->category_id => 1000]);
        CarCardResource::useMedians($b, [$car->category_id => 5000]);

        $this->assertSame('fair', (new CarCardResource($car))->resolve($a)['price_meter']);
        $this->assertNull((new CarCardResource($car))->resolve(Request::create('/'))['price_meter']);
        $this->assertSame('great', (new CarCardResource($car))->resolve($b)['price_meter']);
    }
}
