<?php

namespace Tests\Feature\Public;

use App\Enums\InquiryService;
use App\Enums\InquiryStatus;
use App\Models\Car;
use App\Models\Inquiry;
use App\Models\Showroom;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class InquiryTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function payload(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Budi Santoso',
            'email' => 'budi@example.com',
            'phone' => '0812-3456-7890',
            'service' => 'buy',
            'message' => 'Saya tertarik dengan mobil ini.',
            'website' => '',
        ], $overrides);
    }

    public function test_valid_submit_stores_a_new_inquiry_and_flashes_success(): void
    {
        $this->post('/contact', $this->payload())
            ->assertRedirect()
            ->assertInertiaFlash('toast', [
                'type' => 'success',
                'message' => 'Pesan terkirim. Tim kami akan segera menghubungi Anda.',
            ]);

        $this->assertDatabaseCount('inquiries', 1);

        $inquiry = Inquiry::firstOrFail();
        $this->assertSame(InquiryStatus::New, $inquiry->status);
        $this->assertSame(InquiryService::Buy, $inquiry->service);
        $this->assertSame('Budi Santoso', $inquiry->name);
    }

    public function test_filled_honeypot_stores_nothing_but_looks_like_success(): void
    {
        $this->post('/contact', $this->payload(['website' => 'http://spam.test']))
            ->assertRedirect()
            ->assertInertiaFlash('toast', [
                'type' => 'success',
                'message' => 'Pesan terkirim. Tim kami akan segera menghubungi Anda.',
            ]);

        $this->assertDatabaseCount('inquiries', 0);
    }

    public function test_fourth_submit_within_a_minute_is_rejected_with_error_toast(): void
    {
        for ($i = 0; $i < 3; $i++) {
            $this->post('/contact', $this->payload())->assertRedirect();
        }

        $this->post('/contact', $this->payload())
            ->assertRedirect()
            ->assertInertiaFlash('toast', [
                'type' => 'error',
                'message' => 'Terlalu banyak pesan terkirim. Coba lagi nanti.',
            ]);

        $this->assertDatabaseCount('inquiries', 3);
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function assertInvalid(string $field, array $overrides): void
    {
        Cache::flush(); // each attempt would otherwise hit the throttle
        $this->post('/contact', $this->payload($overrides))->assertSessionHasErrors($field);
        $this->assertDatabaseCount('inquiries', 0);
    }

    public function test_validation_rules(): void
    {
        $this->assertInvalid('name', ['name' => '']);
        $this->assertInvalid('name', ['name' => str_repeat('a', 101)]);
        $this->assertInvalid('email', ['email' => '']);
        $this->assertInvalid('email', ['email' => 'bukan-email']);
        $this->assertInvalid('email', ['email' => str_repeat('a', 146).'@x.id']);
        $this->assertInvalid('phone', ['phone' => 'abc123']);
        $this->assertInvalid('service', ['service' => '']);
        $this->assertInvalid('service', ['service' => 'hack']);
        $this->assertInvalid('message', ['message' => '']);
        $this->assertInvalid('message', ['message' => 'pendek']);
        $this->assertInvalid('message', ['message' => str_repeat('a', 2001)]);
    }

    public function test_phone_is_optional(): void
    {
        $this->post('/contact', $this->payload(['phone' => null]))->assertSessionHasNoErrors();

        $this->assertDatabaseCount('inquiries', 1);
    }

    public function test_validation_messages_are_indonesian(): void
    {
        $this->post('/contact', $this->payload(['name' => '', 'message' => 'x']))
            ->assertSessionHasErrors([
                'name' => 'Nama wajib diisi.',
                'message' => 'Pesan minimal 10 karakter.',
            ]);
    }

    public function test_script_message_is_stored_verbatim(): void
    {
        $message = '<script>alert(1)</script>';

        $this->post('/contact', $this->payload(['message' => $message]))->assertSessionHasNoErrors();

        $this->assertSame($message, Inquiry::firstOrFail()->message);
    }

    public function test_status_and_handled_by_in_the_payload_are_ignored(): void
    {
        $user = User::factory()->create();

        $this->post('/contact', $this->payload(['status' => 'replied', 'handled_by' => $user->id]));

        $inquiry = Inquiry::firstOrFail();
        $this->assertSame(InquiryStatus::New, $inquiry->status);
        $this->assertNull($inquiry->handled_by);
    }

    public function test_contact_page_lists_showrooms_and_services(): void
    {
        Showroom::factory()->create(['name' => 'Pemecut Jakarta']);

        $this->get('/contact')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/contact')
                ->has('showrooms', 1, fn (Assert $s) => $s
                    ->where('name', 'Pemecut Jakarta')
                    ->hasAll(['id', 'city', 'address', 'phone', 'lat', 'lng']))
                ->has('services', 5)
                ->where('prefill', ['service' => null, 'car' => null]));
    }

    public function test_prefill_from_query(): void
    {
        $car = Car::factory()->published()->create(['slug' => 'civic-rs']);

        $this->get('/contact?service=test_drive&car=civic-rs')
            ->assertInertia(fn (Assert $page) => $page
                ->where('prefill.service', 'test_drive')
                ->where('prefill.car.slug', 'civic-rs')
                ->where('prefill.car.name', $car->brand->name.' '.$car->name));
    }

    public function test_prefill_drops_draft_cars_and_invalid_services(): void
    {
        Car::factory()->create(['slug' => 'secret', 'status' => 'draft']);

        $this->get('/contact?service=nope&car=secret')
            ->assertInertia(fn (Assert $page) => $page
                ->where('prefill', ['service' => null, 'car' => null]));
    }
}
