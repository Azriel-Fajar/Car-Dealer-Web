<?php

namespace Tests\Feature\Account;

use App\Enums\OrderStatus;
use App\Models\Car;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Services\OrderStatusService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class AccountAccessTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Fase 4 routes × role. Expected: guest → login redirect; customer allowed;
     * sales/admin forbidden (or, for the shared proof route, allowed).
     *
     * @return array<string, array{0: string, 1: string, 2: int|null, 3: int, 4: int, 5: int}>
     */
    public static function matrix(): array
    {
        // [name, method, guest, customer, sales, admin]; null guest = login redirect (302)
        return [
            'account overview' => ['account', 'get', 302, 200, 403, 403],
            'orders index' => ['account.orders.index', 'get', 302, 200, 403, 403],
            'wishlist page' => ['account.wishlist', 'get', 302, 200, 403, 403],
            'checkout' => ['checkout.show', 'get', 302, 302, 403, 403],
            'configurator' => ['cars.configure', 'get', 200, 200, 200, 200],
        ];
    }

    #[DataProvider('matrix')]
    public function test_route_access_matrix(string $route, string $method, int $guest, int $customer, int $sales, int $admin): void
    {
        $car = Car::factory()->published()->create();
        $parameters = $route === 'cars.configure' ? [$car] : [];

        $this->{$method}(route($route, $parameters))->assertStatus($guest);
        $this->assertGuest();

        $expected = ['customer' => $customer, 'sales' => $sales, 'admin' => $admin];

        foreach ($expected as $role => $status) {
            $user = User::factory()->{$role}()->create();
            $this->actingAs($user)->{$method}(route($route, $parameters))->assertStatus($status);
        }
    }

    public function test_guest_is_sent_to_login_for_account_checkout_wishlist_and_proof(): void
    {
        $car = Car::factory()->published()->create();
        $order = Order::factory()->create();
        $payment = Payment::factory()->create(['order_id' => $order->id]);

        foreach ([
            route('account'),
            route('account.orders.show', $order),
            route('checkout.show'),
            route('payments.proof', $payment),
        ] as $url) {
            $this->get($url)->assertRedirect(route('login'));
        }

        $this->post(route('wishlist.toggle', $car))->assertRedirect(route('login'));
        $this->post(route('account.orders.payments.store', $order))->assertRedirect(route('login'));
    }

    public function test_staff_is_forbidden_on_customer_writes(): void
    {
        $car = Car::factory()->published()->create();
        $order = Order::factory()->create();

        foreach ([User::factory()->sales()->create(), User::factory()->admin()->create()] as $staff) {
            $this->actingAs($staff);
            $this->post(route('wishlist.toggle', $car))->assertForbidden();
            $this->post(route('checkout.store'), [])->assertForbidden();
            $this->post(route('account.orders.payments.store', $order), [])->assertForbidden();
        }
    }

    public function test_overview_shows_only_own_active_orders_with_recent_timeline(): void
    {
        $customer = User::factory()->customer()->create();
        $active = Order::factory()->create(['user_id' => $customer->id]);
        $statuses = app(OrderStatusService::class);
        $statuses->record($active, $customer, 'Pesanan dibuat');
        $statuses->transition($active, OrderStatus::WaitingVerification, $customer, 'Bukti transfer dikirim');
        Order::factory()->create(['user_id' => $customer->id, 'status' => OrderStatus::Completed]);
        Order::factory()->create(['user_id' => $customer->id, 'status' => OrderStatus::Cancelled]);
        Order::factory()->create();
        $customer->wishlistCars()->attach(Car::factory()->published()->create()->id);

        $this->actingAs($customer)->get(route('account'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('account/index')
                ->has('active_orders', 1)
                ->where('active_orders.0.code', $active->code)
                ->has('active_orders.0.timeline', 2)
                ->where('active_orders.0.timeline.1.note', 'Bukti transfer dikirim')
                ->where('wishlist_count', 1));
    }

    public function test_overview_caps_active_orders_at_three(): void
    {
        $customer = User::factory()->customer()->create();
        for ($i = 0; $i < 5; $i++) {
            Order::factory()->create(['user_id' => $customer->id]);
        }

        $this->actingAs($customer)->get(route('account'))
            ->assertInertia(fn (Assert $page) => $page->has('active_orders', 3));
    }
}
