<?php

namespace App\Http\Controllers\Public;

use App\Enums\CarStatus;
use App\Enums\FuelType;
use App\Enums\Transmission;
use App\Http\Controllers\Controller;
use App\Http\Resources\CarCardResource;
use App\Models\Brand;
use App\Models\Car;
use App\Models\Category;
use App\Support\CatalogFilters;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CarCatalogController extends Controller
{
    private const PER_PAGE = 12;

    public function index(Request $request): Response
    {
        $filters = CatalogFilters::fromRequest($request);

        $cars = $filters->apply(Car::published()->with(['brand', 'category', 'showroom', 'cover']))
            ->paginate(self::PER_PAGE)
            ->withQueryString()
            ->through(fn (Car $car) => (new CarCardResource($car))->resolve($request));

        return Inertia::render('public/cars/index', [
            'cars' => $cars,
            'filters' => $filters->toArray(),
            'facets' => fn () => $this->facets(),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function facets(): array
    {
        $published = fn (Builder $query) => $query->where('status', CarStatus::Published);

        $withCount = fn (string $model) => $model::query()
            ->whereHas('cars', $published)
            ->withCount(['cars as count' => $published])
            ->orderBy('name')
            ->get(['name', 'slug'])
            ->map(fn ($row) => ['name' => $row->name, 'slug' => $row->slug, 'count' => (int) $row->count])
            ->all();

        return [
            'brands' => $withCount(Brand::class),
            'categories' => $withCount(Category::class),
            'fuel_types' => FuelType::options(),
            'transmissions' => Transmission::options(),
            'price_bounds' => [
                'min' => (int) Car::published()->min('base_price'),
                'max' => (int) Car::published()->max('base_price'),
            ],
        ];
    }
}
