<?php

namespace App\Http\Controllers\Account;

use App\Enums\CarStatus;
use App\Exceptions\CarUnavailable;
use App\Http\Controllers\Controller;
use App\Http\Requests\Account\CheckoutRequest;
use App\Http\Resources\CarCardResource;
use App\Models\Car;
use App\Models\CarOption;
use App\Models\Configuration;
use App\Models\Order;
use App\Models\Showroom;
use App\Models\User;
use App\Notifications\OrderPlaced;
use App\Services\OrderPlacementService;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CheckoutController extends Controller
{
    private const SESSION_KEY = 'checkout.configuration_id';

    public function show(Request $request): Response|RedirectResponse
    {
        $id = $request->session()->get(self::SESSION_KEY);
        $configuration = is_numeric($id) ? Configuration::find((int) $id) : null;

        if ($configuration === null) {
            $request->session()->forget(self::SESSION_KEY);
            Inertia::flash('toast', ['type' => 'error', 'message' => 'Pilih dan konfigurasi mobil dulu.']);

            return to_route('cars.index');
        }

        /** @var User $user */
        $user = $request->user();
        $this->claim($user, $configuration);

        if ($configuration->order !== null) {
            return $this->toOrder($configuration->order);
        }

        /** @var Car|null $car */
        $car = $configuration->car()->withTrashed()->with(['brand', 'category', 'showroom', 'cover'])->first();

        if ($car === null || $car->trashed() || $car->status !== CarStatus::Published) {
            return $this->carUnavailable($car);
        }

        $configuration->load(['color', 'options' => fn ($query) => $query->orderBy('car_options.id')]);

        return Inertia::render('account/checkout', [
            'configuration' => [
                'id' => $configuration->id,
                'car' => (new CarCardResource($car))->resolve($request),
                'color' => $configuration->color === null ? null : [
                    'name' => $configuration->color->name,
                    'hex' => $configuration->color->hex,
                ],
                'options' => $configuration->options->map(fn (CarOption $option) => [
                    'group' => $option->group->label(),
                    'name' => $option->name,
                    'price' => (int) $option->getRelationValue('pivot')->price,
                ])->values()->all(),
                'total_price' => $configuration->total_price,
            ],
            'user' => ['name' => $user->name, 'email' => $user->email, 'phone' => $user->phone],
            'showrooms' => Showroom::query()->orderBy('name')->get(['id', 'name', 'city'])
                ->map(fn (Showroom $showroom) => ['id' => $showroom->id, 'name' => $showroom->name, 'city' => $showroom->city])
                ->all(),
            'credit' => [
                'rate' => (float) config('dealer.credit.flat_interest_rate'),
                'down_payment_percents' => config('dealer.credit.down_payment_percents'),
                'tenor_months' => config('dealer.credit.tenor_months'),
            ],
            'booking_fee' => (int) config('dealer.booking_fee'),
            'default_showroom_id' => $car->showroom_id,
        ]);
    }

    public function store(CheckoutRequest $request, OrderPlacementService $placement): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        $configuration = Configuration::find($request->integer('configuration_id'));
        abort_if($configuration === null, 404);
        $this->claim($user, $configuration);

        // Double submit / back-and-resubmit: one order per configuration.
        if ($configuration->order !== null) {
            return $this->toOrder($configuration->order);
        }

        try {
            $order = $placement->place($user, $configuration, $request->validated());
        } catch (CarUnavailable) {
            return $this->carUnavailable($configuration->car()->withTrashed()->first());
        } catch (UniqueConstraintViolationException $e) {
            // A concurrent submit won the race on orders.configuration_id.
            $existing = $configuration->order()->first();

            if ($existing === null) {
                throw $e;
            }

            return $this->toOrder($existing);
        }

        $request->session()->forget(self::SESSION_KEY);
        $user->notify(new OrderPlaced($order));
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Pesanan dibuat. Silakan lakukan pembayaran booking fee.']);

        return $this->toOrder($order);
    }

    /**
     * Foreign configurations are "not found"; an unowned (guest) one is claimed.
     */
    private function claim(User $user, Configuration $configuration): void
    {
        abort_unless($user->can('checkout', $configuration), 404);

        if ($configuration->user_id === null) {
            $configuration->user_id = $user->id;
            $configuration->save();
        }
    }

    private function toOrder(Order $order): RedirectResponse
    {
        return to_route('account.orders.show', $order);
    }

    private function carUnavailable(?Car $car): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'error', 'message' => CarUnavailable::MESSAGE]);

        // Still publicly visible (sold_out) → its page; draft/trashed would 404 there → catalog.
        return $car !== null && Car::visible()->whereKey($car->id)->exists()
            ? to_route('cars.show', $car)
            : to_route('cars.index');
    }
}
