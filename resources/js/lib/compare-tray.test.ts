import { beforeEach, describe, expect, it } from 'vite-plus/test';
import {
    addToTray,
    clearTray,
    MAX_COMPARE,
    readTray,
    removeFromTray,
    TRAY_EVENT,
    trayHref,
} from './compare-tray';

class FakeStorage {
    store = new Map<string, string>();
    getItem(key: string) {
        return this.store.get(key) ?? null;
    }
    setItem(key: string, value: string) {
        this.store.set(key, value);
    }
    removeItem(key: string) {
        this.store.delete(key);
    }
}

const events: string[] = [];
let storage: FakeStorage;

beforeEach(() => {
    storage = new FakeStorage();
    events.length = 0;
    const target = new EventTarget();
    target.addEventListener(TRAY_EVENT, (e) => events.push(e.type));
    Object.assign(globalThis, {
        localStorage: storage,
        window: Object.assign(target, { localStorage: storage }),
    });
});

const car = (n: number) => ({ slug: `car-${n}`, name: `Car ${n}` });

describe('compare tray', () => {
    it('starts empty', () => {
        expect(readTray()).toEqual([]);
    });

    it('adds up to MAX_COMPARE and then reports full', () => {
        expect(MAX_COMPARE).toBe(3);
        expect(addToTray(car(1))).toEqual({ ok: true });
        addToTray(car(2));
        addToTray(car(3));
        expect(addToTray(car(4))).toEqual({ ok: false, reason: 'full' });
        expect(readTray().map((i) => i.slug)).toEqual([
            'car-1',
            'car-2',
            'car-3',
        ]);
    });

    it('rejects duplicates', () => {
        addToTray(car(1));
        expect(addToTray(car(1))).toEqual({ ok: false, reason: 'duplicate' });
        expect(readTray()).toHaveLength(1);
    });

    it('removes by slug and clears', () => {
        addToTray(car(1));
        addToTray(car(2));
        removeFromTray('car-1');
        expect(readTray()).toEqual([car(2)]);
        clearTray();
        expect(readTray()).toEqual([]);
    });

    it('dispatches the change event on every write', () => {
        addToTray(car(1));
        removeFromTray('car-1');
        clearTray();
        expect(events).toEqual([TRAY_EVENT, TRAY_EVENT, TRAY_EVENT]);
        expect(TRAY_EVENT).toBe('pm-compare-change');
    });

    it('treats malformed storage as empty', () => {
        storage.setItem('pm-compare', '{not json');
        expect(readTray()).toEqual([]);
        storage.setItem('pm-compare', JSON.stringify({ slug: 'x' }));
        expect(readTray()).toEqual([]);
    });

    it('drops invalid entries, duplicates and overflow from storage', () => {
        storage.setItem(
            'pm-compare',
            JSON.stringify([
                car(1),
                { slug: 5 },
                null,
                car(1),
                car(2),
                car(3),
                car(4),
            ]),
        );
        expect(readTray().map((i) => i.slug)).toEqual([
            'car-1',
            'car-2',
            'car-3',
        ]);
    });

    it('builds the compare href', () => {
        expect(trayHref([car(1), car(2)])).toBe('/compare?cars=car-1,car-2');
        expect(trayHref([])).toBe('/compare');
    });
});
