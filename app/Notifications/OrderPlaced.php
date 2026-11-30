<?php

namespace App\Notifications;

use App\Models\Order;
use App\Models\User;
use App\Support\Rupiah;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class OrderPlaced extends Notification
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
        $message = (new MailMessage)
            ->subject("Pesanan {$this->order->code} diterima")
            ->greeting("Halo {$notifiable->name},")
            ->line("Terima kasih, pesanan {$this->order->car_name} sudah kami terima.")
            ->line('Booking fee: '.Rupiah::format($this->order->booking_fee).'. Silakan transfer ke salah satu rekening berikut:');

        /** @var list<array{bank: string, account_number: string, account_name: string}> $accounts */
        $accounts = config('dealer.bank_accounts');

        foreach ($accounts as $account) {
            $message->line("{$account['bank']} {$account['account_number']} a.n. {$account['account_name']}");
        }

        if ($this->order->payment_due_at !== null) {
            $message->line('Mohon bayar sebelum '.$this->order->payment_due_at->format('d/m/Y H:i').' lalu unggah bukti transfer.');
        }

        return $message->action('Lihat pesanan', route('account.orders.show', $this->order));
    }
}
