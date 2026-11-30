<?php

namespace Tests\Feature\Public;

use App\Enums\CarBadge;
use App\Models\Brand;
use App\Models\Car;
use App\Models\Category;
use App\Models\Showroom;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class HomeTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return array<string, mixed>
     */
    private function props(): array
    {
        $props = [];

        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(function (Assert $page) use (&$props) {
                $page->component('public/home');
                $props = $page->toArray()['props'];
            });

        return $props;
    }

    public function test_home_renders_all_props_with_card_shape(): void
    {
        $car = Car::factory()->published()->create(['is_featured' => true]);
        Car::factory()->published()->create();

        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/home')
                ->has('featured', 1, fn (Assert $card) => $card
                    ->where('slug', $car->slug)
                    ->where('cover_url', null)
                    ->hasAll(['id', 'name', 'year', 'brand', 'category', 'badge', 'status', 'mileage_km', 'transmission', 'fuel_type', 'accel_0_100', 'power_hp', 'engine', 'range_km', 'base_price', 'monthly_installment', 'price_meter', 'showroom_city']))
                ->has('deals', 1)
                ->has('brands', 2, fn (Assert $brand) => $brand->hasAll(['name', 'slug', 'logo_url']))
                ->has('stats', fn (Assert $stats) => $stats
                    ->where('cars', 2)
                    ->where('brands', 2)
                    ->where('showrooms', 2)));
    }

    public function test_featured_is_newest_featured_published_max_six(): void
    {
        foreach (range(1, 7) as $day) {
            Car::factory()->published()->create([
                'slug' => "featured-{$day}",
                'is_featured' => true,
                'created_at' => Carbon::parse('2026-01-01')->addDays($day),
            ]);
        }
        Car::factory()->draft()->create(['slug' => 'draft-featured', 'is_featured' => true, 'created_at' => Carbon::parse('2026-02-01')]);
        Car::factory()->soldOut()->create(['slug' => 'sold-featured', 'is_featured' => true, 'created_at' => Carbon::parse('2026-02-01')]);
        Car::factory()->published()->create(['slug' => 'trashed-featured', 'is_featured' => true])->delete();
        Car::factory()->published()->create(['slug' => 'plain', 'created_at' => Carbon::parse('2026-03-01')]);

        $this->assertSame(
            ['featured-7', 'featured-6', 'featured-5', 'featured-4', 'featured-3', 'featured-2'],
            array_column($this->props()['featured'], 'slug'),
        );
    }

    public function test_featured_falls_back_to_newest_published_when_none_are_featured(): void
    {
        Car::factory()->published()->create(['slug' => 'old', 'created_at' => Carbon::parse('2026-01-01')]);
        Car::factory()->published()->create(['slug' => 'new', 'created_at' => Carbon::parse('2026-01-05')]);
        Car::factory()->draft()->create(['slug' => 'draft', 'is_featured' => true, 'created_at' => Carbon::parse('2026-01-09')]);

        $this->assertSame(['new', 'old'], array_column($this->props()['featured'], 'slug'));
    }

    public function test_deals_exclude_featured_and_order_hot_then_great_then_cheapest(): void
    {
        $category = Category::factory()->create();
        $make = fn (string $slug, int $millions, array $extra = []) => Car::factory()->published()->create([
            'slug' => $slug,
            'category_id' => $category->id,
            'base_price' => $millions * 1_000_000,
            ...$extra,
        ]);

        // Median of [100, 200, 300, 400, 500, 600, 1000] = 400 jt; great ≤ 360 jt.
        $make('featured-cheap', 100, ['is_featured' => true]);
        $make('great-cheap', 200);
        $make('great-pricier', 300);
        $make('fair', 400);
        $make('expensive', 500);
        $make('hot-expensive', 1000, ['badge' => CarBadge::Hot]);
        $make('hot-cheaper', 600, ['badge' => CarBadge::Hot]);
        Car::factory()->draft()->create(['slug' => 'draft-hot', 'category_id' => $category->id, 'badge' => CarBadge::Hot, 'base_price' => 50_000_000]);

        $deals = $this->props()['deals'];

        $this->assertSame(['hot-cheaper', 'hot-expensive', 'great-cheap', 'great-pricier'], array_column($deals, 'slug'));
        $this->assertSame('great', $deals[2]['price_meter']);
    }

    public function test_drafts_never_reach_featured_deals_or_stats(): void
    {
        Car::factory()->published()->create(['slug' => 'live']);
        Car::factory()->draft()->count(3)->create(['is_featured' => true, 'badge' => CarBadge::Hot]);
        Car::factory()->published()->create()->delete();

        $props = $this->props();
        $slugs = [...array_column($props['featured'], 'slug'), ...array_column($props['deals'], 'slug')];

        $this->assertSame(['live'], $slugs);
        $this->assertSame(1, $props['stats']['cars']);
        $this->assertSame(1, $props['stats']['brands']);
    }

    public function test_brands_without_published_cars_are_omitted(): void
    {
        $live = Brand::factory()->create(['name' => 'Alfa', 'slug' => 'alfa']);
        $draftOnly = Brand::factory()->create(['slug' => 'draft-only']);
        Brand::factory()->create(['slug' => 'empty']);
        Car::factory()->published()->for($live)->count(2)->create();
        Car::factory()->draft()->for($draftOnly)->create();

        $props = $this->props();

        $this->assertSame([['name' => 'Alfa', 'slug' => 'alfa', 'logo_url' => null]], $props['brands']);
        $this->assertSame(1, $props['stats']['brands']);
    }

    public function test_showroom_count_includes_every_showroom(): void
    {
        Showroom::factory()->count(3)->create();

        $this->assertSame(3, $this->props()['stats']['showrooms']);
    }

    public function test_home_renders_with_no_cars(): void
    {
        $props = $this->props();

        $this->assertSame([], $props['featured']);
        $this->assertSame([], $props['deals']);
        $this->assertSame([], $props['brands']);
        $this->assertSame(['cars' => 0, 'brands' => 0, 'showrooms' => 0], $props['stats']);
    }
}
