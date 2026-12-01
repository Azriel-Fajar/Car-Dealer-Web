<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeaders
{
    /** @var array<string, string> */
    public const HEADERS = [
        'X-Frame-Options' => 'SAMEORIGIN',
        'X-Content-Type-Options' => 'nosniff',
        'Referrer-Policy' => 'strict-origin-when-cross-origin',
        'Permissions-Policy' => 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    ];

    /**
     * Production/testing Content-Security-Policy.
     *
     * Allows same-origin assets, inline theme/preloader script and styles
     * required by Inertia/Leaflet, OpenStreetMap tiles, and Cloudflare
     * Turnstile. Omitted in `local` so Vite HMR (`localhost:5173`) works.
     */
    public const CONTENT_SECURITY_POLICY = "default-src 'self'; "
        ."script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com; "
        ."style-src 'self' 'unsafe-inline'; "
        ."img-src 'self' data: blob: https://*.tile.openstreetmap.org; "
        ."font-src 'self' data:; "
        ."connect-src 'self' https://challenges.cloudflare.com; "
        .'frame-src https://challenges.cloudflare.com; '
        ."frame-ancestors 'self'; "
        ."base-uri 'self'; "
        ."form-action 'self'; "
        ."object-src 'none'";

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        foreach (self::HEADERS as $name => $value) {
            $response->headers->set($name, $value);
        }

        if (! app()->isLocal()) {
            $response->headers->set('Content-Security-Policy', self::CONTENT_SECURITY_POLICY);
        }

        return $response;
    }
}
