<?php

namespace App\Services;

use App\Enums\CarStatus;
use App\Models\Car;
use App\Models\Order;

/**
 * A booking takes one unit once its booking fee is approved; cancelling it afterwards gives the unit back.
 */
class CarStockService
{
    public function reserve(Order $order): void
    {
        $car = $this->carFor($order);

        if ($car === null) {
            return;
        }

        $car->stock = max(0, $car->stock - 1);

        if ($car->stock === 0 && $car->status === CarStatus::Published) {
            $car->status = CarStatus::SoldOut;
        }

        $car->save();
    }

    public function release(Order $order): void
    {
        $car = $this->carFor($order);

        if ($car === null) {
            return;
        }

        $car->stock++;

        if ($car->status === CarStatus::SoldOut) {
            $car->status = CarStatus::Published;
        }

        $car->save();
    }

    private function carFor(Order $order): ?Car
    {
        $carId = $order->configuration()->value('car_id');

        return $carId === null ? null : Car::query()->withTrashed()->lockForUpdate()->find((int) $carId);
    }
}
