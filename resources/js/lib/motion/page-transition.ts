export type CurtainVisit = {
    url: URL;
    method: string;
    only: string[];
    except: string[];
    preserveState: unknown;
    prefetch: boolean;
    async: boolean;
};

const SECTION_PREFIXES = ['/dashboard', '/account', '/settings'];

/** Tabbed area a path belongs to (admin dashboard, my account), if any. */
const sectionOf = (pathname: string): string | null =>
    SECTION_PREFIXES.find(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    ) ?? null;

/**
 * Whether an Inertia visit should play the page-transition curtain. Only a
 * full GET visit to a different pathname does: partial reloads, preserveState
 * visits (catalog filters, pagination), prefetches, async reloads, form posts
 * and query-only changes (compare remove) keep the page in place. So does
 * moving between pages of the same tabbed section (admin dashboard, my
 * account) and any visit to or from settings; entering or leaving a section
 * still plays it.
 */
export function shouldShowCurtain(current: URL, visit: CurtainVisit): boolean {
    if (visit.method.toLowerCase() !== 'get') {
        return false;
    }

    if (visit.prefetch || visit.async) {
        return false;
    }

    if (visit.only.length > 0 || visit.except.length > 0) {
        return false;
    }

    if (visit.preserveState !== false) {
        return false;
    }

    // Settings is shared by staff and customers; opening or leaving it never
    // plays the curtain, wherever the visit comes from.
    if (
        sectionOf(current.pathname) === '/settings' ||
        sectionOf(visit.url.pathname) === '/settings'
    ) {
        return false;
    }

    const section = sectionOf(current.pathname);

    if (section && section === sectionOf(visit.url.pathname)) {
        return false;
    }

    return (
        visit.url.origin === current.origin &&
        visit.url.pathname !== current.pathname
    );
}
