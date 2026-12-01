import { describe, expect, it } from 'vite-plus/test';
import { isHistoryPopState, shouldResetScroll } from './scroll-reset';

const normal = { preserveScroll: false, isHistory: false, isPartial: false };
const url = (path: string) => new URL(path, 'https://afamotors.test');

describe('shouldResetScroll', () => {
    it('resets for a new pathname via a normal visit', () => {
        expect(shouldResetScroll(url('/'), url('/cars'), normal)).toBe(true);
    });

    it('keeps position when only the query string changes', () => {
        expect(
            shouldResetScroll(
                url('/cars'),
                url('/cars?brand=bmw&page=2'),
                normal,
            ),
        ).toBe(false);
    });

    it('keeps position for history, partial and preserveScroll visits', () => {
        const next = url('/cars/x');
        expect(
            shouldResetScroll(url('/'), next, { ...normal, isHistory: true }),
        ).toBe(false);
        expect(
            shouldResetScroll(url('/'), next, { ...normal, isPartial: true }),
        ).toBe(false);
        expect(
            shouldResetScroll(url('/'), next, {
                ...normal,
                preserveScroll: true,
            }),
        ).toBe(false);
    });
});

describe('isHistoryPopState', () => {
    it('ignores hash-only jumps', () => {
        expect(isHistoryPopState(url('/cars'), url('/cars#specs'))).toBe(false);
    });

    it('detects path or query changes', () => {
        expect(isHistoryPopState(url('/cars'), url('/'))).toBe(true);
        expect(isHistoryPopState(url('/cars'), url('/cars?page=2'))).toBe(true);
    });
});
