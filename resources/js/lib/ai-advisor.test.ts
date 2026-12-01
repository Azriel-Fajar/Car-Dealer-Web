import { describe, expect, it } from 'vite-plus/test';
import { errorFromResponse } from './ai-advisor';

describe('errorFromResponse', () => {
    it('uses the server message and retry_after on 429', () => {
        expect(
            errorFromResponse(429, {
                message: 'Terlalu banyak',
                retry_after: 42,
            }),
        ).toEqual({
            ok: false,
            message: 'Terlalu banyak',
            retryAfter: 42,
            turnstile: false,
        });
    });

    it('prefers the first validation error', () => {
        expect(
            errorFromResponse(422, {
                message: 'The given data was invalid.',
                errors: { message: ['Pesan maksimal 500 karakter.'] },
            }).message,
        ).toBe('Pesan maksimal 500 karakter.');
    });

    it('explains an expired CSRF session', () => {
        expect(errorFromResponse(419, null).message).toContain('Muat ulang');
    });

    it('flags a failed turnstile check and falls back on garbage bodies', () => {
        expect(errorFromResponse(422, { turnstile: true }).turnstile).toBe(
            true,
        );
        expect(errorFromResponse(500, 'oops').message).toContain('sibuk');
    });
});
