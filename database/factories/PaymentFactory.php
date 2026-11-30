<?php

namespace Database\Factories;

use App\Enums\PaymentStatus;
use App\Enums\PaymentType;
use App\Models\Order;
use App\Models\Payment;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Payment>
 */
class PaymentFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'order_id' => Order::factory(),
            'type' => PaymentType::BookingFee,
            'amount' => 5_000_000,
            'bank_destination' => 'BCA',
            'sender_name' => fake()->name(),
            'sender_bank' => 'Mandiri',
            'transfer_date' => now()->toDateString(),
            'proof_path' => 'payments/test.jpg',
            'status' => PaymentStatus::Submitted,
        ];
    }

    public function rejected(string $note = 'Bukti tidak terbaca.'): static
    {
        return $this->state(['status' => PaymentStatus::Rejected, 'rejection_note' => $note]);
    }
}
