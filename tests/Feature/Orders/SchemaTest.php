<?php

namespace Tests\Feature\Orders;

use App\Enums\DeliveryMethod;
use App\Enums\OrderStatus;
use App\Enums\PaymentScheme;
use App\Enums\PaymentStatus;
use App\Enums\PaymentType;
use App\Models\Car;
use App\Models\CarOption;
use App\Models\Configuration;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class SchemaTest extends TestCase
{
    use RefreshDatabase;

    public function test_tables_and_columns_exist(): void
    {
        $columns = [
            'configurations' => ['id', 'user_id', 'car_id', 'car_color_id', 'total_price', 'created_at', 'updated_at'],
            'configuration_option' => ['id', 'configuration_id', 'car_option_id', 'price'],
            'wishlists' => ['id', 'user_id', 'car_id', 'created_at', 'updated_at'],
            'orders' => [
                'id', 'code', 'user_id', 'configuration_id', 'car_name', 'color_name', 'subtotal', 'booking_fee',
                'payment_scheme', 'dp_amount', 'tenor_months', 'monthly_installment', 'delivery_method',
                'showroom_id', 'delivery_address', 'status', 'payment_due_at', 'sales_id', 'notes',
                'created_at', 'updated_at',
            ],
            'order_status_histories' => ['id', 'order_id', 'status', 'note', 'changed_by', 'created_at', 'updated_at'],
            'payments' => [
                'id', 'order_id', 'type', 'amount', 'bank_destination', 'sender_name', 'sender_bank',
                'transfer_date', 'proof_path', 'status', 'verified_by', 'verified_at', 'rejection_note',
                'created_at', 'updated_at',
            ],
        ];

        foreach ($columns as $table => $names) {
            $this->assertTrue(Schema::hasTable($table), $table);
            $this->assertTrue(Schema::hasColumns($table, $names), $table);
        }
    }

    public function test_order_code_is_unique(): void
    {
        Order::factory()->create(['code' => 'PM-2611-0001']);

        $this->expectException(UniqueConstraintViolationException::class);
        Order::factory()->create(['code' => 'PM-2611-0001']);
    }

    public function test_order_configuration_is_unique(): void
    {
        $order = Order::factory()->create();

        $this->expectException(UniqueConstraintViolationException::class);
        Order::factory()->create(['configuration_id' => $order->configuration_id]);
    }

    public function test_wishlist_pair_is_unique(): void
    {
        $user = User::factory()->create();
        $car = Car::factory()->create();
        $user->wishlistCars()->attach($car);

        $this->assertTrue($car->wishlistedBy()->whereKey($user->id)->exists());

        $this->expectException(UniqueConstraintViolationException::class);
        $user->wishlistCars()->attach($car);
    }

    public function test_configuration_option_pair_is_unique(): void
    {
        $configuration = Configuration::factory()->create();
        $option = CarOption::factory()->create(['car_id' => $configuration->car_id]);
        $configuration->options()->attach($option, ['price' => 1000]);

        $this->assertSame(1000, $configuration->options()->first()->pivot->price);

        $this->expectException(UniqueConstraintViolationException::class);
        $configuration->options()->attach($option, ['price' => 1000]);
    }

    public function test_deleting_user_cascades_orders_and_wishlists(): void
    {
        $order = Order::factory()->create();
        $user = $order->user;
        $user->wishlistCars()->attach(Car::factory()->create());
        Payment::factory()->create(['order_id' => $order->id]);

        $user->delete();

        $this->assertSame(0, Order::count());
        $this->assertSame(0, Payment::count());
        $this->assertSame(0, DB::table('wishlists')->count());
        $this->assertSame(0, DB::table('order_status_histories')->count());
    }

    public function test_order_route_key_is_code(): void
    {
        $order = Order::factory()->create();

        $this->assertSame('code', $order->getRouteKeyName());
        $this->assertSame($order->code, $order->getRouteKey());
        $this->assertTrue(Order::where('code', $order->code)->first()->is($order));
        $this->assertMatchesRegularExpression('/^PM-\d{4}-\d{4}$/', $order->code);
        $this->assertSame(OrderStatus::PendingPayment, $order->status);
        $this->assertSame(OrderStatus::PendingPayment, $order->fresh()->status);
    }

    public function test_factory_states_and_relations(): void
    {
        $waiting = Order::factory()->waitingVerification()->create();
        $credit = Order::factory()->credit()->create();

        $this->assertSame(OrderStatus::WaitingVerification, $waiting->status);
        $this->assertSame(PaymentScheme::Credit, $credit->payment_scheme);
        $this->assertNotNull($credit->dp_amount);
        $this->assertSame('published', $waiting->configuration->car->status->value);
        $this->assertSame(DeliveryMethod::Pickup, $waiting->delivery_method);

        $payment = Payment::factory()->create(['order_id' => $waiting->id]);
        $this->assertSame(PaymentStatus::Submitted, $payment->status);
        $this->assertSame(PaymentType::BookingFee, $payment->type);
        $this->assertSame('payments/test.jpg', $payment->proof_path);
        $this->assertTrue($waiting->payments()->first()->is($payment));
        $this->assertNull($waiting->latestRejectedPayment);
        Payment::factory()->rejected('Buram')->create(['order_id' => $waiting->id]);
        $this->assertSame('Buram', $waiting->fresh()->latestRejectedPayment->rejection_note);
        $this->assertTrue($payment->order->is($waiting));
    }

    public function test_enum_labels(): void
    {
        $labels = fn (string $enum): array => collect($enum::cases())
            ->mapWithKeys(fn ($case) => [$case->value => $case->label()])
            ->all();

        $this->assertSame([
            'pending_payment' => 'Menunggu Pembayaran',
            'waiting_verification' => 'Menunggu Verifikasi',
            'booking_paid' => 'Booking Lunas',
            'processing' => 'Diproses',
            'ready' => 'Unit Siap',
            'completed' => 'Selesai',
            'cancelled' => 'Dibatalkan',
        ], $labels(OrderStatus::class));

        $tones = ['warning', 'info', 'success', 'neutral', 'danger'];
        foreach (OrderStatus::cases() as $case) {
            $this->assertContains($case->tone(), $tones);
        }

        $this->assertSame(['submitted' => 'Dikirim', 'approved' => 'Disetujui', 'rejected' => 'Ditolak'], $labels(PaymentStatus::class));
        $this->assertSame(['booking_fee' => 'Booking Fee', 'remaining' => 'Pelunasan'], $labels(PaymentType::class));
        $this->assertSame(['cash' => 'Tunai', 'credit' => 'Kredit'], $labels(PaymentScheme::class));
        $this->assertSame(['pickup' => 'Ambil di Showroom', 'delivery' => 'Diantar'], $labels(DeliveryMethod::class));
    }

    public function test_money_and_status_are_not_mass_assignable(): void
    {
        $order = new Order;
        $order->fill(['status' => 'completed', 'user_id' => 9, 'code' => 'X', 'subtotal' => 1, 'booking_fee' => 1]);
        $this->assertSame([], $order->getAttributes());

        $payment = new Payment;
        $payment->fill(['status' => 'approved', 'amount' => 1, 'verified_by' => 1, 'verified_at' => now(), 'proof_path' => 'x']);
        $this->assertSame(['proof_path' => 'x'], $payment->getAttributes());
    }
}
