<?php

namespace Database\Factories;

use App\Enums\TestDriveStatus;
use App\Models\Car;
use App\Models\TestDrive;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<TestDrive>
 */
class TestDriveFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'car_id' => Car::factory(),
            'showroom_id' => fn (array $attributes): ?int => Car::query()->withTrashed()->whereKey($attributes['car_id'])->value('showroom_id'),
            'scheduled_at' => now()->addDays(2)->setTime(11, 0),
            'status' => TestDriveStatus::Requested,
            'sales_id' => null,
            'notes' => null,
        ];
    }

    public function confirmed(): static
    {
        return $this->state(['status' => TestDriveStatus::Confirmed]);
    }
}
