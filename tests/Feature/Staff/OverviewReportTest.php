<?php

namespace Tests\Feature\Staff;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Inquiry;
use App\Models\Order;
use App\Models\Payment;
use App\Models\TestDrive;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class OverviewReportTest extends TestCase
{
    use RefreshDatabase;

    public function test_overview_kpis_reflect_the_data(): void
    {
        $paid = Order::factory()->create(['status' => OrderStatus::BookingPaid]);
        Payment::factory()->create(['order_id' => $paid->id, 'status' => PaymentStatus::Approved, 'verified_at' => now(), 'amount' => 5_000_000]);
        $waiting = Order::factory()->waitingVerification()->create();
        Payment::factory()->create(['order_id' => $waiting->id]);
        Order::factory()->create(['status' => OrderStatus::Cancelled]);
        TestDrive::factory()->create(['scheduled_at' => now()->addHour()]);

        $this->actingAs(User::factory()->sales()->create())->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard/index')
                ->where('kpis.revenue_month', 5_000_000)
                ->where('kpis.orders_month', 2)
                ->where('kpis.pending_payments', 1)
                ->where('kpis.test_drives_today', now()->addHour()->isToday() ? 1 : 0)
                ->has('monthly', 6)
                ->where('monthly.5.sold', 1)
                ->where('monthly.5.sales_value', $paid->subtotal)
                ->where('top_models.0.car_name', $paid->car_name)
                ->has('recent_orders', 3)
                ->has('upcoming_test_drives', 1)
                ->where('dashboard.pending_payments', 1));
    }

    public function test_badge_counts_are_shared_with_staff_only(): void
    {
        Inquiry::factory()->create();

        $this->actingAs(User::factory()->admin()->create())->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page->where('dashboard.new_inquiries', 1));

        $this->actingAs(User::factory()->customer()->create())->get(route('account'))
            ->assertInertia(fn (Assert $page) => $page->where('dashboard', null));
    }

    public function test_customers_page_lists_only_customers_with_counts(): void
    {
        $order = Order::factory()->create();
        User::factory()->sales()->create();

        $this->actingAs(User::factory()->sales()->create())->get(route('dashboard.customers.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard/customers/index')
                ->has('items.data', 1)
                ->where('items.data.0.id', $order->user_id)
                ->where('items.data.0.orders_count', 1));
    }

    public function test_reports_aggregate_the_selected_year(): void
    {
        $order = Order::factory()->create(['status' => OrderStatus::Completed]);

        $this->actingAs(User::factory()->admin()->create())->get(route('dashboard.reports.index', ['year' => now()->year]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard/reports/index')
                ->where('year', now()->year)
                ->has('monthly', 12)
                ->where('totals.sold', 1)
                ->where('totals.sales_value', $order->subtotal)
                ->where('top_models.0.car_name', $order->car_name));

        $this->actingAs(User::factory()->admin()->create())->get(route('dashboard.reports.index', ['year' => 1999]))
            ->assertInertia(fn (Assert $page) => $page->where('year', now()->year));
    }

    public function test_reports_export_downloads_csv_for_selected_year(): void
    {
        $order = Order::factory()->create(['status' => OrderStatus::Completed]);
        $year = now()->year;

        $response = $this->actingAs(User::factory()->admin()->create())
            ->get(route('dashboard.reports.export', ['year' => $year]));

        $response->assertOk();
        $response->assertHeader('content-type', 'text/csv; charset=UTF-8');
        $response->assertDownload("laporan-penjualan-{$year}.csv");

        $csv = $response->streamedContent();
        $this->assertStringContainsString('Bulan,Pesanan,"Unit Terjual","Nilai Penjualan (Rp)","Uang Masuk (Rp)"', $csv);
        $this->assertStringContainsString($order->car_name, $csv);
        $this->assertStringContainsString((string) $order->subtotal, $csv);
    }

    /**
     * @return array<string, array{string, string, int, int, int}>
     */
    public static function staffRoutes(): array
    {
        // route, method, customer, sales, admin
        return [
            'overview' => ['dashboard', 'get', 403, 200, 200],
            'payments' => ['dashboard.payments.index', 'get', 403, 200, 200],
            'orders' => ['dashboard.orders.index', 'get', 403, 200, 200],
            'test drives' => ['dashboard.test-drives.index', 'get', 403, 200, 200],
            'inquiries' => ['dashboard.inquiries.index', 'get', 403, 200, 200],
            'customers' => ['dashboard.customers.index', 'get', 403, 200, 200],
            'reports' => ['dashboard.reports.index', 'get', 403, 403, 200],
            'reports export' => ['dashboard.reports.export', 'get', 403, 403, 200],
        ];
    }

    #[DataProvider('staffRoutes')]
    public function test_access_matrix(string $route, string $method, int $customer, int $sales, int $admin): void
    {
        $this->{$method}(route($route))->assertRedirect(route('login'));

        foreach (['customer' => $customer, 'sales' => $sales, 'admin' => $admin] as $role => $status) {
            $this->actingAs(User::factory()->{$role}()->create())->{$method}(route($route))->assertStatus($status);
        }
    }
}
