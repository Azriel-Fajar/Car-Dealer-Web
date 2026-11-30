<?php

namespace Tests\Feature\Public;

use App\Models\Car;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CompareTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return list<string>
     */
    private function slugsFor(string $cars): array
    {
        $slugs = [];

        $this->get('/compare?cars='.$cars)
            ->assertOk()
            ->assertInertia(function (Assert $page) use (&$slugs) {
                $page->component('public/compare');
                $slugs = array_column($page->toArray()['props']['cars'], 'slug');
            });

        return $slugs;
    }

    public function test_two_slugs_render_in_the_given_order(): void
    {
        Car::factory()->published()->create(['slug' => 'alpha']);
        Car::factory()->published()->create(['slug' => 'beta']);

        $this->assertSame(['beta', 'alpha'], $this->slugsFor('beta,alpha'));
    }

    public function test_only_the_first_three_valid_slugs_are_used(): void
    {
        foreach (['a', 'b', 'c', 'd'] as $slug) {
            Car::factory()->published()->create(['slug' => $slug]);
        }

        $this->assertSame(['a', 'b', 'c'], $this->slugsFor('a,b,c,d'));
    }

    public function test_duplicate_slug_appears_once(): void
    {
        Car::factory()->published()->create(['slug' => 'a']);
        Car::factory()->published()->create(['slug' => 'b']);

        $this->assertSame(['a', 'b'], $this->slugsFor('a,a,b'));
    }

    public function test_draft_trashed_and_unknown_slugs_are_dropped(): void
    {
        Car::factory()->published()->create(['slug' => 'ok']);
        Car::factory()->draft()->create(['slug' => 'draft']);
        Car::factory()->published()->create(['slug' => 'gone'])->delete();

        $this->assertSame(['ok'], $this->slugsFor('draft,gone,nope,ok'));
    }

    public function test_invalid_slugs_do_not_use_up_the_three_slots(): void
    {
        foreach (['a', 'b', 'c'] as $slug) {
            Car::factory()->published()->create(['slug' => $slug]);
        }

        $this->assertSame(['a', 'b', 'c'], $this->slugsFor('nope,a,nope2,b,c'));
    }

    public function test_long_slug_list_is_capped_and_still_renders(): void
    {
        foreach (['a', 'b', 'c', 'd'] as $slug) {
            Car::factory()->published()->create(['slug' => $slug]);
        }

        $slugs = array_map(fn (int $i) => "nope-{$i}", range(1, 16));
        $slugs = [...$slugs, 'a', 'b', 'c', 'd'];

        $this->assertCount(20, $slugs);
        // Only the first 12 slugs are looked up, so the valid ones past it are ignored.
        $this->assertSame([], $this->slugsFor(implode(',', $slugs)));

        $this->assertLessThanOrEqual(3, count($this->slugsFor('a,b,c,d,'.implode(',', range(1, 16)))));
    }

    public function test_sold_out_car_can_be_compared(): void
    {
        Car::factory()->soldOut()->create(['slug' => 'sold']);

        $this->assertSame(['sold'], $this->slugsFor('sold'));
    }

    public function test_no_param_or_garbage_gives_empty_list(): void
    {
        $this->get('/compare')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('public/compare')->where('cars', []));

        $this->get('/compare?cars[]=x')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('cars', []));
    }

    public function test_car_without_media_renders(): void
    {
        Car::factory()->published()->create(['slug' => 'bare', 'hotspots' => null]);

        $this->get('/compare?cars=bare')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('cars.0.cover_url', null)
                ->where('cars.0.images', []));
    }
}
