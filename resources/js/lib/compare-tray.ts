export type TrayItem = { slug: string; name: string };

export type AddResult = { ok: boolean; reason?: 'full' | 'duplicate' };

export const MAX_COMPARE = 3;

export const TRAY_EVENT = 'pm-compare-change';

const STORAGE_KEY = 'pm-compare';

function isItem(value: unknown): value is TrayItem {
    return (
        typeof value === 'object' &&
        value !== null &&
        typeof (value as TrayItem).slug === 'string' &&
        typeof (value as TrayItem).name === 'string'
    );
}

/** Stored items, sanitised: malformed JSON or entries are dropped, unique, max 3. */
export function readTray(): TrayItem[] {
    let parsed: unknown;

    try {
        parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    } catch {
        return [];
    }

    if (!Array.isArray(parsed)) {
        return [];
    }

    const items: TrayItem[] = [];

    for (const entry of parsed) {
        if (isItem(entry) && !items.some((i) => i.slug === entry.slug)) {
            items.push({ slug: entry.slug, name: entry.name });
        }
    }

    return items.slice(0, MAX_COMPARE);
}

function write(items: TrayItem[]): void {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
        // Storage unavailable (private mode): the tray just won't persist.
    }

    window.dispatchEvent(new Event(TRAY_EVENT));
}

export function addToTray(item: TrayItem): AddResult {
    const items = readTray();

    if (items.some((i) => i.slug === item.slug)) {
        return { ok: false, reason: 'duplicate' };
    }

    if (items.length >= MAX_COMPARE) {
        return { ok: false, reason: 'full' };
    }

    write([...items, { slug: item.slug, name: item.name }]);

    return { ok: true };
}

export function removeFromTray(slug: string): void {
    write(readTray().filter((i) => i.slug !== slug));
}

export function clearTray(): void {
    write([]);
}

export function trayHref(items: TrayItem[]): string {
    return items.length === 0
        ? '/compare'
        : `/compare?cars=${items.map((i) => encodeURIComponent(i.slug)).join(',')}`;
}
