<?php

namespace App\Support;

use App\Enums\FuelType;
use App\Enums\Transmission;
use App\Models\Brand;
use App\Models\Car;
use App\Models\Category;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

/**
 * Public catalog query params, normalised: anything invalid is dropped and falls
 * back to the default instead of failing validation.
 */
final class CatalogFilters
{
    public const SORTS = ['latest', 'price_asc', 'price_desc', 'year_desc'];

    public const VIEWS = ['grid', 'list'];

    private const MAX_Q = 100;

    private const MAX_PRICE_DIGITS = 15;

    /**
     * @param  list<string>  $brand
     * @param  list<string>  $category
     */
    private function __construct(
        public readonly ?string $q,
        public readonly array $brand,
        public readonly array $category,
        public readonly ?FuelType $fuel,
        public readonly ?Transmission $transmission,
        public readonly ?int $priceMin,
        public readonly ?int $priceMax,
        public readonly string $sort,
        public readonly string $view,
    ) {}

    public static function fromRequest(Request $request): self
    {
        $q = trim(self::string($request, 'q'));
        [$min, $max] = [self::price($request, 'price_min'), self::price($request, 'price_max')];

        if ($min !== null && $max !== null && $min > $max) {
            [$min, $max] = [$max, $min];
        }

        $sort = self::string($request, 'sort');
        $view = self::string($request, 'view');

        return new self(
            q: $q === '' ? null : mb_substr($q, 0, self::MAX_Q),
            brand: self::slugs($request, 'brand', Brand::class),
            category: self::slugs($request, 'category', Category::class),
            fuel: FuelType::tryFrom(self::string($request, 'fuel')),
            transmission: Transmission::tryFrom(self::string($request, 'transmission')),
            priceMin: $min,
            priceMax: $max,
            sort: in_array($sort, self::SORTS, true) ? $sort : self::SORTS[0],
            view: in_array($view, self::VIEWS, true) ? $view : self::VIEWS[0],
        );
    }

    /**
     * @param  Builder<Car>  $query
     * @return Builder<Car>
     */
    public function apply(Builder $query): Builder
    {
        $query
            ->when($this->q !== null, fn (Builder $query) => $query->where(
                fn (Builder $query) => $query->where('name', 'like', "%{$this->q}%")
                    ->orWhereHas('brand', fn (Builder $query) => $query->where('name', 'like', "%{$this->q}%"))
            ))
            ->when($this->brand, fn (Builder $query, array $slugs) => $query->whereHas('brand', fn (Builder $query) => $query->whereIn('slug', $slugs)))
            ->when($this->category, fn (Builder $query, array $slugs) => $query->whereHas('category', fn (Builder $query) => $query->whereIn('slug', $slugs)))
            ->when($this->fuel, fn (Builder $query, FuelType $fuel) => $query->where('fuel_type', $fuel))
            ->when($this->transmission, fn (Builder $query, Transmission $transmission) => $query->where('transmission', $transmission))
            ->when($this->priceMin !== null, fn (Builder $query) => $query->where('base_price', '>=', $this->priceMin))
            ->when($this->priceMax !== null, fn (Builder $query) => $query->where('base_price', '<=', $this->priceMax));

        match ($this->sort) {
            'price_asc' => $query->orderBy('base_price'),
            'price_desc' => $query->orderByDesc('base_price'),
            'year_desc' => $query->orderByDesc('year')->orderByDesc('created_at'),
            default => $query->orderByDesc('created_at'),
        };

        return $query->orderByDesc('id');
    }

    /**
     * @return array{q: string|null, brand: list<string>, category: list<string>, fuel: string|null, transmission: string|null, price_min: int|null, price_max: int|null, sort: string, view: string}
     */
    public function toArray(): array
    {
        return [
            'q' => $this->q,
            'brand' => $this->brand,
            'category' => $this->category,
            'fuel' => $this->fuel?->value,
            'transmission' => $this->transmission?->value,
            'price_min' => $this->priceMin,
            'price_max' => $this->priceMax,
            'sort' => $this->sort,
            'view' => $this->view,
        ];
    }

    private static function string(Request $request, string $key): string
    {
        $value = $request->query($key);

        return is_string($value) ? $value : '';
    }

    private static function price(Request $request, string $key): ?int
    {
        $value = self::string($request, $key);

        return ctype_digit($value) && strlen($value) <= self::MAX_PRICE_DIGITS ? (int) $value : null;
    }

    /**
     * Comma-separated slugs, keeping only ones that exist.
     *
     * @param  class-string<Brand|Category>  $model
     * @return list<string>
     */
    private static function slugs(Request $request, string $key, string $model): array
    {
        $slugs = array_values(array_unique(array_filter(
            array_map('trim', explode(',', self::string($request, $key))),
            fn (string $slug) => preg_match('/^[a-z0-9-]{1,120}$/', $slug) === 1,
        )));

        if ($slugs === []) {
            return [];
        }

        /** @var Builder<Model> $query */
        $query = $model::query();
        $known = $query->whereIn('slug', $slugs)->pluck('slug')->all();

        return array_values(array_filter($slugs, fn (string $slug) => in_array($slug, $known, true)));
    }
}
