<?php

namespace Tests\Feature\Staff;

use App\Enums\InquiryStatus;
use App\Models\Inquiry;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class InquiryManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_staff_lists_filters_replies_and_deletes_inquiries(): void
    {
        $sales = User::factory()->sales()->create();
        $inquiry = Inquiry::factory()->create(['email' => 'tamu@example.com']);
        Inquiry::factory()->create(['status' => InquiryStatus::Replied]);

        $this->actingAs($sales)->get(route('dashboard.inquiries.index', ['status' => 'new']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard/inquiries/index')
                ->has('items.data', 1)
                ->where('items.data.0.id', $inquiry->id));

        $this->actingAs($sales)->post(route('dashboard.inquiries.reply', $inquiry))
            ->assertSessionHasNoErrors();

        $this->assertSame(InquiryStatus::Replied, $inquiry->fresh()->status);
        $this->assertSame($sales->id, $inquiry->fresh()->handled_by);

        $this->actingAs($sales)->delete(route('dashboard.inquiries.destroy', $inquiry))->assertRedirect();
        $this->assertModelMissing($inquiry);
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
