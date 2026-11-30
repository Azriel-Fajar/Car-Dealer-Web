<?php

namespace Tests\Feature\Account;

use App\Models\Car;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class WishlistTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_toggles_car_in_and_out_of_wishlist(): void
    {
        $customer = User::factory()->customer()->create();
        $car = Car::factory()->published()->create();

        $this->actingAs($customer)
            ->from(route('cars.show', $car))
            ->post(route('wishlist.toggle', $car))
            ->assertRedirect(route('cars.show', $car))
            ->assertInertiaFlash('toast', ['type' => 'success', 'message' => 'Disimpan ke wishlist.']);
        $this->assertSame(1, $customer->wishlistCars()->count());

        $this->post(route('wishlist.toggle', $car))
            ->assertInertiaFlash('toast', ['type' => 'success', 'message' => 'Dihapus dari wishlist.']);
        $this->assertSame(0, $customer->wishlistCars()->count());
    }

    public function test_draft_and_trashed_cars_cannot_be_saved(): void
    {
        $customer = User::factory()->customer()->create();
        $draft = Car::factory()->create(['status' => 'draft']);
        $trashed = Car::factory()->published()->create();
        $trashed->delete();

        $this->actingAs($customer)->post(route('wishlist.toggle', $draft))->assertNotFound();
        $this->post(route('wishlist.toggle', $trashed))->assertNotFound();
        $this->assertSame(0, $customer->wishlistCars()->count());
    }

    public function test_guest_is_redirected_to_login_and_staff_is_forbidden(): void
    {
        $car = Car::factory()->published()->create();

        $this->post(route('wishlist.toggle', $car))->assertRedirect(route('login'));

        foreach ([User::factory()->sales()->create(), User::factory()->admin()->create()] as $staff) {
            $this->actingAs($staff)->post(route('wishlist.toggle', $car))->assertForbidden();
        }
    }

    public function test_shared_prop_lists_ids_for_customer_and_empty_for_guest_and_staff(): void
    {
        $car = Car::factory()->published()->create();
        $customer = User::factory()->customer()->create();
        $customer->wishlistCars()->attach($car->id);

        $this->actingAs($customer)->get(route('cars.index'))
            ->assertInertia(fn (Assert $page) => $page->where('auth.wishlist', [$car->id]));

        $this->actingAs(User::factory()->sales()->create())->get(route('cars.index'))
            ->assertInertia(fn (Assert $page) => $page->where('auth.wishlist', []));

        auth()->logout();
        $this->get(route('cars.index'))
            ->assertInertia(fn (Assert $page) => $page->where('auth.wishlist', []));
    }

    public function test_wishlist_page_lists_only_visible_cars_latest_saved_first(): void
    {
        $customer = User::factory()->customer()->create();
        $first = Car::factory()->published()->create();
        $second = Car::factory()->published()->create();
        $hidden = Car::factory()->published()->create();
        $customer->wishlistCars()->attach($first->id, ['created_at' => now()->subDay(), 'updated_at' => now()->subDay()]);
        $customer->wishlistCars()->attach($second->id, ['created_at' => now(), 'updated_at' => now()]);
        $customer->wishlistCars()->attach($hidden->id, ['created_at' => now()->subHour(), 'updated_at' => now()->subHour()]);
        $hidden->update(['status' => 'draft']);

        $this->actingAs($customer)->get(route('account.wishlist'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('account/wishlist')
                ->has('cars', 2)
                ->where('cars.0.slug', $second->slug)
                ->where('cars.1.slug', $first->slug));
    }

    public function test_wishlist_page_is_customer_only(): void
    {
        $this->get(route('account.wishlist'))->assertRedirect(route('login'));
        $this->actingAs(User::factory()->sales()->create())->get(route('account.wishlist'))->assertForbidden();
    }
}
