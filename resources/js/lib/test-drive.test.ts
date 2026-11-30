import { describe, expect, it } from 'vite-plus/test';
import { addDaysIso } from './test-drive';

describe('addDaysIso', () => {
    it('formats a local date with zero padding', () => {
        expect(addDaysIso(0, new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
    });

    it('rolls over month and year ends', () => {
        expect(addDaysIso(1, new Date(2026, 11, 31))).toBe('2027-01-01');
        expect(addDaysIso(30, new Date(2026, 10, 30))).toBe('2026-12-30');
    });
});
