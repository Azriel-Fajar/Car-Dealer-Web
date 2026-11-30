export type CurtainVisit = {
    url: URL;
    method: string;
    only: string[];
    except: string[];
    preserveState: unknown;
    prefetch: boolean;
    async: boolean;
};

/**
 * Whether an Inertia visit should play the page-transition curtain. Only a
 * full GET visit to a different pathname does: partial reloads, preserveState
 * visits (catalog filters, pagination), prefetches, async reloads, form posts
 * and query-only changes (compare remove) keep the page in place.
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

    return (
        visit.url.origin === current.origin &&
        visit.url.pathname !== current.pathname
    );
}
