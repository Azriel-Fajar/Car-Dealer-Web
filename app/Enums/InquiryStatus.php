<?php

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

enum InquiryStatus: string
{
    use HasOptions;

    case New = 'new';
    case Replied = 'replied';

    public function label(): string
    {
        return match ($this) {
            self::New => 'Baru',
            self::Replied => 'Dibalas',
        };
    }
}
