<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Http\Resources\CarDetailResource;
use App\Models\Car;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CompareController extends Controller
{
    private const MAX_CARS = 3;

    /** Upper bound on slugs looked up, so a long query string cannot widen the query. */
    private const MAX_SLUGS = 12;

    public function __invoke(Request $request): Response
    {
        $param = $request->query('cars');
        $slugs = is_string($param)
            ? array_slice(array_values(array_unique(array_filter(explode(',', $param), fn (string $slug) => $slug !== ''))), 0, self::MAX_SLUGS)
            : [];

        $found = $slugs === []
            ? collect()
            : Car::visible()
                ->with(['brand', 'category', 'showroom', 'cover', 'images', 'colors'])
                ->whereIn('slug', $slugs)
                ->get()
                ->keyBy('slug');

        // Keep the order given; unknown slugs are dropped before the cap of 3.
        $cars = collect($slugs)
            ->map(fn (string $slug) => $found->get($slug))
            ->filter()
            ->take(self::MAX_CARS)
            ->map(fn (Car $car) => (new CarDetailResource($car))->resolve($request))
            ->values()
            ->all();

        return Inertia::render('public/compare', ['cars' => $cars]);
    }
}
