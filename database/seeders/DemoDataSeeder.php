<?php

namespace Database\Seeders;

use App\Enums\InquiryService;
use App\Enums\InquiryStatus;
use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\Role;
use App\Enums\TestDriveStatus;
use App\Models\Car;
use App\Models\CarColor;
use App\Models\Configuration;
use App\Models\Inquiry;
use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\Payment;
use App\Models\TestDrive;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Sample customers, test drives, orders and inbox messages for the dashboard.
 * Runs once: skipped when the first demo customer already exists.
 */
class DemoDataSeeder extends Seeder
{
    private const MARKER_EMAIL = 'budi.santoso@demo.afamotors.test';

    public function run(): void
    {
        if (User::query()->where('email', self::MARKER_EMAIL)->exists()) {
            return;
        }

        $cars = Car::query()->get();
        $sales = User::query()->where('role', Role::Sales)->first();
        $admin = User::query()->where('role', Role::Admin)->first();

        if ($cars->isEmpty()) {
            $this->command?->warn('Katalog kosong, jalankan CatalogSeeder dulu.');

            return;
        }

        $customers = collect([
            ['Budi Santoso', self::MARKER_EMAIL, '081311110001'],
            ['Siti Rahmawati', 'siti.rahmawati@demo.afamotors.test', '081311110002'],
            ['Andi Pratama', 'andi.pratama@demo.afamotors.test', '081311110003'],
            ['Dewi Lestari', 'dewi.lestari@demo.afamotors.test', '081311110004'],
            ['Rizky Ramadhan', 'rizky.ramadhan@demo.afamotors.test', '081311110005'],
            ['Maya Anggraini', 'maya.anggraini@demo.afamotors.test', '081311110006'],
            ['Hendra Wijaya', 'hendra.wijaya@demo.afamotors.test', '081311110007'],
            ['Nur Aini', 'nur.aini@demo.afamotors.test', '081311110008'],
        ])->map(fn (array $c): User => User::factory()->create([
            'name' => $c[0],
            'email' => $c[1],
            'phone' => $c[2],
        ]));

        $this->seedTestDrives($customers, $cars, $sales);
        $this->seedOrders($customers, $cars, $sales, $admin);
        $this->seedInquiries($admin);
    }

    private function seedTestDrives($customers, $cars, ?User $sales): void
    {
        $rows = [
            [0, TestDriveStatus::Requested, 1, 10, 'Ingin coba di jalan tol.'],
            [1, TestDriveStatus::Requested, 2, 13, null],
            [2, TestDriveStatus::Confirmed, 1, 14, 'Datang bersama keluarga.'],
            [3, TestDriveStatus::Confirmed, 3, 9, null],
            [4, TestDriveStatus::Completed, -3, 11, 'Tertarik lanjut ke pemesanan.'],
            [5, TestDriveStatus::Completed, -7, 15, null],
            [6, TestDriveStatus::Cancelled, -2, 10, 'Berhalangan hadir.'],
            [7, TestDriveStatus::Requested, 4, 16, null],
        ];

        foreach ($rows as $i => [$customer, $status, $dayOffset, $hour, $notes]) {
            $car = $cars[$i % $cars->count()];

            $drive = TestDrive::factory()->create([
                'user_id' => $customers[$customer]->id,
                'car_id' => $car->id,
                'scheduled_at' => now()->addDays($dayOffset)->setTime($hour, 0),
                'status' => $status,
                'notes' => $notes,
            ]);

            if ($status !== TestDriveStatus::Requested && $sales) {
                $drive->sales_id = $sales->id;
                $drive->save();
            }
        }
    }

    private function seedOrders($customers, $cars, ?User $sales, ?User $admin): void
    {
        $rows = [
            [0, OrderStatus::PendingPayment, false, 0],
            [1, OrderStatus::WaitingVerification, false, 1],
            [2, OrderStatus::BookingPaid, true, 3],
            [3, OrderStatus::Processing, false, 6],
            [4, OrderStatus::Ready, true, 12],
            [5, OrderStatus::Completed, false, 25],
            [6, OrderStatus::Cancelled, false, 9],
        ];

        foreach ($rows as $i => [$customer, $status, $credit, $daysAgo]) {
            $car = $cars[($i + 2) % $cars->count()];
            $color = CarColor::query()->where('car_id', $car->id)->first()
                ?? CarColor::factory()->create(['car_id' => $car->id]);
            $createdAt = now()->subDays($daysAgo)->setTime(10 + $i, 15);

            $config = Configuration::factory()->create([
                'user_id' => $customers[$customer]->id,
                'car_id' => $car->id,
                'car_color_id' => $color->id,
            ]);

            $factory = Order::factory();
            if ($credit) {
                $factory = $factory->credit();
            }

            $order = $factory->create([
                'created_at' => $createdAt,
                'user_id' => $customers[$customer]->id,
                'configuration_id' => $config->id,
                'status' => $status,
                'sales_id' => $status === OrderStatus::PendingPayment || $status === OrderStatus::WaitingVerification ? null : $sales?->id,
            ]);

            $this->seedPayment($order, $status);
            $this->seedHistory($order, $status, $createdAt, $admin ?? $sales);
        }
    }

    private function seedPayment(Order $order, OrderStatus $status): void
    {
        if (in_array($status, [OrderStatus::PendingPayment, OrderStatus::Cancelled], true)) {
            return;
        }

        $payment = Payment::factory()->create([
            'order_id' => $order->id,
            'amount' => $order->booking_fee,
            'sender_name' => $order->user->name,
            'transfer_date' => $order->created_at->toDateString(),
            'status' => $status === OrderStatus::WaitingVerification
                ? PaymentStatus::Submitted
                : PaymentStatus::Approved,
        ]);

        $payment->created_at = $order->created_at->copy()->addHours(2);
        $payment->save();
    }

    private function seedHistory(Order $order, OrderStatus $status, $createdAt, ?User $by): void
    {
        $flow = [
            OrderStatus::PendingPayment,
            OrderStatus::WaitingVerification,
            OrderStatus::BookingPaid,
            OrderStatus::Processing,
            OrderStatus::Ready,
            OrderStatus::Completed,
        ];

        $steps = $status === OrderStatus::Cancelled
            ? [OrderStatus::PendingPayment, OrderStatus::Cancelled]
            : array_slice($flow, 0, (int) array_search($status, $flow, true) + 1);

        foreach ($steps as $n => $step) {
            $history = new OrderStatusHistory(['note' => $step === OrderStatus::Cancelled ? 'Dibatalkan oleh customer.' : null]);
            $history->order_id = $order->id;
            $history->status = $step;
            $history->changed_by = $n === 0 ? $order->user_id : $by?->id;
            $history->created_at = $createdAt->copy()->addHours($n * 3);
            $history->updated_at = $history->created_at;
            $history->save();
        }
    }

    private function seedInquiries(?User $admin): void
    {
        $rows = [
            ['Budi Santoso', InquiryService::Buy, 'Halo, apakah unit SUV hybrid masih tersedia? Mohon info harga on the road Jakarta.', InquiryStatus::New, 0],
            ['Siti Rahmawati', InquiryService::Credit, 'Untuk DP 30% tenor 48 bulan, cicilannya berapa ya? Apakah bisa pakai leasing selain yang tertera?', InquiryStatus::New, 1],
            ['Andi Pratama', InquiryService::TradeIn, 'Saya ingin tukar tambah mobil lama (2018, KM 60rb). Bisa dibantu taksiran harganya?', InquiryStatus::New, 1],
            ['Dewi Lestari', InquiryService::TestDrive, 'Bisa test drive hari Sabtu pagi? Saya ingin mencoba lebih dari satu unit.', InquiryStatus::Replied, 2],
            ['Rizky Ramadhan', InquiryService::Buy, 'Apakah ada promo akhir tahun untuk pembelian tunai? Terima kasih.', InquiryStatus::Replied, 4],
            ['Maya Anggraini', InquiryService::Other, 'Showroom buka sampai jam berapa di hari Minggu?', InquiryStatus::Replied, 6],
            ['Hendra Wijaya', InquiryService::Credit, 'Apakah pengajuan kredit bisa diproses kalau saya wiraswasta?', InquiryStatus::New, 0],
            ['Nur Aini', InquiryService::Buy, 'Estimasi indent unit warna putih berapa lama?', InquiryStatus::New, 3],
        ];

        foreach ($rows as [$name, $service, $message, $status, $daysAgo]) {
            $slug = str_replace(' ', '.', strtolower($name));
            $inquiry = Inquiry::factory()->create([
                'name' => $name,
                'email' => $slug.'@demo.afamotors.test',
                'phone' => '0813'.fake()->numerify('########'),
                'service' => $service,
                'message' => $message,
            ]);

            $inquiry->status = $status;
            $inquiry->handled_by = $status === InquiryStatus::Replied ? $admin?->id : null;
            $inquiry->created_at = now()->subDays($daysAgo)->subHours(rand(1, 8));
            $inquiry->save();
        }
    }
}
