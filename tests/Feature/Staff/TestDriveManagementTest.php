<?php

namespace Tests\Feature\Staff;

use App\Enums\TestDriveStatus;
use App\Models\Car;
use App\Models\TestDrive;
use App\Models\User;
use App\Notifications\TestDriveUpdated;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class TestDriveManagementTest extends TestCase
{
    use RefreshDatabase;

    private User $sales;

    protected function setUp(): void
    {
        parent::setUp();

        Notification::fake();
        $this->sales = User::factory()->sales()->create();
    }

    private function drive(TestDriveStatus $status = TestDriveStatus::Requested): TestDrive
    {
        return TestDrive::factory()->create([
            'user_id' => User::factory()->customer(),
            'car_id' => Car::factory()->published(),
            'status' => $status,
        ]);
    }

    public function test_index_lists_and_filters_test_drives(): void
    {
        $requested = $this->drive();
        $this->drive(TestDriveStatus::Completed);

        $this->actingAs($this->sales)->get(route('dashboard.test-drives.index', ['status' => 'requested']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard/test-drives/index')
                ->has('items.data', 1)
                ->where('items.data.0.id', $requested->id)
                ->where('items.data.0.customer.name', $requested->user->name)
                ->where('slots', config('dealer.test_drive.slots')));
    }

    public function test_confirm_assigns_sales_and_mails_customer(): void
    {
        $drive = $this->drive();

        $this->actingAs($this->sales)->post(route('dashboard.test-drives.confirm', $drive))->assertRedirect();

        $this->assertSame(TestDriveStatus::Confirmed, $drive->fresh()->status);
        $this->assertSame($this->sales->id, $drive->fresh()->sales_id);
        Notification::assertSentTo($drive->user, TestDriveUpdated::class, fn (TestDriveUpdated $n) => ! $n->rescheduled);
    }

    public function test_reschedule_moves_the_slot_and_confirms(): void
    {
        $drive = $this->drive();
        $date = now()->addDays(5)->toDateString();

        $this->actingAs($this->sales)->put(route('dashboard.test-drives.reschedule', $drive), ['date' => $date, 'time' => '15:00'])
            ->assertSessionHasNoErrors();

        $drive->refresh();
        $this->assertSame("{$date} 15:00", $drive->scheduled_at->format('Y-m-d H:i'));
        $this->assertSame(TestDriveStatus::Confirmed, $drive->status);
        Notification::assertSentTo($drive->user, TestDriveUpdated::class, fn (TestDriveUpdated $n) => $n->rescheduled);
    }

    public function test_reschedule_validates_date_and_slot(): void
    {
        $drive = $this->drive();

        $this->actingAs($this->sales)->put(route('dashboard.test-drives.reschedule', $drive), ['date' => now()->toDateString(), 'time' => '10:30'])
            ->assertSessionHasErrors(['date', 'time']);
        $this->actingAs($this->sales)->put(route('dashboard.test-drives.reschedule', $drive), ['date' => now()->addDays(60)->toDateString(), 'time' => '09:00'])
            ->assertSessionHasErrors('date');
    }

    public function test_complete_only_from_confirmed_and_cancel_only_while_active(): void
    {
        $requested = $this->drive();
        $this->actingAs($this->sales)->post(route('dashboard.test-drives.complete', $requested));
        $this->assertSame(TestDriveStatus::Requested, $requested->fresh()->status);

        $confirmed = $this->drive(TestDriveStatus::Confirmed);
        $this->actingAs($this->sales)->post(route('dashboard.test-drives.complete', $confirmed));
        $this->assertSame(TestDriveStatus::Completed, $confirmed->fresh()->status);

        $this->actingAs($this->sales)->post(route('dashboard.test-drives.cancel', $confirmed));
        $this->assertSame(TestDriveStatus::Completed, $confirmed->fresh()->status);

        $this->actingAs($this->sales)->post(route('dashboard.test-drives.cancel', $requested));
        $this->assertSame(TestDriveStatus::Cancelled, $requested->fresh()->status);
        Notification::assertSentTo($requested->user, TestDriveUpdated::class);
    }

    public function test_customers_cannot_manage_test_drives(): void
    {
        $drive = $this->drive();

        $this->actingAs($drive->user)->get(route('dashboard.test-drives.index'))->assertForbidden();
        $this->actingAs($drive->user)->post(route('dashboard.test-drives.confirm', $drive))->assertForbidden();
        $this->assertSame(TestDriveStatus::Requested, $drive->fresh()->status);
    }
}
