<?php

namespace App\Notifications;

use App\Models\Order;
use App\Models\User;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class PaymentApproved extends Notification
{
    public function __construct(public Order $order) {}

    /**
     * @return list<string>
     */
    public function via(User $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(User $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject("Booking fee {$this->order->code} disetujui")
            ->greeting("Halo {$notifiable->name},")
            ->line("Bukti transfer booking fee untuk {$this->order->car_name} sudah kami verifikasi.")
            ->line('Unit kini dipesan atas nama Anda. Tim sales kami akan segera menghubungi untuk proses berikutnya.')
            ->action('Pantau pesanan', route('account.orders.show', $this->order));
    }
}
