<?php

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

enum OrderStatus: string
{
    use HasOptions;

    case PendingPayment = 'pending_payment';
    case WaitingVerification = 'waiting_verification';
    case BookingPaid = 'booking_paid';
    case Processing = 'processing';
    case Ready = 'ready';
    case Completed = 'completed';
    case Cancelled = 'cancelled';

    public function label(): string
    {
        return match ($this) {
            self::PendingPayment => 'Menunggu Pembayaran',
            self::WaitingVerification => 'Menunggu Verifikasi',
            self::BookingPaid => 'Booking Lunas',
            self::Processing => 'Diproses',
            self::Ready => 'Unit Siap',
            self::Completed => 'Selesai',
            self::Cancelled => 'Dibatalkan',
        };
    }

    /**
     * @return 'warning'|'info'|'success'|'neutral'|'danger'
     */
    public function tone(): string
    {
        return match ($this) {
            self::PendingPayment => 'warning',
            self::WaitingVerification, self::Processing => 'info',
            self::BookingPaid, self::Ready, self::Completed => 'success',
            self::Cancelled => 'danger',
        };
    }
}
