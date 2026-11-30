<?php

namespace Database\Factories;

use App\Models\Car;
use App\Models\CarColor;
use App\Models\Configuration;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Configuration>
 */
class ConfigurationFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'car_id' => Car::factory()->published(),
            'car_color_id' => fn (array $attributes): int => CarColor::factory()->create(['car_id' => $attributes['car_id']])->id,
            'total_price' => fn (array $attributes): int => Car::query()->whereKey($attributes['car_id'])->firstOrFail()->base_price,
        ];
    }

    public function guest(): static
    {
        return $this->state(['user_id' => null]);
    }
}
