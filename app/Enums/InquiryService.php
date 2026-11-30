<?php

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

enum InquiryService: string
{
    use HasOptions;

    case Buy = 'buy';
    case Credit = 'credit';
    case TradeIn = 'trade_in';
    case TestDrive = 'test_drive';
    case Other = 'other';

    public function label(): string
    {
        return match ($this) {
            self::Buy => 'Pembelian',
            self::Credit => 'Kredit',
            self::TradeIn => 'Servis & Trade-in',
            self::TestDrive => 'Test Drive',
            self::Other => 'Lainnya',
        };
    }
}
