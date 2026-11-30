import type { ReactNode } from 'react';

export const textareaClass =
    'min-h-28 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:text-sm';

export function PageHeader({
    eyebrow,
    title,
    children,
}: {
    eyebrow: string;
    title: ReactNode;
    children?: ReactNode;
}) {
    return (
        <header className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
                <p className="label-spec text-muted-foreground">{eyebrow}</p>
                <h1 className="font-display text-3xl leading-none font-extrabold tracking-tight uppercase md:text-4xl">
                    {title}
                </h1>
            </div>
            {children}
        </header>
    );
}

/**
 * Segmented status filter ("tabs" over a list), each with an optional count.
 */
export function StatusTabs({
    items,
    value,
    onChange,
}: {
    items: { value: string; label: string; count?: number }[];
    value: string;
    onChange: (value: string) => void;
}) {
    return (
        <div
            role="tablist"
            aria-label="Filter status"
            className="flex w-full gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1 sm:w-auto"
        >
            {items.map((item) => {
                const active = item.value === value;

                return (
                    <button
                        key={item.value}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onChange(item.value)}
                        className={
                            'inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ' +
                            (active
                                ? 'bg-primary text-primary-foreground'
                                : 'text-muted-foreground hover:bg-muted hover:text-foreground')
                        }
                    >
                        {item.label}
                        {item.count !== undefined && (
                            <span
                                className={
                                    'rounded-full px-1.5 text-xs tabular-nums ' +
                                    (active
                                        ? 'bg-primary-foreground/15'
                                        : 'bg-muted')
                                }
                            >
                                {item.count}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}
