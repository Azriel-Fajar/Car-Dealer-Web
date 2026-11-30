<?php

namespace App\Services;

use App\Enums\CarStatus;
use App\Enums\DeliveryMethod;
use App\Enums\OrderStatus;
use App\Enums\PaymentScheme;
use App\Exceptions\CarUnavailable;
use App\Models\Car;
use App\Models\Configuration;
use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class OrderPlacementService
{
    public function __construct(private OrderStatusService $statuses) {}

    /**
     * @param  array<string, mixed>  $data  validated CheckoutRequest input
     *
     * @throws CarUnavailable when the configured car is no longer published
     */
    public function place(User $user, Configuration $configuration, array $data): Order
    {
        return DB::transaction(function () use ($user, $configuration, $data): Order {
            /** @var Car|null $car */
            $car = $configuration->car()->withTrashed()->with('brand')->first();

            if ($car === null || $car->trashed() || $car->status !== CarStatus::Published) {
                throw new CarUnavailable;
            }

            $scheme = PaymentScheme::from($data['payment_scheme']);
            $delivery = DeliveryMethod::from($data['delivery_method']);

            $order = new Order([
                'payment_scheme' => $scheme,
                'delivery_method' => $delivery,
                'showroom_id' => $delivery === DeliveryMethod::Pickup ? (int) $data['showroom_id'] : $car->showroom_id,
                'delivery_address' => $delivery === DeliveryMethod::Delivery ? $data['delivery_address'] : null,
                'notes' => $data['notes'] ?? null,
            ]);

            $order->code = OrderCode::next();
            $order->user_id = $user->id;
            $order->configuration_id = $configuration->id;
            $order->car_name = "{$car->brand->name} {$car->name} {$car->year}";
            $order->color_name = $configuration->color?->name;
            $order->subtotal = $configuration->total_price;
            $order->booking_fee = (int) config('dealer.booking_fee');

            if ($scheme === PaymentScheme::Credit) {
                $tenor = (int) $data['tenor_months'];
                $credit = CreditSimulator::simulate($configuration->total_price, (int) $data['dp_percent'], $tenor);
                $order->dp_amount = $credit['down_payment'];
                $order->tenor_months = $tenor;
                $order->monthly_installment = $credit['monthly_installment'];
            }

            $order->status = OrderStatus::PendingPayment;
            $order->payment_due_at = now()->addHours((int) config('dealer.payment_due_hours'));
            $order->save();

            $this->statuses->record($order, $user, 'Pesanan dibuat');

            $user->phone = $data['phone'];
            $user->save();

            return $order;
        });
    }
}
