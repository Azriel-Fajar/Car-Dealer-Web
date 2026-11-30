<?php

namespace App\Notifications;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\User;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class OrderStatusChanged extends Notification
{
    public function __construct(public Order $order, public ?string $note = null) {}

    /**
     * @return list<string>
     */
    public function via(User $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(User $notifiable): MailMessage
    {
        $status = $this->order->status;
        $car = $this->order->car_name;

        $message = (new MailMessage)
            ->subject("Pesanan {$this->order->code}: {$status->label()}")
            ->greeting("Halo {$notifiable->name},")
            ->line(match ($status) {
                OrderStatus::Processing => "Pesanan {$car} sedang kami proses (verifikasi dokumen / approval leasing).",
                OrderStatus::Ready => "Unit {$car} sudah siap. Tim sales akan menghubungi untuk jadwal serah terima dan pelunasan.",
                OrderStatus::Completed => "Pelunasan sudah tercatat dan pesanan {$car} selesai. Selamat menikmati mobil baru Anda!",
                OrderStatus::Cancelled => "Pesanan {$car} dibatalkan.",
                default => "Status pesanan {$car} kini: {$status->label()}.",
            });

        if ($this->note !== null && $this->note !== '') {
            $message->line("Catatan: {$this->note}");
        }

        return $message->action('Lihat pesanan', route('account.orders.show', $this->order));
    }
}
