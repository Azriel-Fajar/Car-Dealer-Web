<?php

namespace Tests\Feature\Public;

use App\Models\Car;
use App\Models\CarColor;
use App\Models\CarImage;
use App\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CarDetailTest extends TestCase
{
    use RefreshDatabase;

    private const DETAIL_KEYS = [
        'id', 'slug', 'name', 'year', 'brand', 'category', 'badge', 'status', 'cover_url',
        'mileage_km', 'transmission', 'fuel_type', 'accel_0_100', 'power_hp', 'engine',
        'range_km', 'base_price', 'monthly_installment', 'price_meter', 'showroom_city',
        'description', 'torque_nm', 'top_speed', 'seats', 'condition', 'stock', 'images',
        'colors', 'hotspots', 'showroom',
    ];

    /**
     * @return list<string>
     */
    private function similarSlugs(Car $car): array
    {
        $slugs = [];

        $this->get(route('cars.show', $car))
            ->assertOk()
            ->assertInertia(function (Assert $page) use (&$slugs) {
                $slugs = array_column($page->toArray()['props']['similar'], 'slug');
            });

        return $slugs;
    }

    public function test_published_car_renders_with_all_detail_keys(): void
    {
        $car = Car::factory()->published()->create([
            'hotspots' => [['x' => 40.5, 'y' => 60, 'title' => 'Lampu', 'description' => 'LED matrix']],
        ]);
        CarImage::factory()->cover()->for($car)->create();
        CarImage::factory()->for($car)->create(['sort_order' => 1]);
        CarColor::factory()->for($car)->count(2)->create();

        $this->get("/cars/{$car->slug}")
            ->assertOk()
            ->assertInertia(function (Assert $page) use ($car) {
                $page->component('public/cars/show')
                    ->where('car.slug', $car->slug)
                    ->where('car.status', 'published')
                    ->has('car.images', 2)
                    ->has('car.colors', 2)
                    ->has('car.hotspots', 1)
                    ->where('credit.rate', 0.05)
                    ->where('credit.down_payment_percents', [20, 25, 30, 40, 50])
                    ->where('credit.tenor_months', [12, 24, 36, 48, 60])
                    ->has('similar');

                $this->assertEqualsCanonicalizing(self::DETAIL_KEYS, array_keys($page->toArray()['props']['car']));
            });
    }

    public function test_sold_out_car_renders_with_sold_out_status(): void
    {
        $car = Car::factory()->soldOut()->create();

        $this->get(route('cars.show', $car))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/cars/show')
                ->where('car.status', 'sold_out'));
    }

    public function test_draft_car_is_not_found(): void
    {
        $car = Car::factory()->draft()->create();

        $this->get("/cars/{$car->slug}")->assertNotFound();
    }

    public function test_soft_deleted_car_is_not_found(): void
    {
        $car = Car::factory()->published()->create();
        $car->delete();

        $this->get("/cars/{$car->slug}")->assertNotFound();
    }

    public function test_unknown_slug_is_not_found(): void
    {
        $this->get('/cars/does-not-exist')->assertNotFound();
    }

    public function test_similar_lists_up_to_four_published_cars_of_same_category_by_price_distance(): void
    {
        $suv = Category::factory()->create();
        $car = Car::factory()->published()->create(['category_id' => $suv->id, 'base_price' => 500_000_000]);

        foreach ([510, 450, 600, 380, 900] as $i => $million) {
            Car::factory()->published()->create([
                'category_id' => $suv->id,
                'base_price' => $million * 1_000_000,
                'slug' => "near-{$million}",
            ]);
        }

        Car::factory()->draft()->create(['category_id' => $suv->id, 'base_price' => 500_000_000, 'slug' => 'draft']);
        Car::factory()->soldOut()->create(['category_id' => $suv->id, 'base_price' => 500_000_000, 'slug' => 'sold']);
        Car::factory()->published()->create(['category_id' => $suv->id, 'base_price' => 500_000_000, 'slug' => 'trashed'])->delete();
        Car::factory()->published()->create(['base_price' => 500_000_000, 'slug' => 'other-category']);

        $this->assertSame(['near-510', 'near-450', 'near-600', 'near-380'], $this->similarSlugs($car));
    }

    public function test_car_without_media_renders_with_empty_arrays(): void
    {
        $car = Car::factory()->published()->create(['hotspots' => null]);

        $this->get(route('cars.show', $car))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/cars/show')
                ->where('car.cover_url', null)
                ->where('car.images', [])
                ->where('car.colors', [])
                ->where('car.hotspots', [])
                ->where('similar', []));
    }
}
