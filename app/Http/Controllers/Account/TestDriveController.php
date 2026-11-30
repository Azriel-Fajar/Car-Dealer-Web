<?php

namespace App\Http\Controllers\Account;

use App\Enums\CarStatus;
use App\Enums\TestDriveStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Account\TestDriveRequest;
use App\Http\Resources\TestDriveResource;
use App\Models\Car;
use App\Models\TestDrive;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class TestDriveController extends Controller
{
    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();

        $drives = $user->testDrives()
            ->with(['user', 'car.brand', 'showroom', 'sales'])
            ->orderByRaw('CASE WHEN status IN (?, ?) THEN 0 ELSE 1 END', TestDriveStatus::activeValues())
            ->orderBy('scheduled_at')
            ->get()
            ->map(fn (TestDrive $drive) => [
                ...(new TestDriveResource($drive))->resolve($request),
                'can_cancel' => $drive->status->isActive() && $drive->scheduled_at->isFuture(),
            ])
            ->all();

        return Inertia::render('account/test-drives', ['test_drives' => $drives]);
    }

    /**
     * Guests reach the booking dialog through this URL so login brings them back to it.
     */
    public function prompt(Car $car): RedirectResponse
    {
        return redirect()->to(route('cars.show', $car).'?jadwal=1');
    }

    public function store(TestDriveRequest $request, Car $car): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        if ($car->status !== CarStatus::Published) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'Mobil ini sedang tidak tersedia untuk test drive.']);

            return to_route('cars.show', $car);
        }

        $at = $request->scheduledAt();
        $showroomId = $request->integer('showroom_id');

        DB::transaction(function () use ($user, $car, $at, $showroomId, $request): void {
            // Lock the car row so two bookings for the same slot serialise.
            Car::query()->lockForUpdate()->findOrFail($car->id);

            if (TestDrive::query()->active()->whereBelongsTo($user)->where('car_id', $car->id)->exists()) {
                throw ValidationException::withMessages(['date' => 'Anda sudah punya jadwal test drive aktif untuk mobil ini.']);
            }

            if (TestDrive::query()->active()->where('car_id', $car->id)->where('showroom_id', $showroomId)->where('scheduled_at', $at)->exists()) {
                throw ValidationException::withMessages(['time' => 'Slot ini sudah dipesan. Pilih jam lain.']);
            }

            $drive = new TestDrive(['notes' => $request->filled('notes') ? $request->string('notes')->trim()->toString() : null]);
            $drive->user_id = $user->id;
            $drive->car_id = $car->id;
            $drive->showroom_id = $showroomId;
            $drive->scheduled_at = $at;
            $drive->status = TestDriveStatus::Requested;
            $drive->save();
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Jadwal test drive terkirim. Tunggu konfirmasi dari sales kami.']);

        return to_route('account.test-drives');
    }

    public function cancel(Request $request, TestDrive $testDrive): RedirectResponse
    {
        abort_unless($testDrive->user_id === $request->user()?->id, 403);

        if (! $testDrive->status->isActive() || $testDrive->scheduled_at->isPast()) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'Test drive ini tidak bisa dibatalkan.']);

            return to_route('account.test-drives');
        }

        $testDrive->status = TestDriveStatus::Cancelled;
        $testDrive->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Test drive dibatalkan.']);

        return to_route('account.test-drives');
    }
}
