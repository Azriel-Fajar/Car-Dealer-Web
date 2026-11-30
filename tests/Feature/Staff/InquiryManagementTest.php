<?php

namespace Tests\Feature\Staff;

use App\Enums\InquiryStatus;
use App\Models\Inquiry;
use App\Models\User;
use App\Notifications\InquiryReplied;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class InquiryManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_staff_lists_filters_replies_and_deletes_inquiries(): void
    {
        Notification::fake();
        $sales = User::factory()->sales()->create();
        $inquiry = Inquiry::factory()->create(['email' => 'tamu@example.com']);
        Inquiry::factory()->create(['status' => InquiryStatus::Replied]);

        $this->actingAs($sales)->get(route('dashboard.inquiries.index', ['status' => 'new']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard/inquiries/index')
                ->has('items.data', 1)
                ->where('items.data.0.id', $inquiry->id));

        $this->actingAs($sales)->post(route('dashboard.inquiries.reply', $inquiry), ['message' => 'pendek'])
            ->assertSessionHasErrors('message');
        $this->assertSame(InquiryStatus::New, $inquiry->fresh()->status);

        $this->actingAs($sales)->post(route('dashboard.inquiries.reply', $inquiry), ['message' => 'Terima kasih, unit masih tersedia.'])
            ->assertSessionHasNoErrors();

        $this->assertSame(InquiryStatus::Replied, $inquiry->fresh()->status);
        $this->assertSame($sales->id, $inquiry->fresh()->handled_by);
        Notification::assertSentOnDemand(InquiryReplied::class, fn (InquiryReplied $n, array $channels, AnonymousNotifiable $notifiable) => $notifiable->routes['mail'] === 'tamu@example.com');

        $this->actingAs($sales)->delete(route('dashboard.inquiries.destroy', $inquiry))->assertRedirect();
        $this->assertModelMissing($inquiry);
    }

    public function test_reply_mail_renders(): void
    {
        $inquiry = Inquiry::factory()->create(['name' => 'Rina', 'message' => 'Apakah bisa tukar tambah?']);

        $mail = (new InquiryReplied($inquiry, "Bisa.\nSilakan datang ke showroom.", 'Sari'))->toMail(new AnonymousNotifiable);

        $this->assertSame('Halo Rina,', $mail->greeting);
        $this->assertContains('Bisa.', $mail->introLines);
        $this->assertContains('Silakan datang ke showroom.', $mail->introLines);
    }

    public function test_customers_cannot_manage_inquiries(): void
    {
        $inquiry = Inquiry::factory()->create();
        $customer = User::factory()->customer()->create();

        $this->actingAs($customer)->get(route('dashboard.inquiries.index'))->assertForbidden();
        $this->actingAs($customer)->delete(route('dashboard.inquiries.destroy', $inquiry))->assertForbidden();
        $this->assertModelExists($inquiry);
    }
}
