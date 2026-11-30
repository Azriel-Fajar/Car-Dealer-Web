<?php

namespace App\Http\Middleware;

use App\Enums\Role;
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
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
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
