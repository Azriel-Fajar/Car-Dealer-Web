import { describe, expect, it } from 'vite-plus/test';
import { simulateCredit } from './pricing';

describe('simulateCredit', () => {
    it('matches the ruling fixture', () => {
        expect(simulateCredit(485_000_000, 30, 36, 0.05)).toEqual({
            downPayment: 145_500_000,
            principal: 339_500_000,
            interest: 50_925_000,
            monthlyInstallment: 10_845_139,
            totalPayment: 535_925_000,
        });
    });

    it('handles DP 50 / tenor 12', () => {
        const r = simulateCredit(100_000_000, 50, 12, 0.05);

        expect(r.downPayment).toBe(50_000_000);
        expect(r.interest).toBe(2_500_000);
        expect(r.monthlyInstallment).toBe(4_375_000);
    });
});
