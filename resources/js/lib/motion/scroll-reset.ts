export type VisitInfo = {
    preserveScroll: boolean;
    isHistory: boolean;
    isPartial: boolean;
};

/**
 * Whether an Inertia navigation should jump to the top of the page. Only a
 * normal visit to a different pathname does; query-only changes (catalog
 * filters, pagination), back/forward and partial reloads keep the position.
 */
export function shouldResetScroll(
    prev: URL,
    next: URL,
    visit: VisitInfo,
): boolean {
    if (visit.preserveScroll || visit.isHistory || visit.isPartial) {
        return false;
    }

    return prev.pathname !== next.pathname;
}

/** A popstate is a history visit only if the path or query changed; hash jumps are not. */
export function isHistoryPopState(prev: URL, current: URL): boolean {
    return prev.pathname !== current.pathname || prev.search !== current.search;
}
