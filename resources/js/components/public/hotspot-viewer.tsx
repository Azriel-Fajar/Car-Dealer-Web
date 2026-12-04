import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import type { CarDetail } from '@/types/catalog';

type Hotspot = CarDetail['hotspots'][number];

/**
 * Cover photo with numbered hotspot markers, placed by percentage exactly like
 * the dashboard editor (the image keeps its natural aspect, so x/y map 1:1).
 * Each marker toggles a popover; Escape or a click elsewhere closes it and
 * returns focus to the marker. Renders nothing without a cover or hotspots.
 */
export default function HotspotViewer({
    src,
    alt,
    hotspots,
}: {
    src: string | null;
    alt: string;
    hotspots: Hotspot[];
}) {
    const [open, setOpen] = useState<number | null>(null);
    const rootRef = useRef<HTMLDivElement>(null);
    const markerRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const id = useId();

    useEffect(() => {
        if (open === null) {
            return;
        }

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(null);
                markerRefs.current[open]?.focus();
            }
        };
        const onPointerDown = (event: PointerEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) {
                setOpen(null);
            }
        };

        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('pointerdown', onPointerDown);

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.removeEventListener('pointerdown', onPointerDown);
        };
    }, [open]);

    if (!src || hotspots.length === 0) {
        return null;
    }

    const toggle = (index: number) => setOpen(open === index ? null : index);

    return (
        <div
            ref={rootRef}
            className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-10"
        >
            <div className="relative self-start">
                <img
                    src={src}
                    alt={alt}
                    width={1600}
                    height={1000}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="block h-auto w-full rounded-lg bg-secondary select-none"
                />

                {hotspots.map((hotspot, index) => {
                    const active = open === index;
                    const popoverId = `${id}-hotspot-${index}`;

                    return (
                        <div key={index}>
                            <button
                                ref={(element) => {
                                    markerRefs.current[index] = element;
                                }}
                                type="button"
                                aria-label={`Fitur ${index + 1}: ${hotspot.title}`}
                                aria-expanded={active}
                                aria-controls={active ? popoverId : undefined}
                                onClick={() => toggle(index)}
                                style={{
                                    left: `${hotspot.x}%`,
                                    top: `${hotspot.y}%`,
                                }}
                                className={cn(
                                    'absolute z-10 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 font-mono text-xs font-semibold tabular-nums shadow-lg shadow-black/40 transition-[transform,background-color,color] duration-200 focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none md:size-10',
                                    active
                                        ? 'scale-110 border-ember bg-ember text-ember-foreground'
                                        : 'border-ember bg-background/80 text-foreground backdrop-blur hover:scale-110',
                                )}
                            >
                                {!active && (
                                    <span
                                        aria-hidden="true"
                                        className="absolute inset-0 animate-ping rounded-full border border-ember/60 motion-reduce:hidden"
                                    />
                                )}
                                {index + 1}
                            </button>

                            {active && (
                                <div
                                    id={popoverId}
                                    role="dialog"
                                    aria-label={hotspot.title}
                                    style={{
                                        left: `clamp(0.5rem, calc(${hotspot.x}% - 8rem), calc(100% - 16.5rem))`,
                                        ...(hotspot.y < 50
                                            ? {
                                                  top: `calc(${hotspot.y}% + 1.75rem)`,
                                              }
                                            : {
                                                  bottom: `calc(${100 - hotspot.y}% + 1.75rem)`,
                                              }),
                                    }}
                                    className="absolute z-20 w-64 max-w-[calc(100%-1rem)] rounded-lg border border-border bg-card/95 p-4 shadow-2xl shadow-black/60 backdrop-blur-md"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <p className="label-spec text-ember">
                                            {String(index + 1).padStart(2, '0')}{' '}
                                            - Fitur
                                        </p>
                                        <button
                                            type="button"
                                            aria-label="Tutup"
                                            onClick={() => {
                                                setOpen(null);
                                                markerRefs.current[
                                                    index
                                                ]?.focus();
                                            }}
                                            className="-m-1 grid size-6 place-items-center rounded-full text-muted-foreground hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                                        >
                                            <X className="size-3.5" />
                                        </button>
                                    </div>
                                    <p className="mt-2 font-display text-xl leading-tight font-extrabold uppercase">
                                        {hotspot.title}
                                    </p>
                                    {hotspot.description && (
                                        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                                            {hotspot.description}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            <ol
                aria-label="Daftar fitur"
                className="divide-y divide-border self-start border-y border-border"
            >
                {hotspots.map((hotspot, index) => (
                    <li key={index}>
                        <button
                            type="button"
                            aria-expanded={open === index}
                            onClick={() => toggle(index)}
                            className={cn(
                                'flex w-full items-baseline gap-4 py-3 text-left transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
                                open === index
                                    ? 'text-foreground'
                                    : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            <span
                                className={cn(
                                    'font-mono text-xs tabular-nums',
                                    open === index && 'text-ember',
                                )}
                            >
                                {String(index + 1).padStart(2, '0')}
                            </span>
                            <span className="font-medium">{hotspot.title}</span>
                        </button>
                    </li>
                ))}
            </ol>
        </div>
    );
}
