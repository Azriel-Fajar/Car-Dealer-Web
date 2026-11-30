<?php

namespace App\Http\Controllers\Public;

use App\Enums\CarStatus;
use App\Enums\OptionGroup;
use App\Http\Controllers\Controller;
use App\Http\Requests\Public\ConfigurationRequest;
use App\Http\Resources\CarDetailResource;
use App\Models\Car;
use App\Models\CarOption;
use App\Models\Configuration;
use App\Services\PricingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ConfiguratorController extends Controller
{
    public function show(Request $request, Car $car): Response
    {
        // Route binding already skips trashed cars; only published ones can be configured.
        abort_unless($car->status === CarStatus::Published, 404);

        $car->load([
            'brand', 'category', 'showroom', 'cover', 'images',
            'colors' => fn ($query) => $query->orderBy('id'),
        ]);

        $options = $car->options()->orderBy('id')->get();

        return Inertia::render('public/cars/configure', [
            'car' => (new CarDetailResource($car))->resolve($request),
            'options' => collect(OptionGroup::cases())->mapWithKeys(fn (OptionGroup $group) => [
                $group->value => $options
                    ->filter(fn (CarOption $option) => $option->group === $group)
                    ->map(fn (CarOption $option) => [
                        'id' => $option->id,
                        'name' => $option->name,
                        'description' => $option->description,
                        'price' => $option->price,
                        'image_url' => $option->image_url,
                    ])
                    ->values()
                    ->all(),
            ])->all(),
            'booking_fee' => (int) config('dealer.booking_fee'),
        ]);
    }

    public function store(ConfigurationRequest $request, Car $car, PricingService $pricing): RedirectResponse
    {
        $colorId = $request->validated('color_id');
        $color = $colorId === null ? null : $car->colors()->whereKey($colorId)->firstOrFail();
        $options = $car->options()->whereIn('id', $request->optionIds())->get();
        $quote = $pricing->quote($car, $color, $options);

        $configuration = DB::transaction(function () use ($request, $car, $color, $options, $quote) {
            $configuration = new Configuration([
                'car_id' => $car->id,
                'car_color_id' => $color?->id,
            ]);
            $configuration->user_id = $request->user()?->id;
            $configuration->total_price = $quote['total'];
            $configuration->save();

            $configuration->options()->attach(
                $options->mapWithKeys(fn (CarOption $option) => [$option->id => ['price' => $option->price]])->all(),
            );

            return $configuration;
        });

        $request->session()->put('checkout.configuration_id', $configuration->id);

        return to_route('checkout.show');
    }
}
