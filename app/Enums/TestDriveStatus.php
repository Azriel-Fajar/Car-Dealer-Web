<?php

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

enum TestDriveStatus: string
{
    use HasOptions;

    case Requested = 'requested';
    case Confirmed = 'confirmed';
    case Completed = 'completed';
    case Cancelled = 'cancelled';

    public function label(): string
    {
        return match ($this) {
            self::Requested => 'Menunggu Konfirmasi',
            self::Confirmed => 'Dikonfirmasi',
            self::Completed => 'Selesai',
            self::Cancelled => 'Dibatalkan',
        };
    }

    /**
     * @return 'warning'|'info'|'success'|'neutral'|'danger'
     */
    public function tone(): string
    {
        return match ($this) {
            self::Requested => 'warning',
            self::Confirmed => 'info',
            self::Completed => 'success',
            self::Cancelled => 'danger',
        };
    }

    public function isActive(): bool
    {
        return $this === self::Requested || $this === self::Confirmed;
    }

    /**
     * @return list<string>
     */
    public static function activeValues(): array
    {
        return [self::Requested->value, self::Confirmed->value];
    }
}
