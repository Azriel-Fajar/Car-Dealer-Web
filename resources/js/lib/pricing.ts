export type CreditResult = {
    downPayment: number;
    principal: number;
    interest: number;
    monthlyInstallment: number;
    totalPayment: number;
};

/** Flat-rate credit; mirrors App\Services\CreditSimulator::simulate(). */
export function simulateCredit(
    price: number,
    dpPercent: number,
    tenorMonths: number,
    rate: number,
): CreditResult {
    const downPayment = Math.round((price * dpPercent) / 100);
    const principal = price - downPayment;
    const interest = Math.round((principal * rate * tenorMonths) / 12);

    return {
        downPayment,
        principal,
        interest,
        monthlyInstallment: Math.ceil((principal + interest) / tenorMonths),
        totalPayment: downPayment + principal + interest,
    };
}

export type ConfigurationQuote = {
    basePrice: number;
    colorDelta: number;
    optionsTotal: number;
    total: number;
};

/** Mirrors App\Services\PricingService::quote(). */
export function quoteConfiguration(
    basePrice: number,
    colorDelta: number,
    optionPrices: number[],
): ConfigurationQuote {
    const optionsTotal = optionPrices.reduce((sum, price) => sum + price, 0);

    return {
        basePrice,
        colorDelta,
        optionsTotal,
        total: basePrice + colorDelta + optionsTotal,
    };
}
