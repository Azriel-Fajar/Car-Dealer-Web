import { describe, expect, it } from 'vite-plus/test';
import { shouldShowCurtain } from './page-transition';
import type { CurtainVisit } from './page-transition';

const url = (path: string) => new URL(path, 'https://afamotors.test');

const visit = (overrides: Partial<CurtainVisit> = {}): CurtainVisit => ({
    url: url('/cars'),
    method: 'get',
    only: [],
    except: [],
    preserveState: false,
    prefetch: false,
    async: false,
    ...overrides,
});

describe('shouldShowCurtain', () => {
    it('plays for a normal visit to another page', () => {
        expect(shouldShowCurtain(url('/'), visit())).toBe(true);
        expect(
            shouldShowCurtain(
                url('/cars'),
                visit({ url: url('/cars/bmw-m3') }),
            ),
        ).toBe(true);
    });

    it('skips catalog filters and pagination (partial, preserveState)', () => {
        expect(
            shouldShowCurtain(
                url('/'),
                visit({ only: ['cars', 'filters'], preserveState: true }),
            ),
        ).toBe(false);
        expect(
            shouldShowCurtain(url('/'), visit({ except: ['filters'] })),
        ).toBe(false);
        expect(
            shouldShowCurtain(url('/'), visit({ preserveState: 'errors' })),
        ).toBe(false);
    });

    it('skips query-only changes on the same page', () => {
        expect(
            shouldShowCurtain(
                url('/compare?cars=a,b'),
                visit({ url: url('/compare?cars=a') }),
            ),
        ).toBe(false);
    });

    it('skips form posts, prefetches and async reloads', () => {
        expect(
            shouldShowCurtain(
                url('/contact'),
                visit({ url: url('/inquiries'), method: 'post' }),
            ),
        ).toBe(false);
        expect(shouldShowCurtain(url('/'), visit({ prefetch: true }))).toBe(
            false,
        );
        expect(shouldShowCurtain(url('/'), visit({ async: true }))).toBe(false);
    });

    it('skips switching between admin dashboard pages', () => {
        expect(
            shouldShowCurtain(
                url('/dashboard'),
                visit({ url: url('/dashboard/orders') }),
            ),
        ).toBe(false);
        expect(
            shouldShowCurtain(
                url('/dashboard/orders'),
                visit({ url: url('/dashboard/payments') }),
            ),
        ).toBe(false);
    });

    it('skips switching between account tabs', () => {
        expect(
            shouldShowCurtain(
                url('/account'),
                visit({ url: url('/account/test-drives') }),
            ),
        ).toBe(false);
        expect(
            shouldShowCurtain(
                url('/account/wishlist'),
                visit({ url: url('/settings/profile') }),
            ),
        ).toBe(false);
    });

    it('skips opening or leaving settings from the dashboard', () => {
        expect(
            shouldShowCurtain(
                url('/dashboard'),
                visit({ url: url('/settings/profile') }),
            ),
        ).toBe(false);
        expect(
            shouldShowCurtain(
                url('/settings/profile'),
                visit({ url: url('/dashboard') }),
            ),
        ).toBe(false);
    });

    it('still plays between sections', () => {
        expect(
            shouldShowCurtain(
                url('/account'),
                visit({ url: url('/dashboard') }),
            ),
        ).toBe(true);
        expect(
            shouldShowCurtain(url('/account'), visit({ url: url('/cars') })),
        ).toBe(true);
    });

    it('still plays when entering or leaving the dashboard', () => {
        expect(
            shouldShowCurtain(
                url('/dashboard/orders'),
                visit({ url: url('/') }),
            ),
        ).toBe(true);
        expect(
            shouldShowCurtain(url('/'), visit({ url: url('/dashboard') })),
        ).toBe(true);
    });

    it('skips visits to another origin', () => {
        expect(
            shouldShowCurtain(
                url('/'),
                visit({ url: new URL('https://elsewhere.test/cars') }),
            ),
        ).toBe(false);
    });
});
