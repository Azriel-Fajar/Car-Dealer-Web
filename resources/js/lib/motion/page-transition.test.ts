import { describe, expect, it } from 'vite-plus/test';
import { shouldShowCurtain } from './page-transition';
import type { CurtainVisit } from './page-transition';

const url = (path: string) => new URL(path, 'https://pemecut.test');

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

    it('skips visits to another origin', () => {
        expect(
            shouldShowCurtain(
                url('/'),
                visit({ url: new URL('https://elsewhere.test/cars') }),
            ),
        ).toBe(false);
    });
});
