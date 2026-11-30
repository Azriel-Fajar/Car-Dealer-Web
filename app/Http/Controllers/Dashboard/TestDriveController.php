<?php

namespace App\Http\Controllers\Dashboard;

use App\Enums\TestDriveStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Dashboard\TestDriveScheduleRequest;
use App\Http\Resources\TestDriveResource;
use App\Models\TestDrive;
use App\Models\User;
use App\Notifications\TestDriveUpdated;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class TestDriveController extends Controller
{
    public function index(Request $request): Response
    {
        $q = $request->string('q')->trim()->toString();
        $status = TestDriveStatus::tryFrom($request->string('status')->toString());
        $when = in_array($request->query('when'), ['today', 'upcoming', 'past'], true) ? (string) $request->query('when') : null;

        $items = TestDrive::query()
            ->with(['user', 'car.brand', 'showroom', 'sales'])
            ->when($q !== '', fn ($query) => $query->where(fn ($match) => $match
                ->whereHas('user', fn ($user) => $user->where('name', 'like', "%{$q}%"))
                ->orWhereHas('car', fn ($car) => $car->where('name', 'like', "%{$q}%"))))
            ->when($status, fn ($query) => $query->where('status', $status))
            ->when($when === 'today', fn ($query) => $query->whereDate('scheduled_at', today()))
            ->when($when === 'upcoming', fn ($query) => $query->where('scheduled_at', '>=', now()))
            ->when($when === 'past', fn ($query) => $query->where('scheduled_at', '<', now()))
            ->when($when === 'past', fn ($query) => $query->latest('scheduled_at'), fn ($query) => $query->orderBy('scheduled_at'))
            ->orderBy('id')
            ->paginate(10)
            ->withQueryString()
            ->through(fn (TestDrive $drive) => (new TestDriveResource($drive))->resolve($request));

        return Inertia::render('dashboard/test-drives/index', [
            'items' => $items,
            'filters' => ['q' => $q === '' ? null : $q, 'status' => $status?->value, 'when' => $when],
            'statuses' => TestDriveStatus::options(),
            'slots' => config('dealer.test_drive.slots'),
            'max_days_ahead' => (int) config('dealer.test_drive.max_days_ahead'),
        ]);
    }

    public function confirm(Request $request, TestDrive $testDrive): RedirectResponse
    {
        return $this->change($request, $testDrive, [TestDriveStatus::Requested], TestDriveStatus::Confirmed, 'Test drive dikonfirmasi.', notify: true);
    }

    public function complete(Request $request, TestDrive $testDrive): RedirectResponse
    {
        return $this->change($request, $testDrive, [TestDriveStatus::Confirmed], TestDriveStatus::Completed, 'Test drive ditandai selesai.');
    }

    public function cancel(Request $request, TestDrive $testDrive): RedirectResponse
    {
        return $this->change($request, $testDrive, [TestDriveStatus::Requested, TestDriveStatus::Confirmed], TestDriveStatus::Cancelled, 'Test drive dibatalkan.', notify: true);
    }

    public function reschedule(TestDriveScheduleRequest $request, TestDrive $testDrive): RedirectResponse
    {
        /** @var User $staff */
        $staff = $request->user();
        $at = $request->scheduledAt();

        $result = DB::transaction(function () use ($testDrive, $staff, $at): ?string {
            $drive = TestDrive::query()->lockForUpdate()->findOrFail($testDrive->id);

            if (! $drive->status->isActive()) {
                return 'Test drive ini sudah tidak aktif.';
            }

            $taken = TestDrive::query()->active()->whereKeyNot($drive->id)
                ->where('car_id', $drive->car_id)->where('showroom_id', $drive->showroom_id)->where('scheduled_at', $at)->exists();

            if ($taken) {
                return 'Slot ini sudah dipesan untuk mobil yang sama.';
            }

            $drive->scheduled_at = $at;
            $drive->status = TestDriveStatus::Confirmed;
            $drive->sales_id ??= $staff->id;
            $drive->save();

            return null;
        });

        if ($result !== null) {
            return $this->toast('error', $result);
        }

        $testDrive->refresh()->user->notify(new TestDriveUpdated($testDrive, rescheduled: true));

        return $this->toast('success', 'Jadwal test drive diubah.');
    }

    /**
     * @param  list<TestDriveStatus>  $from
     */
    private function change(Request $request, TestDrive $testDrive, array $from, TestDriveStatus $to, string $message, bool $notify = false): RedirectResponse
    {
        /** @var User $staff */
        $staff = $request->user();

        $changed = DB::transaction(function () use ($testDrive, $from, $to, $staff): bool {
            $drive = TestDrive::query()->lockForUpdate()->findOrFail($testDrive->id);

            if (! in_array($drive->status, $from, true)) {
                return false;
            }

            $drive->status = $to;
            $drive->sales_id ??= $staff->id;
            $drive->save();

            return true;
        });

        if (! $changed) {
            return $this->toast('error', "Status test drive tidak bisa diubah ke {$to->label()}.");
        }

        if ($notify) {
            $testDrive->refresh()->user->notify(new TestDriveUpdated($testDrive));
        }

        return $this->toast('success', $message);
    }

    private function toast(string $type, string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => $type, 'message' => $message]);

        return back(fallback: route('dashboard.test-drives.index'));
    }
}
