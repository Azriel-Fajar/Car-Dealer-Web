<?php

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

enum DeliveryMethod: string
{
    use HasOptions;

    case Pickup = 'pickup';
    case Delivery = 'delivery';

    public function label(): string
    {
        return match ($this) {
            self::Pickup => 'Ambil di Showroom',
            self::Delivery => 'Diantar',
        };
    }
}
