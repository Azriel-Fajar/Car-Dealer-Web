import { Search } from 'lucide-react';
import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { formatRupiahShort } from '@/lib/format';
import { cn } from '@/lib/utils';
import type {
    CatalogFacets,
    CatalogFilters as Filters,
    FacetCount,
    Option,
} from '@/types/catalog';

const MILLION = 1_000_000;

type Props = {
    filters: Filters;
    facets: CatalogFacets;
    onChange: (next: Partial<Filters>) => void;
};

function toMillions(value: number | null): string {
    return value === null ? '' : String(Math.round(value / MILLION));
}

function fromMillions(value: string): number | null {
    const digits = value.replace(/\D/g, '');

    return digits === '' ? null : Number(digits) * MILLION;
}

function Group({
    title,
    children,
}: {
    title: string;
    children: React.ReactNode;
}) {
    return (
        <fieldset className="border-t border-border pt-5">
            <legend className="float-left mb-4 w-full label-spec text-muted-foreground">
                {title}
            </legend>
            <div className="clear-both">{children}</div>
        </fieldset>
    );
}

function CheckList({
    items,
    selected,
    onToggle,
}: {
    items: FacetCount[];
    selected: string[];
    onToggle: (slug: string) => void;
}) {
    const id = useId();

    return (
        <ul className="flex flex-col gap-2.5">
            {items.map((item) => {
                const inputId = `${id}-${item.slug}`;

                return (
                    <li key={item.slug} className="flex items-center gap-3">
                        <Checkbox
                            id={inputId}
                            checked={selected.includes(item.slug)}
                            onCheckedChange={() => onToggle(item.slug)}
                            className="data-[state=checked]:border-ember data-[state=checked]:bg-ember data-[state=checked]:text-ember-foreground"
                        />
                        <label
                            htmlFor={inputId}
                            className="flex flex-1 cursor-pointer items-baseline justify-between gap-2 text-sm"
                        >
                            {item.name}
                            <span className="font-mono text-xs text-muted-foreground">
                                {item.count}
                            </span>
                        </label>
                    </li>
                );
            })}
        </ul>
    );
}

function Chips({
    options,
    value,
    onSelect,
}: {
    options: Option[];
    value: string | null;
    onSelect: (value: string | null) => void;
}) {
    return (
        <div className="flex flex-wrap gap-2">
            {options.map((option) => {
                const active = option.value === value;

                return (
                    <button
                        key={option.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSelect(active ? null : option.value)}
                        className={cn(
                            'h-8 rounded-full border px-3.5 text-sm transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
                            active
                                ? 'border-ember bg-ember text-ember-foreground'
                                : 'border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground',
                        )}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}

function toggle(list: string[], slug: string): string[] {
    return list.includes(slug)
        ? list.filter((item) => item !== slug)
        : [...list, slug];
}

export default function CatalogFilters({ filters, facets, onChange }: Props) {
    const id = useId();
    const [syncedQ, setSyncedQ] = useState(filters.q);
    const [syncedMin, setSyncedMin] = useState(filters.price_min);
    const [syncedMax, setSyncedMax] = useState(filters.price_max);
    const [q, setQ] = useState(filters.q ?? '');
    const [min, setMin] = useState(toMillions(filters.price_min));
    const [max, setMax] = useState(toMillions(filters.price_max));

    // Re-sync a text input only when the server echoes a different value for
    // that field (e.g. reset), so unsubmitted drafts survive other filter changes.
    if (syncedQ !== filters.q) {
        setSyncedQ(filters.q);
        setQ(filters.q ?? '');
    }

    if (syncedMin !== filters.price_min) {
        setSyncedMin(filters.price_min);
        setMin(toMillions(filters.price_min));
    }

    if (syncedMax !== filters.price_max) {
        setSyncedMax(filters.price_max);
        setMax(toMillions(filters.price_max));
    }

    const { min: lo, max: hi } = facets.price_bounds;

    return (
        <div className="flex flex-col gap-5">
            <form
                role="search"
                onSubmit={(event) => {
                    event.preventDefault();
                    onChange({ q: q.trim() === '' ? null : q.trim() });
                }}
                className="relative"
            >
                <label htmlFor={`${id}-q`} className="sr-only">
                    Cari mobil
                </label>
                <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                    id={`${id}-q`}
                    type="search"
                    value={q}
                    onChange={(event) => setQ(event.target.value)}
                    placeholder="Cari merek atau model…"
                    maxLength={100}
                    className="h-11 rounded-full pl-10"
                />
            </form>

            {facets.brands.length > 0 && (
                <Group title="Merek">
                    <CheckList
                        items={facets.brands}
                        selected={filters.brand}
                        onToggle={(slug) =>
                            onChange({ brand: toggle(filters.brand, slug) })
                        }
                    />
                </Group>
            )}

            {facets.categories.length > 0 && (
                <Group title="Tipe">
                    <CheckList
                        items={facets.categories}
                        selected={filters.category}
                        onToggle={(slug) =>
                            onChange({
                                category: toggle(filters.category, slug),
                            })
                        }
                    />
                </Group>
            )}

            <Group title="Bahan bakar">
                <Chips
                    options={facets.fuel_types}
                    value={filters.fuel}
                    onSelect={(fuel) => onChange({ fuel })}
                />
            </Group>

            <Group title="Transmisi">
                <Chips
                    options={facets.transmissions}
                    value={filters.transmission}
                    onSelect={(transmission) => onChange({ transmission })}
                />
            </Group>

            <Group title="Harga (juta rupiah)">
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        onChange({
                            price_min: fromMillions(min),
                            price_max: fromMillions(max),
                        });
                    }}
                    className="flex flex-col gap-3"
                >
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label
                                htmlFor={`${id}-min`}
                                className="mb-1.5 block text-xs text-muted-foreground"
                            >
                                Minimum
                            </label>
                            <Input
                                id={`${id}-min`}
                                inputMode="numeric"
                                value={min}
                                onChange={(event) =>
                                    setMin(
                                        event.target.value.replace(/\D/g, ''),
                                    )
                                }
                                placeholder={toMillions(lo) || '0'}
                                className="font-mono"
                            />
                        </div>
                        <div>
                            <label
                                htmlFor={`${id}-max`}
                                className="mb-1.5 block text-xs text-muted-foreground"
                            >
                                Maksimum
                            </label>
                            <Input
                                id={`${id}-max`}
                                inputMode="numeric"
                                value={max}
                                onChange={(event) =>
                                    setMax(
                                        event.target.value.replace(/\D/g, ''),
                                    )
                                }
                                placeholder={toMillions(hi) || '0'}
                                className="font-mono"
                            />
                        </div>
                    </div>
                    {hi > 0 && (
                        <p className="font-mono text-xs text-muted-foreground">
                            {formatRupiahShort(lo)} – {formatRupiahShort(hi)}
                        </p>
                    )}
                    <Button
                        type="submit"
                        variant="outline"
                        className="rounded-full bg-transparent"
                    >
                        Terapkan harga
                    </Button>
                </form>
            </Group>
        </div>
    );
}
