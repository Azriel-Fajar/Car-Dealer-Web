<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Http\Resources\CarCardResource;
use App\Http\Resources\CarDetailResource;
use App\Models\Car;
use App\Models\Showroom;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CarDetailController extends Controller
{
    private const SIMILAR_LIMIT = 4;

    public function show(Request $request, Car $car): Response
    {
        // Route binding already skips trashed cars; drafts must 404 too.
        abort_unless(Car::visible()->whereKey($car->id)->exists(), 404);

        $car->load(['brand', 'category', 'showroom', 'cover', 'images', 'colors']);

        return Inertia::render('public/cars/show', [
            'car' => (new CarDetailResource($car))->resolve($request),
            'similar' => $this->similar($car)
                ->map(fn (Car $similar) => (new CarCardResource($similar))->resolve($request))
                ->all(),
            'test_drive' => [
                'showrooms' => Showroom::query()->orderBy('city')->orderBy('name')->get(['id', 'name', 'city']),
                'default_showroom_id' => $car->showroom_id,
                'slots' => config('dealer.test_drive.slots'),
                'max_days_ahead' => (int) config('dealer.test_drive.max_days_ahead'),
            ],
            'credit' => [
                'rate' => (float) config('dealer.credit.flat_interest_rate'),
                'down_payment_percents' => config('dealer.credit.down_payment_percents'),
                'tenor_months' => config('dealer.credit.tenor_months'),
            ],
        ]);
    }

    /**
     * Published cars of the same category, closest in price first.
     *
     * @return Collection<int, Car>
     */
    private function similar(Car $car): Collection
    {
        // base_price is unsigned: a CASE keeps the distance non-negative on MariaDB.
        return Car::published()
            ->with(['brand', 'category', 'showroom', 'cover'])
            ->where('category_id', $car->category_id)
            ->whereKeyNot($car->id)
            ->orderByRaw(
                'CASE WHEN base_price >= ? THEN base_price - ? ELSE ? - base_price END',
                array_fill(0, 3, $car->base_price),
            )
            ->orderBy('id')
            ->limit(self::SIMILAR_LIMIT)
            ->get();
    }
}
