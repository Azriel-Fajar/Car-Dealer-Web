import { cn } from '@/lib/utils';

export type BarDatum = { label: string; value: number; hint?: string };

/**
 * Plain CSS bar chart: one column per datum, the tallest one marked with the accent.
 * Values are shown as text for screen readers (a list), bars are decorative.
 */
export function BarChart({
    data,
    format,
    className,
}: {
    data: BarDatum[];
    format: (value: number) => string;
    className?: string;
}) {
    const max = Math.max(...data.map((d) => d.value), 0);

    return (
        <ul
            className={cn('grid h-56 items-end gap-2 sm:gap-3', className)}
            style={{
                gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))`,
            }}
        >
            {data.map((d) => {
                const height = max === 0 ? 0 : (d.value / max) * 100;
                const peak = max > 0 && d.value === max;

                return (
                    <li
                        key={d.label}
                        className="group flex h-full min-w-0 flex-col items-center justify-end gap-2"
                        title={d.hint ?? `${d.label}: ${format(d.value)}`}
                    >
                        <span className="sr-only">
                            {d.label}: {format(d.value)}
                        </span>
                        <span
                            aria-hidden="true"
                            className="max-w-full truncate font-mono text-[10px] text-muted-foreground tabular-nums opacity-0 transition-opacity group-hover:opacity-100 sm:text-xs"
                        >
                            {format(d.value)}
                        </span>
                        <span
                            aria-hidden="true"
                            className="flex w-full flex-1 items-end justify-center"
                        >
                            <span
                                className={cn(
                                    'w-full max-w-12 rounded-t-lg transition-[height] duration-500',
                                    d.value === 0
                                        ? 'bg-muted'
                                        : peak
                                          ? 'bg-ember'
                                          : 'bg-foreground/80',
                                )}
                                style={{ height: `max(${height}%, 4px)` }}
                            />
                        </span>
                        <span
                            aria-hidden="true"
                            className="label-spec text-muted-foreground"
                        >
                            {d.label}
                        </span>
                    </li>
                );
            })}
        </ul>
    );
}
