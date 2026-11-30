<?php

namespace App\Notifications;

use App\Models\Order;
use App\Models\User;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class PaymentRejected extends Notification
{
    public function __construct(public Order $order, public string $reason) {}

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
            ->subject("Bukti transfer {$this->order->code} ditolak")
            ->greeting("Halo {$notifiable->name},")
            ->line('Maaf, bukti transfer booking fee Anda belum bisa kami terima.')
            ->line("Alasan: {$this->reason}")
            ->line('Silakan unggah ulang bukti transfer yang benar dari halaman pesanan.')
            ->action('Unggah ulang bukti', route('account.orders.show', $this->order));
    }
}
