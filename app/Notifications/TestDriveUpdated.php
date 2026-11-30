<?php

namespace App\Notifications;

use App\Enums\TestDriveStatus;
use App\Models\TestDrive;
use App\Models\User;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class TestDriveUpdated extends Notification
{
    public function __construct(public TestDrive $testDrive, public bool $rescheduled = false) {}

    /**
     * @return list<string>
     */
    public function via(User $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(User $notifiable): MailMessage
    {
        $drive = $this->testDrive;
        $car = $drive->car->name;
        $when = $drive->scheduled_at->format('d/m/Y H:i');
        $where = $drive->showroom === null ? 'showroom kami' : "{$drive->showroom->name}, {$drive->showroom->city}";

        $message = (new MailMessage)->greeting("Halo {$notifiable->name},");

        if ($drive->status === TestDriveStatus::Cancelled) {
            return $message
                ->subject("Test drive {$car} dibatalkan")
                ->line("Jadwal test drive {$car} pada {$when} dibatalkan oleh tim kami.")
                ->line('Silakan jadwalkan ulang kapan saja dari halaman mobil.')
                ->action('Lihat jadwal', route('account.test-drives'));
        }

        return $message
            ->subject($this->rescheduled ? "Jadwal test drive {$car} diubah" : "Test drive {$car} dikonfirmasi")
            ->line($this->rescheduled
                ? "Jadwal test drive {$car} diubah menjadi {$when} di {$where}."
                : "Test drive {$car} pada {$when} di {$where} sudah dikonfirmasi.")
            ->line('Bawa SIM A yang masih berlaku. Sampai jumpa!')
            ->action('Lihat jadwal', route('account.test-drives'));
    }
}
