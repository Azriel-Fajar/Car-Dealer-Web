<?php

namespace Tests\Feature\Account;

use App\Enums\TestDriveStatus;
use App\Models\Car;
use App\Models\TestDrive;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\RateLimiter;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class TestDriveBookingTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;

    private Car $car;

    protected function setUp(): void
    {
        parent::setUp();

        RateLimiter::clear('test-drives');
        $this->customer = User::factory()->customer()->create();
        $this->car = Car::factory()->published()->create();
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function payload(array $overrides = []): array
    {
        return array_merge([
            'showroom_id' => $this->car->showroom_id,
            'date' => now()->addDays(3)->toDateString(),
            'time' => '11:00',
            'notes' => 'Ingin coba di tol.',
        ], $overrides);
    }

    private function book(array $overrides = [], ?User $as = null, ?Car $car = null)
    {
        return $this->actingAs($as ?? $this->customer)->post(route('cars.test-drive.store', $car ?? $this->car), $this->payload($overrides));
    }

    public function test_car_detail_carries_booking_options(): void
    {
        $this->get(route('cars.show', $this->car))
            ->assertInertia(fn (Assert $page) => $page
                ->where('test_drive.default_showroom_id', $this->car->showroom_id)
                ->where('test_drive.slots', config('dealer.test_drive.slots'))
                ->has('test_drive.showrooms', 1));
    }

    public function test_customer_books_a_test_drive(): void
    {
        $this->book()->assertRedirect(route('account.test-drives'));

        $drive = TestDrive::query()->sole();
        $this->assertSame($this->customer->id, $drive->user_id);
        $this->assertSame(TestDriveStatus::Requested, $drive->status);
        $this->assertSame(now()->addDays(3)->toDateString().' 11:00', $drive->scheduled_at->format('Y-m-d H:i'));
        $this->assertSame('Ingin coba di tol.', $drive->notes);
    }

    public function test_booking_validation(): void
    {
        $this->book(['date' => now()->toDateString()])->assertSessionHasErrors('date');
        $this->book(['date' => now()->addDays(31)->toDateString()])->assertSessionHasErrors('date');
        $this->book(['time' => '12:00'])->assertSessionHasErrors('time');
        $this->book(['showroom_id' => 999])->assertSessionHasErrors('showroom_id');
        $this->book(['notes' => str_repeat('a', 501)])->assertSessionHasErrors('notes');
        $this->assertSame(0, TestDrive::count());
    }

    public function test_one_active_booking_per_car_and_slot(): void
    {
        $this->book();
        $this->book(['time' => '15:00'])->assertSessionHasErrors('date');

        $other = User::factory()->customer()->create();
        $this->book([], $other)->assertSessionHasErrors('time');
        $this->book(['time' => '13:00'], $other)->assertSessionHasNoErrors();

        $this->assertSame(2, TestDrive::count());
    }

    public function test_unpublished_cars_cannot_be_booked(): void
    {
        $draft = Car::factory()->create();
        $this->book([], null, $draft)->assertRedirect(route('cars.show', $draft));

        $soldOut = Car::factory()->soldOut()->create();
        $this->book([], null, $soldOut)->assertRedirect(route('cars.show', $soldOut));

        $this->assertSame(0, TestDrive::count());
    }

    public function test_guest_and_staff_access(): void
    {
        $this->get(route('cars.test-drive', $this->car))->assertRedirect(route('login'));
        $this->post(route('cars.test-drive.store', $this->car), $this->payload())->assertRedirect(route('login'));
        $this->book([], User::factory()->sales()->create())->assertForbidden();

        $this->actingAs($this->customer)->get(route('cars.test-drive', $this->car))
            ->assertRedirect(route('cars.show', $this->car).'?jadwal=1');
    }

    public function test_account_page_lists_own_test_drives_and_allows_cancel(): void
    {
        $this->book();
        $mine = TestDrive::query()->sole();
        $theirs = TestDrive::factory()->create(['car_id' => $this->car->id]);

        $this->actingAs($this->customer)->get(route('account.test-drives'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('account/test-drives')
                ->has('test_drives', 1)
                ->where('test_drives.0.id', $mine->id)
                ->where('test_drives.0.can_cancel', true));

        $this->actingAs($this->customer)->post(route('account.test-drives.cancel', $theirs))->assertForbidden();
        $this->assertSame(TestDriveStatus::Requested, $theirs->fresh()->status);

        $this->actingAs($this->customer)->post(route('account.test-drives.cancel', $mine))->assertRedirect(route('account.test-drives'));
        $this->assertSame(TestDriveStatus::Cancelled, $mine->fresh()->status);
    }

    public function test_past_or_finished_test_drives_cannot_be_cancelled(): void
    {
        $past = TestDrive::factory()->create(['user_id' => $this->customer->id, 'scheduled_at' => now()->subDay()]);
        $done = TestDrive::factory()->create(['user_id' => $this->customer->id, 'status' => TestDriveStatus::Completed]);

        $this->actingAs($this->customer)->post(route('account.test-drives.cancel', $past));
        $this->actingAs($this->customer)->post(route('account.test-drives.cancel', $done));

        $this->assertSame(TestDriveStatus::Requested, $past->fresh()->status);
        $this->assertSame(TestDriveStatus::Completed, $done->fresh()->status);
    }

    public function test_account_overview_shows_next_test_drive(): void
    {
        $this->book();

        $this->actingAs($this->customer)->get(route('account'))
            ->assertInertia(fn (Assert $page) => $page->where('next_test_drive.car.slug', $this->car->slug));
    }
}
