<?php

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

enum PaymentType: string
{
    use HasOptions;

    case BookingFee = 'booking_fee';
    case Remaining = 'remaining';

    public function label(): string
    {
        return match ($this) {
            self::BookingFee => 'Booking Fee',
            self::Remaining => 'Pelunasan',
        };
    }
}
