<?php

namespace Tests\Feature\Account;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\PaymentType;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class PaymentProofTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;

    private Order $order;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('local');
        RateLimiter::clear('payment-proofs');
        $this->customer = User::factory()->customer()->create();
        $this->order = Order::factory()->create(['user_id' => $this->customer->id]);
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function payload(array $overrides = []): array
    {
        return array_merge([
            'bank_destination' => 'BCA',
            'sender_name' => 'Budi Santoso',
            'sender_bank' => 'Mandiri',
            'transfer_date' => now()->toDateString(),
            'proof' => UploadedFile::fake()->create('bukti.jpg', 300, 'image/jpeg'),
        ], $overrides);
    }

    private function upload(array $overrides = [], ?Order $order = null)
    {
        return $this->actingAs($this->customer)
            ->post(route('account.orders.payments.store', $order ?? $this->order), $this->payload($overrides));
    }

    private function assertNothingStored(OrderStatus $status = OrderStatus::PendingPayment): void
    {
        $this->assertSame(0, Payment::count());
        $this->assertSame([], Storage::disk('local')->allFiles());
        $this->assertSame($status, $this->order->fresh()?->status);
    }

    public function test_valid_jpg_upload_creates_submitted_payment_and_moves_order(): void
    {
        $this->upload()->assertRedirect(route('account.orders.show', $this->order));

        $payment = Payment::query()->firstOrFail();
        $this->assertSame(PaymentStatus::Submitted, $payment->status);
        $this->assertSame(PaymentType::BookingFee, $payment->type);
        $this->assertSame(5_000_000, $payment->amount);
        $this->assertSame('BCA', $payment->bank_destination);
        $this->assertStringStartsWith('payments/'.$this->order->id.'/', $payment->proof_path);
        Storage::disk('local')->assertExists($payment->proof_path);

        $order = $this->order->fresh();
        $this->assertSame(OrderStatus::WaitingVerification, $order?->status);
        $history = $order?->histories()->get()->last();
        $this->assertSame(OrderStatus::WaitingVerification, $history?->status);
        $this->assertSame('Bukti transfer dikirim', $history->note);
        $this->assertSame($this->customer->id, $history->changed_by);
    }

    public function test_pdf_upload_is_accepted(): void
    {
        $this->upload(['proof' => UploadedFile::fake()->create('bukti.pdf', 400, 'application/pdf')])
            ->assertSessionHasNoErrors();

        $this->assertSame(1, Payment::count());
    }

    public function test_client_cannot_set_amount_or_status(): void
    {
        $this->upload(['amount' => 1, 'status' => 'approved', 'type' => 'remaining']);

        $payment = Payment::query()->firstOrFail();
        $this->assertSame(5_000_000, $payment->amount);
        $this->assertSame(PaymentStatus::Submitted, $payment->status);
        $this->assertSame(PaymentType::BookingFee, $payment->type);
    }

    /**
     * A real (non-faked) upload so MIME sniffing looks at the content, not the extension.
     */
    private static function realFile(string $name, string $content): UploadedFile
    {
        $path = tempnam(sys_get_temp_dir(), 'proof');
        file_put_contents($path, $content);

        return new UploadedFile($path, $name, 'image/jpeg', null, true);
    }

    /**
     * @return array<string, array{0: string, 1: array<string, mixed>}>
     */
    public static function badUploads(): array
    {
        return [
            'php renamed jpg' => ['proof', ['proof' => self::realFile('shell.jpg', '<?php echo 1;')]],
            'too large' => ['proof', ['proof' => UploadedFile::fake()->create('big.jpg', 3000, 'image/jpeg')]],
            'gif' => ['proof', ['proof' => UploadedFile::fake()->create('anim.gif', 10, 'image/gif')]],
            'future date' => ['transfer_date', ['transfer_date' => '2999-01-01']],
            'before order date' => ['transfer_date', ['transfer_date' => '2000-01-01']],
            'unknown bank' => ['bank_destination', ['bank_destination' => 'Bank Fiktif']],
            'missing sender' => ['sender_name', ['sender_name' => '']],
            'missing proof' => ['proof', ['proof' => null]],
        ];
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    #[DataProvider('badUploads')]
    public function test_bad_uploads_are_rejected(string $field, array $overrides): void
    {
        $this->upload($overrides)->assertSessionHasErrors($field);

        $this->assertNothingStored();
    }

    public function test_upload_while_waiting_verification_is_refused(): void
    {
        $order = Order::factory()->waitingVerification()->create(['user_id' => $this->customer->id]);

        $this->upload([], $order)->assertInertiaFlash('toast.type', 'error');

        $this->assertSame(0, Payment::count());
        $this->assertSame([], Storage::disk('local')->allFiles());
        $this->assertSame(OrderStatus::WaitingVerification, $order->fresh()?->status);
    }

    public function test_upload_to_another_customers_order_is_forbidden(): void
    {
        $other = Order::factory()->create();

        $this->upload([], $other)->assertForbidden();

        $this->assertSame(0, Payment::count());
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_order_accepts_new_upload_after_rejection(): void
    {
        Payment::factory()->rejected()->create(['order_id' => $this->order->id]);

        $this->upload()->assertSessionHasNoErrors();

        $this->assertSame(2, Payment::count());
        $this->assertSame(OrderStatus::WaitingVerification, $this->order->fresh()?->status);
    }

    public function test_sixth_upload_in_a_minute_is_throttled_with_toast(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $order = Order::factory()->create(['user_id' => $this->customer->id]);
            $this->upload([], $order);
        }

        $order = Order::factory()->create(['user_id' => $this->customer->id]);
        $this->upload([], $order)->assertInertiaFlash('toast.type', 'error');

        $this->assertSame(5, Payment::count());
        $this->assertSame(OrderStatus::PendingPayment, $order->fresh()?->status);
    }

    private function storedPayment(): Payment
    {
        Storage::disk('local')->put('payments/'.$this->order->id.'/bukti.jpg', 'fake-image-bytes');

        return Payment::factory()->create([
            'order_id' => $this->order->id,
            'proof_path' => 'payments/'.$this->order->id.'/bukti.jpg',
        ]);
    }

    public function test_owner_sales_and_admin_can_view_proof_inline(): void
    {
        $payment = $this->storedPayment();

        foreach ([$this->customer, User::factory()->sales()->create(), User::factory()->admin()->create()] as $user) {
            $response = $this->actingAs($user)->get(route('payments.proof', $payment))->assertOk();
            $this->assertStringContainsString('inline', (string) $response->headers->get('Content-Disposition'));
            $this->assertSame('nosniff', $response->headers->get('X-Content-Type-Options'));
        }
    }

    public function test_other_customer_cannot_view_proof_and_guest_is_redirected(): void
    {
        $payment = $this->storedPayment();

        $this->actingAs(User::factory()->customer()->create())
            ->get(route('payments.proof', $payment))
            ->assertForbidden();

        auth()->logout();
        $this->get(route('payments.proof', $payment))->assertRedirect(route('login'));
    }
}
