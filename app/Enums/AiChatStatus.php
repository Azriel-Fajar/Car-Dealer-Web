<?php

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

enum AiChatStatus: string
{
    use HasOptions;

    case Ok = 'ok';
    case Flagged = 'flagged';
    case Blocked = 'blocked';
    case RateLimited = 'rate_limited';
    case Error = 'error';

    public function label(): string
    {
        return match ($this) {
            self::Ok => 'Berhasil',
            self::Flagged => 'Ditandai',
            self::Blocked => 'Diblokir',
            self::RateLimited => 'Kena Limit',
            self::Error => 'Error',
        };
    }

    public function tone(): string
    {
        return match ($this) {
            self::Ok => 'success',
            self::Flagged => 'danger',
            self::Blocked => 'warning',
            self::RateLimited => 'neutral',
            self::Error => 'info',
        };
    }
}
