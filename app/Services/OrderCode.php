<?php

namespace App\Services;

use App\Models\Order;
use Carbon\CarbonInterface;

class OrderCode
{
    /**
     * Next `PM-{yymm}-{seq4}` code; call inside a DB transaction.
     */
    public static function next(?CarbonInterface $at = null): string
    {
        $prefix = 'PM-'.($at ?? now())->format('ym').'-';

        $last = Order::query()
            ->where('code', 'like', $prefix.'%')
            ->orderByDesc('code')
            ->lockForUpdate()
            ->value('code');

        $sequence = $last === null ? 1 : (int) substr((string) $last, -4) + 1;

        return $prefix.str_pad((string) $sequence, 4, '0', STR_PAD_LEFT);
    }
}
