<?php

namespace Tests\Feature\Public;

use App\Enums\OptionGroup;
use App\Models\Car;
use App\Models\CarColor;
use App\Models\CarOption;
use App\Models\Configuration;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ConfiguratorTest extends TestCase
{
    use RefreshDatabase;

    private Car $car;

    private CarColor $color;

    private CarOption $wheels;

    private CarOption $package;

    protected function setUp(): void
    {
        parent::setUp();

        // Ruling fixture: 485 000 000 + 7 500 000 + (12 000 000 + 3 500 000) = 508 000 000.
        $this->car = Car::factory()->published()->create(['base_price' => 485_000_000]);
        CarColor::factory()->for($this->car)->create(['price_delta' => 0]);
        $this->color = CarColor::factory()->for($this->car)->create(['price_delta' => 7_500_000]);
        $this->wheels = CarOption::factory()->for($this->car)->create(['group' => OptionGroup::Wheels, 'price' => 12_000_000]);
        $this->package = CarOption::factory()->for($this->car)->create(['group' => OptionGroup::Package, 'price' => 3_500_000]);
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function payload(array $overrides = []): array
    {
        return array_merge([
            'color_id' => $this->color->id,
            'option_ids' => [$this->wheels->id, $this->package->id],
        ], $overrides);
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function assertRejected(string $field, array $overrides, ?Car $car = null): void
    {
        Cache::flush(); // each attempt would otherwise count toward the throttle
        $this->post(route('cars.configure.store', $car ?? $this->car), $this->payload($overrides))
            ->assertSessionHasErrors($field);
        $this->assertDatabaseCount('configurations', 0);
    }

    public function test_guest_sees_published_car_with_grouped_options_and_booking_fee(): void
    {
        $interior = CarOption::factory()->for($this->car)->create(['group' => OptionGroup::Interior]);
        CarOption::factory()->for(Car::factory()->published())->create(['group' => OptionGroup::Wheels]);

        $this->get("/cars/{$this->car->slug}/configure")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/cars/configure')
                ->where('car.slug', $this->car->slug)
                ->where('car.base_price', 485_000_000)
                ->has('car.colors', 2)
                ->has('options.wheels', 1, fn (Assert $option) => $option
                    ->where('id', $this->wheels->id)
                    ->where('price', 12_000_000)
                    ->hasAll(['name', 'description', 'image_url']))
                ->has('options.interior', 1, fn (Assert $option) => $option->where('id', $interior->id)->etc())
                ->has('options.package', 1, fn (Assert $option) => $option->where('id', $this->package->id)->etc())
                ->where('booking_fee', 5_000_000));
    }

    public function test_options_groups_are_empty_arrays_when_car_has_no_options(): void
    {
        $car = Car::factory()->published()->create();

        $this->get(route('cars.configure', $car))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('options', ['wheels' => [], 'interior' => [], 'package' => []]));
    }

    public function test_draft_sold_out_and_trashed_cars_are_not_found(): void
    {
        $draft = Car::factory()->draft()->create();
        $soldOut = Car::factory()->soldOut()->create();
        $trashed = Car::factory()->published()->create();
        $trashed->delete();

        foreach ([$draft, $soldOut, $trashed] as $car) {
            $this->get("/cars/{$car->slug}/configure")->assertNotFound();
            $this->post("/cars/{$car->slug}/configure", ['color_id' => null, 'option_ids' => []])->assertNotFound();
        }

        $this->assertDatabaseCount('configurations', 0);
    }

    public function test_guest_post_creates_configuration_with_snapshot_and_redirects_to_checkout(): void
    {
        $this->post(route('cars.configure.store', $this->car), $this->payload())
            ->assertRedirect('/checkout')
            ->assertSessionHasNoErrors();

        $this->assertDatabaseCount('configurations', 1);
        $configuration = Configuration::with('options')->firstOrFail();

        $this->assertNull($configuration->user_id);
        $this->assertSame($this->car->id, $configuration->car_id);
        $this->assertSame($this->color->id, $configuration->car_color_id);
        $this->assertSame(508_000_000, $configuration->total_price);
        $this->assertEqualsCanonicalizing(
            [$this->wheels->id => 12_000_000, $this->package->id => 3_500_000],
            $configuration->options->mapWithKeys(fn (CarOption $option) => [$option->id => (int) $option->pivot->price])->all(),
        );
        $this->assertSame($configuration->id, session('checkout.configuration_id'));
    }

    public function test_pivot_price_is_a_snapshot(): void
    {
        $this->post(route('cars.configure.store', $this->car), $this->payload());

        $this->wheels->update(['price' => 99_000_000]);

        $this->assertDatabaseHas('configuration_option', ['car_option_id' => $this->wheels->id, 'price' => 12_000_000]);
    }

    public function test_guest_following_the_redirect_is_sent_to_login(): void
    {
        $this->post(route('cars.configure.store', $this->car), $this->payload());

        $this->get('/checkout')->assertRedirect(route('login'));
    }

    public function test_logged_in_customer_post_sets_user_id(): void
    {
        $customer = User::factory()->customer()->create();

        $this->actingAs($customer)
            ->post(route('cars.configure.store', $this->car), $this->payload())
            ->assertRedirect('/checkout');

        $this->assertSame($customer->id, Configuration::firstOrFail()->user_id);
    }

    public function test_no_options_is_valid_and_costs_base_plus_color(): void
    {
        $this->post(route('cars.configure.store', $this->car), ['color_id' => $this->color->id])
            ->assertRedirect('/checkout');

        $this->assertSame(492_500_000, Configuration::firstOrFail()->total_price);
    }

    public function test_car_without_colors_accepts_null_color(): void
    {
        $car = Car::factory()->published()->create(['base_price' => 300_000_000]);

        $this->post(route('cars.configure.store', $car), ['color_id' => null, 'option_ids' => []])
            ->assertRedirect('/checkout');

        $configuration = Configuration::firstOrFail();
        $this->assertNull($configuration->car_color_id);
        $this->assertSame(300_000_000, $configuration->total_price);
    }

    public function test_client_total_price_and_user_id_are_ignored(): void
    {
        $other = User::factory()->customer()->create();

        $this->post(route('cars.configure.store', $this->car), $this->payload(['total_price' => 1, 'user_id' => $other->id]))
            ->assertRedirect('/checkout');

        $configuration = Configuration::firstOrFail();
        $this->assertSame(508_000_000, $configuration->total_price);
        $this->assertNull($configuration->user_id);
    }

    public function test_tampered_payloads_are_rejected(): void
    {
        $foreignCar = Car::factory()->published()->create();
        $foreignColor = CarColor::factory()->for($foreignCar)->create();
        $foreignOption = CarOption::factory()->for($foreignCar)->create(['group' => OptionGroup::Package]);
        $wheels2 = CarOption::factory()->for($this->car)->create(['group' => OptionGroup::Wheels]);
        $interior1 = CarOption::factory()->for($this->car)->create(['group' => OptionGroup::Interior]);
        $interior2 = CarOption::factory()->for($this->car)->create(['group' => OptionGroup::Interior]);

        $this->assertRejected('color_id', ['color_id' => $foreignColor->id]);
        $this->assertRejected('color_id', ['color_id' => 999_999]);
        $this->assertRejected('color_id', ['color_id' => null]);
        $this->assertRejected('color_id', ['color_id' => 'abc']);
        $this->assertRejected('option_ids.0', ['option_ids' => [$foreignOption->id]]);
        $this->assertRejected('option_ids.0', ['option_ids' => [999_999]]);
        $this->assertRejected('option_ids', ['option_ids' => 'semua']);
        $this->assertRejected('option_ids.0', ['option_ids' => [$this->package->id, $this->package->id]]);
        $this->assertRejected('option_ids', ['option_ids' => [$this->wheels->id, $wheels2->id]]);
        $this->assertRejected('option_ids', ['option_ids' => [$interior1->id, $interior2->id]]);
        $this->assertRejected('color_id', ['color_id' => $foreignColor->id], Car::factory()->published()->create());
    }

    public function test_validation_messages_are_indonesian(): void
    {
        $foreignOption = CarOption::factory()->for(Car::factory())->create();
        $wheels2 = CarOption::factory()->for($this->car)->create(['group' => OptionGroup::Wheels]);

        $this->post(route('cars.configure.store', $this->car), ['color_id' => null, 'option_ids' => [$foreignOption->id]])
            ->assertSessionHasErrors([
                'color_id' => 'Pilih warna mobil.',
                'option_ids.0' => 'Opsi tidak tersedia untuk mobil ini.',
            ]);

        $this->post(route('cars.configure.store', $this->car), $this->payload(['option_ids' => [$this->wheels->id, $wheels2->id]]))
            ->assertSessionHasErrors(['option_ids' => 'Pilih paling banyak satu velg.']);
    }

    public function test_twenty_first_post_within_a_minute_redirects_back_with_toast(): void
    {
        for ($i = 0; $i < 20; $i++) {
            $this->post(route('cars.configure.store', $this->car), $this->payload())->assertRedirect('/checkout');
        }

        $this->from(route('cars.configure', $this->car))
            ->post(route('cars.configure.store', $this->car), $this->payload())
            ->assertRedirect(route('cars.configure', $this->car))
            ->assertInertiaFlash('toast', [
                'type' => 'error',
                'message' => 'Terlalu banyak percobaan. Coba lagi nanti.',
            ]);

        $this->assertDatabaseCount('configurations', 20);
    }
}
