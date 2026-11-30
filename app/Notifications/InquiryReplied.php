<?php

namespace App\Notifications;

use App\Models\Inquiry;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Sent on demand to the inquiry's email address; the sender usually has no account.
 */
class InquiryReplied extends Notification
{
    public function __construct(public Inquiry $inquiry, public string $reply, public string $staffName) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $brand = (string) config('dealer.brand_name');

        $message = (new MailMessage)
            ->subject("Balasan pesan Anda - {$brand}")
            ->greeting("Halo {$this->inquiry->name},");

        foreach (preg_split('/\R+/', trim($this->reply)) ?: [] as $paragraph) {
            $message->line($paragraph);
        }

        return $message
            ->line("Salam, {$this->staffName} - {$brand}")
            ->line('Pesan Anda: "'.mb_strimwidth($this->inquiry->message, 0, 300, '...').'"');
    }
}
