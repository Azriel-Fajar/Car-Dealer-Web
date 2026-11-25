<?php

namespace Tests\Feature\Public;

use App\Enums\FuelType;
use App\Enums\Transmission;
use App\Models\Brand;
use App\Models\Car;
use App\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CatalogTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @param  array<string, mixed>  $query
     * @return list<string>
     */
    private function slugs(array $query = []): array
    {
        $slugs = [];

        $this->get(route('cars.index', $query))
            ->assertOk()
            ->assertInertia(function (Assert $page) use (&$slugs) {
                $slugs = array_column($page->toArray()['props']['cars']['data'], 'slug');
            });

        return $slugs;
    }

    public function test_guest_sees_catalog_page(): void
    {
        Car::factory()->published()->create();

        $this->get('/cars')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/cars/index')
                ->has('cars.data', 1)
                ->has('filters')
                ->has('facets.brands')
                ->has('facets.categories')
                ->has('facets.fuel_types', count(FuelType::cases()))
                ->has('facets.transmissions', count(Transmission::cases()))
                ->has('facets.price_bounds'));
    }

    public function test_only_published_cars_are_listed(): void
    {
        $published = Car::factory()->published()->create(['slug' => 'published-car']);
        Car::factory()->draft()->create();
        Car::factory()->soldOut()->create();
        Car::factory()->published()->create()->delete();

        $this->assertSame([$published->slug], $this->slugs());
    }

    public function test_brand_filter_accepts_multiple_slugs(): void
    {
        $toyota = Brand::factory()->create(['slug' => 'toyota']);
        $honda = Brand::factory()->create(['slug' => 'honda']);
        $bmw = Brand::factory()->create(['slug' => 'bmw']);
        Car::factory()->published()->create(['brand_id' => $toyota->id, 'slug' => 'a']);
        Car::factory()->published()->create(['brand_id' => $honda->id, 'slug' => 'b']);
        Car::factory()->published()->create(['brand_id' => $bmw->id, 'slug' => 'c']);

        $this->assertEqualsCanonicalizing(['a', 'b'], $this->slugs(['brand' => 'toyota,honda']));
    }

    public function test_category_filter_narrows(): void
    {
        $suv = Category::factory()->create(['slug' => 'suv']);
        Car::factory()->published()->create(['category_id' => $suv->id, 'slug' => 'a']);
        Car::factory()->published()->create(['slug' => 'b']);

        $this->assertSame(['a'], $this->slugs(['category' => 'suv']));
    }

    public function test_fuel_and_transmission_filters_narrow(): void
    {
        Car::factory()->published()->create(['fuel_type' => 'electric', 'transmission' => 'automatic', 'slug' => 'a']);
        Car::factory()->published()->create(['fuel_type' => 'petrol', 'transmission' => 'automatic', 'slug' => 'b']);
        Car::factory()->published()->create(['fuel_type' => 'petrol', 'transmission' => 'manual', 'slug' => 'c']);

        $this->assertSame(['a'], $this->slugs(['fuel' => 'electric']));
        $this->assertSame(['c'], $this->slugs(['transmission' => 'manual']));
    }

    public function test_price_range_filter_narrows(): void
    {
        Car::factory()->published()->create(['base_price' => 200_000_000, 'slug' => 'a']);
        Car::factory()->published()->create(['base_price' => 500_000_000, 'slug' => 'b']);
        Car::factory()->published()->create(['base_price' => 900_000_000, 'slug' => 'c']);

        $this->assertSame(['b'], $this->slugs(['price_min' => 300_000_000, 'price_max' => 600_000_000]));
        $this->assertEqualsCanonicalizing(['b', 'c'], $this->slugs(['price_min' => 500_000_000]));
    }

    public function test_search_matches_car_or_brand_name(): void
    {
        $porsche = Brand::factory()->create(['name' => 'Porsche']);
        Car::factory()->published()->create(['brand_id' => $porsche->id, 'name' => '911 Carrera', 'slug' => 'a']);
        Car::factory()->published()->create(['name' => 'Avanza', 'slug' => 'b']);

        $this->assertSame(['a'], $this->slugs(['q' => 'porsche']));
        $this->assertSame(['b'], $this->slugs(['q' => 'avan']));
    }

    public function test_search_for_zero_is_applied(): void
    {
        Car::factory()->published()->create(['name' => 'Seri 0', 'slug' => 'a']);
        Car::factory()->published()->create(['name' => 'Avanza', 'slug' => 'b']);

        $this->assertSame(['a'], $this->slugs(['q' => '0']));
    }

    public function test_each_sort_orders_correctly(): void
    {
        Car::factory()->published()->create(['slug' => 'old', 'base_price' => 500_000_000, 'year' => 2026, 'created_at' => Carbon::now()->subDays(3)]);
        Car::factory()->published()->create(['slug' => 'mid', 'base_price' => 200_000_000, 'year' => 2020, 'created_at' => Carbon::now()->subDays(2)]);
        Car::factory()->published()->create(['slug' => 'new', 'base_price' => 900_000_000, 'year' => 2023, 'created_at' => Carbon::now()->subDay()]);

        $this->assertSame(['new', 'mid', 'old'], $this->slugs());
        $this->assertSame(['new', 'mid', 'old'], $this->slugs(['sort' => 'latest']));
        $this->assertSame(['mid', 'old', 'new'], $this->slugs(['sort' => 'price_asc']));
        $this->assertSame(['new', 'old', 'mid'], $this->slugs(['sort' => 'price_desc']));
        $this->assertSame(['old', 'new', 'mid'], $this->slugs(['sort' => 'year_desc']));
    }

    public function test_paginates_twelve_per_page(): void
    {
        Car::factory()->published()->count(13)->create();

        $this->get('/cars')->assertInertia(fn (Assert $page) => $page
            ->has('cars.data', 12)
            ->where('cars.total', 13)
            ->where('cars.last_page', 2));

        $this->get('/cars?page=2&sort=price_asc')->assertInertia(fn (Assert $page) => $page
            ->has('cars.data', 1)
            ->where('cars.current_page', 2)
            ->where('filters.sort', 'price_asc'));
    }

    public function test_garbage_query_values_fall_back_to_defaults(): void
    {
        Car::factory()->published()->count(2)->create();

        $this->get('/cars?price_min=abc&price_max=-5&sort=drop&brand=nope&category=%27%3B--&fuel=coal&transmission=x&view=x&q[]=a')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('cars.data', 2)
                ->where('filters', [
                    'q' => null,
                    'brand' => [],
                    'category' => [],
                    'fuel' => null,
                    'transmission' => null,
                    'price_min' => null,
                    'price_max' => null,
                    'sort' => 'latest',
                    'view' => 'grid',
                ]));
    }

    public function test_over_range_page_is_empty_not_an_error(): void
    {
        Car::factory()->published()->count(2)->create();

        $this->get('/cars?page=999')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('cars.data', 0)->where('cars.total', 2));

        $this->get('/cars?page=abc')->assertOk()->assertInertia(fn (Assert $page) => $page->has('cars.data', 2));
    }

    public function test_valid_filters_are_echoed_normalised(): void
    {
        Brand::factory()->create(['slug' => 'toyota']);
        Category::factory()->create(['slug' => 'suv']);

        $this->get('/cars?q=+Fortuner+&brand=toyota,nope,toyota&category=suv&fuel=diesel&transmission=automatic&price_min=900&price_max=100&sort=year_desc&view=list')
            ->assertInertia(fn (Assert $page) => $page->where('filters', [
                'q' => 'Fortuner',
                'brand' => ['toyota'],
                'category' => ['suv'],
                'fuel' => 'diesel',
                'transmission' => 'automatic',
                'price_min' => 100,
                'price_max' => 900,
                'sort' => 'year_desc',
                'view' => 'list',
            ]));
    }

    public function test_car_without_media_has_null_cover_and_card_fields(): void
    {
        Car::factory()->published()->create(['slug' => 'bare']);

        $this->get('/cars')->assertInertia(fn (Assert $page) => $page
            ->where('cars.data.0.slug', 'bare')
            ->where('cars.data.0.cover_url', null)
            ->has('cars.data.0.monthly_installment')
            ->has('cars.data.0.price_meter'));
    }

    public function test_price_meter_is_rated_per_category(): void
    {
        $suv = Category::factory()->create();
        foreach ([100_000_000 => 'cheap', 200_000_000 => 'mid', 300_000_000 => 'dear'] as $price => $slug) {
            Car::factory()->published()->create(['category_id' => $suv->id, 'base_price' => $price, 'slug' => $slug]);
        }

        $this->get('/cars?sort=price_asc')->assertInertia(fn (Assert $page) => $page
            ->where('cars.data.0.price_meter', 'great')
            ->where('cars.data.1.price_meter', 'fair')
            ->where('cars.data.2.price_meter', null));
    }

    public function test_facets_count_published_cars_only(): void
    {
        $toyota = Brand::factory()->create(['name' => 'Toyota', 'slug' => 'toyota']);
        Brand::factory()->create(['name' => 'Empty', 'slug' => 'empty']);
        Car::factory()->published()->count(2)->create(['brand_id' => $toyota->id, 'base_price' => 300_000_000]);
        Car::factory()->draft()->create(['brand_id' => $toyota->id, 'base_price' => 50_000_000]);

        $this->get('/cars')->assertInertia(fn (Assert $page) => $page
            ->where('facets.brands', fn ($brands) => collect($brands)->firstWhere('slug', 'toyota')['count'] === 2
                && collect($brands)->firstWhere('slug', 'empty') === null)
            ->where('facets.price_bounds', ['min' => 300_000_000, 'max' => 300_000_000]));
    }
}
