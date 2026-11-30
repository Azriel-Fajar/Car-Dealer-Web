<?php

namespace Database\Factories;

use App\Enums\DeliveryMethod;
use App\Enums\OrderStatus;
use App\Enums\PaymentScheme;
use App\Models\Configuration;
use App\Models\Order;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Carbon;

/**
 * @extends Factory<Order>
 */
class OrderFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'created_at' => now(),
            'code' => fn (array $attributes): string => $this->nextCode($attributes['created_at']),
            'user_id' => User::factory(),
            'configuration_id' => fn (array $attributes): int => Configuration::factory()->create(['user_id' => $attributes['user_id']])->id,
            'car_name' => fn (array $attributes): string => $this->carName($attributes['configuration_id']),
            'color_name' => fn (array $attributes): ?string => Configuration::query()->whereKey($attributes['configuration_id'])->firstOrFail()->color?->name,
            'subtotal' => fn (array $attributes): int => Configuration::query()->whereKey($attributes['configuration_id'])->firstOrFail()->total_price,
            'booking_fee' => 5_000_000,
            'payment_scheme' => PaymentScheme::Cash,
            'dp_amount' => null,
            'tenor_months' => null,
            'monthly_installment' => null,
            'delivery_method' => DeliveryMethod::Pickup,
            'showroom_id' => fn (array $attributes): ?int => Configuration::query()->whereKey($attributes['configuration_id'])->firstOrFail()->car->showroom_id,
            'delivery_address' => null,
            'status' => OrderStatus::PendingPayment,
            'payment_due_at' => fn (array $attributes): Carbon => Carbon::parse($attributes['created_at'])->addHours(24),
            'sales_id' => null,
            'notes' => null,
        ];
    }

    public function waitingVerification(): static
    {
        return $this->state(['status' => OrderStatus::WaitingVerification]);
    }

    public function credit(): static
    {
        return $this->state([
            'payment_scheme' => PaymentScheme::Credit,
            'dp_amount' => fn (array $attributes): int => intdiv($attributes['subtotal'] * 30, 100),
            'tenor_months' => 36,
            'monthly_installment' => fn (array $attributes): int => intdiv($attributes['subtotal'] - intdiv($attributes['subtotal'] * 30, 100), 36),
        ]);
    }

    /**
     * Next `PM-{yymm}-{seq4}` code for the month of the order's creation.
     */
    private function nextCode(mixed $createdAt): string
    {
        $prefix = 'PM-'.Carbon::parse($createdAt)->format('ym').'-';
        $last = Order::query()->where('code', 'like', $prefix.'%')->max('code');
        $sequence = $last === null ? 1 : (int) substr((string) $last, -4) + 1;

        return $prefix.str_pad((string) $sequence, 4, '0', STR_PAD_LEFT);
    }

    private function carName(int $configurationId): string
    {
        $car = Configuration::query()->whereKey($configurationId)->firstOrFail()->car;

        return trim($car->brand->name.' '.$car->name.' '.$car->year);
    }
}
