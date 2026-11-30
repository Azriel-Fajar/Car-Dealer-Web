<?php

namespace Tests\Feature\Account;

use App\Enums\CarStatus;
use App\Enums\DeliveryMethod;
use App\Enums\OptionGroup;
use App\Enums\OrderStatus;
use App\Enums\PaymentScheme;
use App\Models\Car;
use App\Models\CarColor;
use App\Models\CarOption;
use App\Models\Configuration;
use App\Models\Order;
use App\Models\Showroom;
use App\Models\User;
use App\Services\CreditSimulator;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class CheckoutTest extends TestCase
{
    use RefreshDatabase;

    private Car $car;

    private CarColor $color;

    private CarOption $wheels;

    private CarOption $package;

    protected function setUp(): void
    {
        parent::setUp();

        $this->car = Car::factory()->published()->create(['base_price' => 485_000_000]);
        $this->color = CarColor::factory()->for($this->car)->create(['price_delta' => 7_500_000]);
        $this->wheels = CarOption::factory()->for($this->car)->create(['group' => OptionGroup::Wheels, 'price' => 12_000_000]);
        $this->package = CarOption::factory()->for($this->car)->create(['group' => OptionGroup::Package, 'price' => 3_500_000]);
    }

    /**
     * Configure the car through the real configurator endpoint (as guest or the acting user).
     */
    private function configure(): Configuration
    {
        $this->post(route('cars.configure.store', $this->car), [
            'color_id' => $this->color->id,
            'option_ids' => [$this->wheels->id, $this->package->id],
        ])->assertRedirect(route('checkout.show'));

        return Configuration::query()->latest('id')->firstOrFail();
    }

    private function ownedConfiguration(User $user): Configuration
    {
        $configuration = Configuration::factory()->for($user)->create([
            'car_id' => $this->car->id,
            'car_color_id' => $this->color->id,
            'total_price' => 508_000_000,
        ]);
        $configuration->options()->attach([
            $this->wheels->id => ['price' => 12_000_000],
            $this->package->id => ['price' => 3_500_000],
        ]);

        return $configuration;
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function payload(Configuration $configuration, array $overrides = []): array
    {
        return array_merge([
            'configuration_id' => $configuration->id,
            'phone' => '0812-3456 7890',
            'payment_scheme' => 'cash',
            'delivery_method' => 'pickup',
            'showroom_id' => $this->car->showroom_id,
            'notes' => 'Tolong siapkan plat nomor.',
        ], $overrides);
    }

    private function assertCheckoutPage(Configuration $configuration): void
    {
        $this->get(route('checkout.show'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('account/checkout')
                ->where('configuration.id', $configuration->id)
                ->where('configuration.car.slug', $this->car->slug)
                ->where('configuration.color', ['name' => $this->color->name, 'hex' => $this->color->hex])
                ->where('configuration.options', [
                    ['group' => 'Velg', 'name' => $this->wheels->name, 'price' => 12_000_000],
                    ['group' => 'Paket', 'name' => $this->package->name, 'price' => 3_500_000],
                ])
                ->where('configuration.total_price', 508_000_000)
                ->has('user', fn (Assert $user) => $user->hasAll(['name', 'email', 'phone']))
                ->has('showrooms', Showroom::count())
                ->where('credit.down_payment_percents', config('dealer.credit.down_payment_percents'))
                ->where('credit.tenor_months', config('dealer.credit.tenor_months'))
                ->where('booking_fee', config('dealer.booking_fee'))
                ->where('default_showroom_id', $this->car->showroom_id));
    }

    public function test_guest_configuration_survives_login(): void
    {
        $configuration = $this->configure();
        $this->assertNull($configuration->user_id);

        $this->get(route('checkout.show'))->assertRedirect(route('login'));

        $customer = User::factory()->customer()->create();
        $this->post(route('login.store'), ['email' => $customer->email, 'password' => 'password'])
            ->assertRedirect(route('checkout.show'));

        $this->assertCheckoutPage($configuration);
        $this->assertSame($customer->id, $configuration->fresh()?->user_id);
    }

    public function test_guest_configuration_survives_registration(): void
    {
        $configuration = $this->configure();

        $this->get(route('checkout.show'))->assertRedirect(route('login'));

        $this->post(route('register.store'), [
            'name' => 'Ani', 'email' => 'ani@example.com',
            'password' => 'password', 'password_confirmation' => 'password',
        ])->assertRedirect(route('checkout.show'));

        $this->assertCheckoutPage($configuration);
        $this->assertSame(User::where('email', 'ani@example.com')->value('id'), $configuration->fresh()?->user_id);
    }

    public function test_staff_login_with_intended_checkout_lands_on_dashboard_and_cannot_open_checkout(): void
    {
        $this->configure();
        $this->get(route('checkout.show'))->assertRedirect(route('login'));

        $admin = User::factory()->admin()->create();
        $this->post(route('login.store'), ['email' => $admin->email, 'password' => 'password'])
            ->assertRedirect(route('dashboard'));

        $this->get(route('checkout.show'))->assertForbidden();
        $this->post(route('checkout.store'), [])->assertForbidden();
    }

    public function test_customer_with_configuration_in_session_sees_checkout(): void
    {
        $customer = User::factory()->customer()->create();
        $configuration = $this->ownedConfiguration($customer);

        $this->actingAs($customer)->withSession(['checkout.configuration_id' => $configuration->id]);
        $this->assertCheckoutPage($configuration);
    }

    public function test_missing_configuration_redirects_to_catalog_with_toast(): void
    {
        $this->actingAs(User::factory()->customer()->create())
            ->get(route('checkout.show'))
            ->assertRedirect(route('cars.index'))
            ->assertInertiaFlash('toast', ['type' => 'error', 'message' => 'Pilih dan konfigurasi mobil dulu.']);
    }

    public function test_foreign_configuration_is_not_found(): void
    {
        $other = $this->ownedConfiguration(User::factory()->customer()->create());
        $customer = User::factory()->customer()->create();

        $this->actingAs($customer)
            ->withSession(['checkout.configuration_id' => $other->id])
            ->get(route('checkout.show'))
            ->assertNotFound();

        $this->post(route('checkout.store'), $this->payload($other))->assertNotFound();
        $this->assertDatabaseCount('orders', 0);
    }

    public function test_cash_pickup_places_order(): void
    {
        Carbon::setTestNow('2026-11-30 10:00:00');
        $customer = User::factory()->customer()->create(['phone' => null]);
        $configuration = $this->ownedConfiguration($customer);

        $response = $this->actingAs($customer)
            ->withSession(['checkout.configuration_id' => $configuration->id])
            ->post(route('checkout.store'), $this->payload($configuration, ['total_price' => 1, 'booking_fee' => 1]));

        $order = Order::query()->sole();
        $response->assertRedirect(route('account.orders.show', $order))
            ->assertSessionMissing('checkout.configuration_id')
            ->assertInertiaFlash('toast', ['type' => 'success', 'message' => 'Pesanan dibuat. Silakan lakukan pembayaran booking fee.']);

        $this->assertSame('PM-2611-0001', $order->code);
        $this->assertSame(OrderStatus::PendingPayment, $order->status);
        $this->assertSame($customer->id, $order->user_id);
        $this->assertSame(508_000_000, $order->subtotal);
        $this->assertSame(config('dealer.booking_fee'), $order->booking_fee);
        $this->assertSame(PaymentScheme::Cash, $order->payment_scheme);
        $this->assertNull($order->dp_amount);
        $this->assertNull($order->tenor_months);
        $this->assertNull($order->monthly_installment);
        $this->assertSame(DeliveryMethod::Pickup, $order->delivery_method);
        $this->assertSame($this->car->showroom_id, $order->showroom_id);
        $this->assertNull($order->delivery_address);
        $this->assertSame("{$this->car->brand->name} {$this->car->name} {$this->car->year}", $order->car_name);
        $this->assertSame($this->color->name, $order->color_name);
        $this->assertSame('Tolong siapkan plat nomor.', $order->notes);
        $this->assertTrue($order->payment_due_at?->equalTo(now()->addHours(config('dealer.payment_due_hours'))));

        $this->assertCount(1, $order->histories);
        $this->assertSame(OrderStatus::PendingPayment, $order->histories->first()?->status);
        $this->assertSame('Pesanan dibuat', $order->histories->first()?->note);
        $this->assertSame('0812-3456 7890', $customer->fresh()?->phone);
    }

    public function test_credit_order_stores_simulator_figures(): void
    {
        $customer = User::factory()->customer()->create();
        $configuration = $this->ownedConfiguration($customer);

        $this->actingAs($customer)->post(route('checkout.store'), $this->payload($configuration, [
            'payment_scheme' => 'credit', 'dp_percent' => 30, 'tenor_months' => 36,
        ]))->assertRedirect();

        $order = Order::query()->sole();
        $expected = CreditSimulator::simulate(508_000_000, 30, 36);
        $this->assertSame(PaymentScheme::Credit, $order->payment_scheme);
        $this->assertSame($expected['down_payment'], $order->dp_amount);
        $this->assertSame(36, $order->tenor_months);
        $this->assertSame($expected['monthly_installment'], $order->monthly_installment);
    }

    public function test_delivery_uses_address_and_car_showroom(): void
    {
        $customer = User::factory()->customer()->create();
        $configuration = $this->ownedConfiguration($customer);
        $otherShowroom = Showroom::factory()->create();

        $this->actingAs($customer)->post(route('checkout.store'), $this->payload($configuration, [
            'delivery_method' => 'delivery',
            'showroom_id' => $otherShowroom->id,
            'delivery_address' => 'Jl. Raya Kuta No. 88, Badung, Bali',
        ]))->assertRedirect();

        $order = Order::query()->sole();
        $this->assertSame(DeliveryMethod::Delivery, $order->delivery_method);
        $this->assertSame('Jl. Raya Kuta No. 88, Badung, Bali', $order->delivery_address);
        $this->assertSame($this->car->showroom_id, $order->showroom_id);
    }

    public function test_invalid_payloads_are_rejected(): void
    {
        $customer = User::factory()->customer()->create();
        $configuration = $this->ownedConfiguration($customer);
        $this->actingAs($customer);

        $cases = [
            'dp_percent' => ['payment_scheme' => 'credit', 'dp_percent' => 15, 'tenor_months' => 36],
            'tenor_months' => ['payment_scheme' => 'credit', 'dp_percent' => 30, 'tenor_months' => 18],
            'delivery_address' => ['delivery_method' => 'delivery', 'delivery_address' => null],
            'showroom_id' => ['delivery_method' => 'pickup', 'showroom_id' => null],
            'phone' => ['phone' => 'abc'],
        ];

        foreach ($cases as $field => $overrides) {
            $this->post(route('checkout.store'), $this->payload($configuration, $overrides))
                ->assertSessionHasErrors($field);
            $this->postJson(route('checkout.store'), $this->payload($configuration, $overrides))
                ->assertUnprocessable()
                ->assertJsonValidationErrors($field);
        }

        $this->assertDatabaseCount('orders', 0);
    }

    public function test_second_submit_redirects_to_existing_order(): void
    {
        $customer = User::factory()->customer()->create();
        $configuration = $this->ownedConfiguration($customer);
        $this->actingAs($customer);

        $this->post(route('checkout.store'), $this->payload($configuration))->assertRedirect();
        $order = Order::query()->sole();

        $this->post(route('checkout.store'), $this->payload($configuration, ['payment_scheme' => 'credit', 'dp_percent' => 20, 'tenor_months' => 12]))
            ->assertRedirect(route('account.orders.show', $order));

        $this->withSession(['checkout.configuration_id' => $configuration->id])
            ->get(route('checkout.show'))
            ->assertRedirect(route('account.orders.show', $order));

        $this->assertDatabaseCount('orders', 1);
        $this->assertSame(PaymentScheme::Cash, $order->fresh()?->payment_scheme);
    }

    /**
     * @return array<string, array{string, string}>
     */
    public static function unavailableCars(): array
    {
        return [
            'draft' => ['draft', 'cars.index'],
            'sold out' => ['sold_out', 'cars.show'],
            'soft-deleted' => ['trashed', 'cars.index'],
        ];
    }

    private function makeUnavailable(string $state): void
    {
        if ($state === 'trashed') {
            $this->car->delete();

            return;
        }

        $this->car->forceFill(['status' => CarStatus::from($state)])->saveQuietly();
    }

    private function unavailableTarget(string $route): string
    {
        return $route === 'cars.show' ? route('cars.show', $this->car) : route('cars.index');
    }

    #[DataProvider('unavailableCars')]
    public function test_unavailable_car_on_submit_redirects_without_order(string $state, string $route): void
    {
        $customer = User::factory()->customer()->create();
        $configuration = $this->ownedConfiguration($customer);
        $this->makeUnavailable($state);

        $this->actingAs($customer)
            ->post(route('checkout.store'), $this->payload($configuration))
            ->assertRedirect($this->unavailableTarget($route))
            ->assertInertiaFlash('toast', ['type' => 'error', 'message' => 'Mobil ini sudah tidak tersedia.']);

        $this->assertDatabaseCount('orders', 0);
    }

    #[DataProvider('unavailableCars')]
    public function test_unavailable_car_on_checkout_page_redirects(string $state, string $route): void
    {
        $customer = User::factory()->customer()->create();
        $configuration = $this->ownedConfiguration($customer);
        $this->makeUnavailable($state);

        $this->actingAs($customer)
            ->withSession(['checkout.configuration_id' => $configuration->id])
            ->get(route('checkout.show'))
            ->assertRedirect($this->unavailableTarget($route))
            ->assertInertiaFlash('toast', ['type' => 'error', 'message' => 'Mobil ini sudah tidak tersedia.']);

        $this->assertDatabaseCount('orders', 0);
    }

    public function test_order_page_is_owner_only(): void
    {
        $order = Order::factory()->create();

        $this->actingAs($order->user)
            ->get(route('account.orders.show', $order))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('account/orders/show')
                ->where('order.code', $order->code)
                ->where('order.status.value', 'pending_payment')
                ->where('order.car_name', $order->car_name));

        $this->actingAs(User::factory()->customer()->create())
            ->get(route('account.orders.show', $order))
            ->assertForbidden();
    }
}
