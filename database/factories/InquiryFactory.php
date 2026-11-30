<?php

namespace Database\Factories;

use App\Enums\InquiryService;
use App\Models\Inquiry;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Inquiry>
 */
class InquiryFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->safeEmail(),
            'phone' => '08'.fake()->numerify('##########'),
            'service' => fake()->randomElement(InquiryService::cases()),
            'message' => fake()->sentence(12),
        ];
    }
}
