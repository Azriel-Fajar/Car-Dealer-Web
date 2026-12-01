<?php

namespace Tests\Feature;

use App\Http\Middleware\SecurityHeaders;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SecurityHeadersTest extends TestCase
{
    use RefreshDatabase;

    private const EXPECTED = [
        'X-Frame-Options' => 'SAMEORIGIN',
        'X-Content-Type-Options' => 'nosniff',
        'Referrer-Policy' => 'strict-origin-when-cross-origin',
        'Permissions-Policy' => 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    ];

    public function test_security_headers_are_sent_on_pages_redirects_and_errors(): void
    {
        $responses = [
            $this->get(route('home')),
            $this->get(route('dashboard')),
            $this->get('/halaman-tidak-ada'),
            $this->actingAs(User::factory()->customer()->create())->get(route('dashboard')),
        ];

        foreach ($responses as $r) {
            foreach (self::EXPECTED as $h => $v) {
                $r->assertHeader($h, $v);
            }

            $r->assertHeader('Content-Security-Policy', SecurityHeaders::CONTENT_SECURITY_POLICY);
        }
    }

    public function test_csp_allows_turnstile_and_openstreetmap_and_blocks_objects(): void
    {
        $response = $this->get(route('home'));
        $csp = (string) $response->headers->get('Content-Security-Policy');

        $this->assertStringContainsString("default-src 'self'", $csp);
        $this->assertStringContainsString('https://challenges.cloudflare.com', $csp);
        $this->assertStringContainsString('https://*.tile.openstreetmap.org', $csp);
        $this->assertStringContainsString("object-src 'none'", $csp);
        $this->assertStringContainsString("frame-ancestors 'self'", $csp);
    }

    public function test_csp_is_omitted_in_local_environment_for_vite_hmr(): void
    {
        $this->app->detectEnvironment(fn () => 'local');

        $response = $this->get(route('home'));

        $response->assertHeaderMissing('Content-Security-Policy');
    }
}
