<?php

namespace App\Services;

class CreditSimulator
{
    /**
     * Flat-rate credit: interest = principal x rate x tenor / 12 (mirrored in resources/js/lib/pricing.ts).
     *
     * @return array{down_payment: int, principal: int, interest: int, monthly_installment: int, total_payment: int}
     */
    public static function simulate(int $price, int $dpPercent, int $tenorMonths): array
    {
        $rate = (float) config('dealer.credit.flat_interest_rate');

        $downPayment = (int) round($price * $dpPercent / 100);
        $principal = $price - $downPayment;
        $interest = (int) round($principal * $rate * $tenorMonths / 12);

        return [
            'down_payment' => $downPayment,
            'principal' => $principal,
            'interest' => $interest,
            'monthly_installment' => (int) ceil(($principal + $interest) / $tenorMonths),
            'total_payment' => $downPayment + $principal + $interest,
        ];
    }

    /**
     * The "mulai" installment shown on cards: first DP option, longest tenor.
     */
    public static function startingMonthly(int $price): int
    {
        /** @var non-empty-list<int> $dps */
        $dps = config('dealer.credit.down_payment_percents');
        /** @var non-empty-list<int> $tenors */
        $tenors = config('dealer.credit.tenor_months');

        return self::simulate($price, min($dps), max($tenors))['monthly_installment'];
    }
}
