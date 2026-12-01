<?php

namespace App\Http\Middleware;

use App\Enums\InquiryStatus;
use App\Enums\PaymentStatus;
use App\Enums\PaymentType;
use App\Enums\Role;
use App\Enums\TestDriveStatus;
use App\Models\Inquiry;
use App\Models\Payment;
use App\Models\TestDrive;
use App\Services\Ai\AdvisorGuard;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('dealer.brand_name'),
            'auth' => [
                'user' => $request->user(),
                'wishlist' => fn () => $this->wishlistIds($request),
            ],
            'dashboard' => fn () => $this->dashboardCounts($request),
            // Public, non-secret values only: the Turnstile site key is meant for the browser.
            'aiAdvisor' => fn () => [
                'enabled' => app(AdvisorGuard::class)->enabled(),
                'turnstile_site_key' => $request->user() === null && filled(config('services.turnstile.secret_key'))
                    ? config('services.turnstile.site_key')
                    : null,
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }

    /**
     * Sidebar badges for staff; null for everyone else.
     *
     * @return array{pending_payments: int, new_inquiries: int, requested_test_drives: int}|null
     */
    private function dashboardCounts(Request $request): ?array
    {
        if (! $request->user()?->isStaff()) {
            return null;
        }

        return [
            'pending_payments' => Payment::query()->where('type', PaymentType::BookingFee)->where('status', PaymentStatus::Submitted)->count(),
            'new_inquiries' => Inquiry::query()->where('status', InquiryStatus::New)->count(),
            'requested_test_drives' => TestDrive::query()->where('status', TestDriveStatus::Requested)->count(),
        ];
    }

    /**
     * Saved car ids for customers; guests and staff have none.
     *
     * @return list<int>
     */
    private function wishlistIds(Request $request): array
    {
        $user = $request->user();

        if ($user === null || $user->role !== Role::Customer) {
            return [];
        }

        return array_values($user->wishlistCars()->pluck('cars.id')->map(fn ($id) => (int) $id)->all());
    }
}
