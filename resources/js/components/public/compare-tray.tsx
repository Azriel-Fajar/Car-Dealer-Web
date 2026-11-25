import { ArrowUpRight, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
    addToTray,
    clearTray,
    MAX_COMPARE,
    readTray,
    removeFromTray,
    TRAY_EVENT,
    trayHref,
} from '@/lib/compare-tray';
import type { TrayItem } from '@/lib/compare-tray';

/** Live tray contents, synced across components and tabs. */
export function useCompareTray(): TrayItem[] {
    const [items, setItems] = useState<TrayItem[]>([]);

    useEffect(() => {
        const sync = () => setItems(readTray());
        sync();
        window.addEventListener(TRAY_EVENT, sync);
        window.addEventListener('storage', sync);

        return () => {
            window.removeEventListener(TRAY_EVENT, sync);
            window.removeEventListener('storage', sync);
        };
    }, []);

    return items;
}

/** Adds or removes a car; toasts when the tray is already full. */
export function toggleCompare(item: TrayItem, selected: boolean): void {
    if (selected) {
        removeFromTray(item.slug);

        return;
    }

    if (addToTray(item).reason === 'full') {
        toast.error(
            `Maksimal ${MAX_COMPARE} mobil untuk dibandingkan. Hapus salah satu dulu.`,
        );
    }
}

export function CompareTray() {
    const items = useCompareTray();

    if (items.length === 0) {
        return null;
    }

    const ready = items.length >= 2;

    return (
        <aside
            aria-label="Daftar perbandingan"
            className="fixed inset-x-0 bottom-0 z-30 px-3 pb-3 md:px-6 md:pb-5"
        >
            <div className="mx-auto flex max-w-screen-lg flex-col gap-3 rounded-2xl border border-border bg-card/90 p-3 shadow-2xl shadow-black/50 backdrop-blur-md sm:flex-row sm:items-center sm:gap-4 sm:p-4">
                <p className="flex shrink-0 items-baseline gap-2 px-1">
                    <span className="font-display text-2xl leading-none font-extrabold text-ember">
                        {items.length}/{MAX_COMPARE}
                    </span>
                    <span className="label-spec text-muted-foreground">
                        Bandingkan
                    </span>
                </p>

                <ul className="flex min-w-0 flex-1 [scrollbar-width:none] gap-2 overflow-x-auto">
                    {items.map((item) => (
                        <li
                            key={item.slug}
                            className="flex min-w-0 shrink-0 items-center gap-1 rounded-full border border-border bg-secondary py-1 pr-1 pl-3"
                        >
                            <span className="max-w-[9rem] truncate text-sm font-medium">
                                {item.name}
                            </span>
                            <button
                                type="button"
                                onClick={() => removeFromTray(item.slug)}
                                aria-label={`Hapus ${item.name} dari perbandingan`}
                                className="grid size-6 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                            >
                                <X className="size-3.5" />
                            </button>
                        </li>
                    ))}
                </ul>

                <div className="flex shrink-0 items-center justify-between gap-2">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={clearTray}
                        className="rounded-full text-muted-foreground"
                    >
                        Kosongkan
                    </Button>
                    {ready ? (
                        <Button
                            asChild
                            className="rounded-full px-5 font-semibold"
                        >
                            <a href={trayHref(items)}>
                                Bandingkan
                                <ArrowUpRight className="size-4" />
                            </a>
                        </Button>
                    ) : (
                        <span className="px-2 label-spec text-muted-foreground">
                            Pilih 1 lagi
                        </span>
                    )}
                </div>
            </div>
        </aside>
    );
}

export default CompareTray;
