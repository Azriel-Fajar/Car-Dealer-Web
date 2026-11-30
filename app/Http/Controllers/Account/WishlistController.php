<?php

namespace App\Http\Controllers\Account;

use App\Enums\CarStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\CarCardResource;
use App\Models\Car;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class WishlistController extends Controller
{
    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();

        $cars = $user->wishlistCars()
            ->visible()
            ->with(['brand', 'category', 'showroom', 'cover'])
            ->orderByDesc('wishlists.created_at')
            ->orderByDesc('wishlists.id')
            ->get()
            ->map(fn (Car $car) => (new CarCardResource($car))->resolve($request))
            ->values()
            ->all();

        return Inertia::render('account/wishlist', ['cars' => $cars]);
    }

    public function toggle(Request $request, Car $car): RedirectResponse
    {
        abort_unless(in_array($car->status, [CarStatus::Published, CarStatus::SoldOut], true), 404);

        /** @var User $user */
        $user = $request->user();
        $result = $user->wishlistCars()->toggle($car->id);
        $saved = $result['attached'] !== [];

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $saved ? 'Disimpan ke wishlist.' : 'Dihapus dari wishlist.',
        ]);

        return back();
    }
}
