<?php

namespace App\Http\Middleware;

use Illuminate\Http\Middleware\TrustProxies as BaseTrustProxies;

class TrustProxies extends BaseTrustProxies
{
    /**
     * @return array<int, string>|string|null
     */
    protected function proxies(): array|string|null
    {
        $configured = config('dealer.trusted_proxies');

        if (! is_string($configured) || trim($configured) === '') {
            return null;
        }

        $trimmed = trim($configured);

        return $trimmed === '*'
            ? '*'
            : array_values(array_filter(array_map('trim', explode(',', $trimmed))));
    }
}
