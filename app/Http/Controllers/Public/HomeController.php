<?php

namespace App\Http\Controllers\Public;

use App\Enums\CarBadge;
use App\Enums\CarStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\CarCardResource;
use App\Models\Brand;
use App\Models\Car;
use App\Models\Showroom;
use App\Support\PriceMeter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    private const FEATURED = 6;

    private const DEALS = 4;

    public function __invoke(Request $request): Response
    {
        $medians = PriceMeter::medians();
        CarCardResource::useMedians($request, $medians);

        $featured = $this->featured();

        $brands = Brand::query()
            ->whereHas('cars', fn (Builder $query) => $query->where('status', CarStatus::Published))
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'logo_path']);

        return Inertia::render('public/home', [
            'featured' => $this->toCards($featured, $request),
            'deals' => $this->toCards($this->deals($featured->modelKeys(), $medians), $request),
            'brands' => $brands
                ->map(fn (Brand $brand) => ['name' => $brand->name, 'slug' => $brand->slug, 'logo_url' => $brand->logo_url])
                ->all(),
            'stats' => [
                'cars' => Car::published()->count(),
                'brands' => $brands->count(),
                'showrooms' => Showroom::query()->count(),
            ],
        ]);
    }

    /**
     * @param  Collection<int, Car>  $cars
     * @return array<int, array<mixed>>
     */
    private function toCards(Collection $cars, Request $request): array
    {
        return $cars
            ->map(fn (Car $car) => (new CarCardResource($car))->resolve($request))
            ->values()
            ->all();
    }

    /**
     * @return Builder<Car>
     */
    private function cards(): Builder
    {
        return Car::published()->with(['brand', 'category', 'showroom', 'cover']);
    }

    /**
     * Newest featured cars; the newest published ones when nothing is featured.
     *
     * @return Collection<int, Car>
     */
    private function featured(): Collection
    {
        $featured = $this->cards()->where('is_featured', true)->latest()->latest('id')->take(self::FEATURED)->get();

        return $featured->isNotEmpty()
            ? $featured
            : $this->cards()->latest()->latest('id')->take(self::FEATURED)->get();
    }

    /**
     * Hot badge first, then "great" price-meter rating, then the lowest price.
     *
     * @param  array<int, int>  $exclude
     * @param  array<int, int>  $medians
     * @return Collection<int, Car>
     */
    private function deals(array $exclude, array $medians): Collection
    {
        $great = [];
        $bindings = [];

        foreach ($medians as $categoryId => $median) {
            $great[] = '(category_id = ? and base_price <= ?)';
            array_push($bindings, $categoryId, (int) floor($median * 0.9));
        }

        $query = $this->cards()
            ->whereKeyNot($exclude)
            ->orderByRaw('case when badge = ? then 0 else 1 end', [CarBadge::Hot->value]);

        if ($great !== []) {
            $query->orderByRaw('case when '.implode(' or ', $great).' then 0 else 1 end', $bindings);
        }

        return $query->orderBy('base_price')->orderBy('id')->take(self::DEALS)->get();
    }
}
