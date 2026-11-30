<?php

namespace Tests\Feature\Public;

use App\Models\Car;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_every_public_page_is_open_to_every_role(): void
    {
        $car = Car::factory()->published()->create();
        $urls = ['/', '/cars', '/cars/'.$car->slug, '/compare', '/compare?cars='.$car->slug, '/contact'];

        $visitors = [
            'guest' => null,
            'customer' => User::factory()->customer()->create(),
            'sales' => User::factory()->sales()->create(),
            'admin' => User::factory()->admin()->create(),
        ];

        foreach ($visitors as $role => $user) {
            if ($user !== null) {
                $this->actingAs($user);
            }

            foreach ($urls as $url) {
                $response = $this->get($url);
                $this->assertSame(200, $response->status(), "{$role} could not open {$url}");
            }
        }
    }
}
