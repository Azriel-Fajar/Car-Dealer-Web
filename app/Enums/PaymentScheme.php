<?php

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

enum PaymentScheme: string
{
    use HasOptions;

    case Cash = 'cash';
    case Credit = 'credit';

    public function label(): string
    {
        return match ($this) {
            self::Cash => 'Tunai',
            self::Credit => 'Kredit',
        };
    }
}
