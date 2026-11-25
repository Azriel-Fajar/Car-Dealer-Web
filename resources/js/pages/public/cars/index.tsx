import { Head, Link, router } from '@inertiajs/react';
import {
    ChevronLeft,
    ChevronRight,
    LayoutGrid,
    List,
    SlidersHorizontal,
} from 'lucide-react';
import { useRef, useState } from 'react';
import CarCard from '@/components/public/car-card';
import CatalogFilters from '@/components/public/catalog-filters';
import CompareTray from '@/components/public/compare-tray';
import SectionLabel from '@/components/public/section-label';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Sheet,
    SheetContent,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { useReveal } from '@/lib/motion/hooks';
import { getLenis } from '@/lib/motion/lenis';
import { cleanQuery } from '@/lib/query';
import { cn } from '@/lib/utils';
import cars from '@/routes/cars';
import type { Paginated } from '@/types';
import type {
    CarCard as Car,
    CatalogFacets,
    CatalogFilters as Filters,
    CatalogSort,
} from '@/types/catalog';

type Props = {
    cars: Paginated<Car>;
    filters: Filters;
    facets: CatalogFacets;
};

const sorts: { value: CatalogSort; label: string }[] = [
    { value: 'latest', label: 'Terbaru' },
    { value: 'price_asc', label: 'Harga terendah' },
    { value: 'price_desc', label: 'Harga tertinggi' },
    { value: 'year_desc', label: 'Tahun terbaru' },
];

const visitOptions = {
    preserveState: true,
    preserveScroll: true,
    only: ['cars', 'filters'],
};

function toQuery(filters: Filters) {
    return cleanQuery({
        q: filters.q,
        brand: filters.brand.join(','),
        category: filters.category.join(','),
        fuel: filters.fuel,
        transmission: filters.transmission,
        price_min: filters.price_min,
        price_max: filters.price_max,
        sort: filters.sort === 'latest' ? null : filters.sort,
        view: filters.view === 'grid' ? null : filters.view,
    });
}

function activeCount(filters: Filters): number {
    return (
        filters.brand.length +
        filters.category.length +
        [
            filters.q,
            filters.fuel,
            filters.transmission,
            filters.price_min,
            filters.price_max,
        ].filter((value) => value !== null).length
    );
}

export default function CarsIndex({ cars: page, filters, facets }: Props) {
    const [sheetOpen, setSheetOpen] = useState(false);
    const resultsRef = useRef<HTMLElement>(null);
    const headerRef = useReveal<HTMLElement>();
    const active = activeCount(filters);

    const visit = (next: Partial<Filters>) => {
        router.get(
            cars.index.url(),
            toQuery({ ...filters, ...next }),
            visitOptions,
        );
    };

    const goToPage = (url: string) => {
        router.get(
            url,
            {},
            {
                ...visitOptions,
                onSuccess: () => {
                    const target = resultsRef.current;

                    if (!target) {
                        return;
                    }

                    const lenis = getLenis();

                    if (lenis) {
                        lenis.scrollTo(target, { offset: -96 });
                    } else {
                        target.scrollIntoView({ block: 'start' });
                    }
                },
            },
        );
    };

    const filterPanel = (
        <CatalogFilters filters={filters} facets={facets} onChange={visit} />
    );

    const prev = page.links[0]?.url ?? null;
    const next = page.links[page.links.length - 1]?.url ?? null;

    return (
        <>
            <Head title="Mobil" />

            <section
                ref={headerRef}
                className="relative isolate overflow-hidden"
            >
                <div
                    aria-hidden="true"
                    className="absolute -top-[30vh] -right-[20vw] -z-10 size-[70vw] max-w-[900px] rounded-full bg-ember/15 blur-[140px]"
                />
                <div className="mx-auto max-w-screen-2xl px-5 pt-32 pb-10 md:px-10 md:pt-40 md:pb-14">
                    <div data-reveal>
                        <SectionLabel>Katalog</SectionLabel>
                    </div>
                    <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                        <h1
                            data-reveal
                            className="max-w-[12ch] font-display text-display-lg font-extrabold uppercase"
                        >
                            Semua Mobil
                        </h1>
                        <p
                            data-reveal
                            className="max-w-sm text-base leading-relaxed text-muted-foreground"
                        >
                            Unit terkurasi dengan harga OTR transparan dan
                            simulasi cicilan mulai dari DP 20%.
                        </p>
                    </div>
                </div>
            </section>

            <div className="mx-auto max-w-screen-2xl px-5 pb-40 md:px-10">
                <div className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12">
                    <aside aria-label="Filter" className="hidden lg:block">
                        <div className="sticky top-28">
                            <FilterHeading
                                active={active}
                                resetHref={cars.index.url()}
                            />
                            <div className="mt-5">{filterPanel}</div>
                        </div>
                    </aside>

                    <section
                        ref={resultsRef}
                        aria-label="Hasil"
                        className="min-w-0 scroll-mt-24"
                    >
                        <div className="flex flex-wrap items-center gap-3 border-y border-border py-3">
                            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                                <SheetTrigger asChild>
                                    <Button
                                        variant="outline"
                                        className="rounded-full bg-transparent lg:hidden"
                                    >
                                        <SlidersHorizontal className="size-4" />
                                        Filter
                                        {active > 0 && (
                                            <span className="grid size-5 place-items-center rounded-full bg-ember font-mono text-[0.625rem] text-ember-foreground">
                                                {active}
                                            </span>
                                        )}
                                    </Button>
                                </SheetTrigger>
                                <SheetContent
                                    side="left"
                                    aria-describedby={undefined}
                                    className="surface-public dark w-full gap-0 overflow-y-auto border-border bg-background p-5 text-foreground sm:max-w-sm"
                                >
                                    <SheetTitle className="sr-only">
                                        Filter mobil
                                    </SheetTitle>
                                    <div className="pr-10">
                                        <FilterHeading
                                            active={active}
                                            resetHref={cars.index.url()}
                                        />
                                    </div>
                                    <div className="mt-5">{filterPanel}</div>
                                    <Button
                                        className="sticky bottom-0 mt-8 rounded-full font-semibold"
                                        onClick={() => setSheetOpen(false)}
                                    >
                                        Lihat {page.total} mobil
                                    </Button>
                                </SheetContent>
                            </Sheet>

                            <p className="label-spec text-muted-foreground">
                                <span className="text-foreground">
                                    {page.total}
                                </span>{' '}
                                mobil
                            </p>

                            <div className="ml-auto flex items-center gap-2">
                                <Select
                                    value={filters.sort}
                                    onValueChange={(sort) =>
                                        visit({ sort: sort as CatalogSort })
                                    }
                                >
                                    <SelectTrigger
                                        aria-label="Urutkan"
                                        className="h-9 w-[10.5rem] rounded-full"
                                    >
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="dark">
                                        {sorts.map((sort) => (
                                            <SelectItem
                                                key={sort.value}
                                                value={sort.value}
                                            >
                                                {sort.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                <div
                                    role="group"
                                    aria-label="Tampilan"
                                    className="hidden rounded-full border border-border p-0.5 sm:flex"
                                >
                                    {(
                                        [
                                            ['grid', 'Grid', LayoutGrid],
                                            ['list', 'Daftar', List],
                                        ] as const
                                    ).map(([value, label, Icon]) => (
                                        <button
                                            key={value}
                                            type="button"
                                            aria-label={label}
                                            aria-pressed={
                                                filters.view === value
                                            }
                                            onClick={() =>
                                                visit({ view: value })
                                            }
                                            className={cn(
                                                'grid size-8 place-items-center rounded-full transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
                                                filters.view === value
                                                    ? 'bg-foreground text-background'
                                                    : 'text-muted-foreground hover:text-foreground',
                                            )}
                                        >
                                            <Icon className="size-4" />
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {page.data.length === 0 ? (
                            <EmptyState resetHref={cars.index.url()} />
                        ) : (
                            <ul
                                className={cn(
                                    'mt-8 grid gap-5 md:gap-6',
                                    filters.view === 'list'
                                        ? 'grid-cols-1'
                                        : 'sm:grid-cols-2 2xl:grid-cols-3',
                                )}
                            >
                                {page.data.map((car, i) => (
                                    <li key={car.id} className="flex">
                                        <CarCard
                                            car={car}
                                            index={(page.from ?? 1) + i}
                                            layout={filters.view}
                                        />
                                    </li>
                                ))}
                            </ul>
                        )}

                        {page.last_page > 1 && (
                            <nav
                                aria-label="Paginasi"
                                className="mt-12 flex items-center justify-between gap-4 border-t border-border pt-6"
                            >
                                <PageButton
                                    url={prev}
                                    onVisit={goToPage}
                                    label="Sebelumnya"
                                >
                                    <ChevronLeft className="size-4" />
                                </PageButton>
                                <ol className="flex flex-wrap items-center justify-center gap-1">
                                    {page.links.slice(1, -1).map((link, i) => (
                                        <li key={`${link.label}-${i}`}>
                                            {link.url === null ? (
                                                <span className="px-2 font-mono text-sm text-muted-foreground">
                                                    {link.label}
                                                </span>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        goToPage(link.url!)
                                                    }
                                                    aria-current={
                                                        link.active
                                                            ? 'page'
                                                            : undefined
                                                    }
                                                    className={cn(
                                                        'grid size-10 place-items-center rounded-full font-mono text-sm transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
                                                        link.active
                                                            ? 'bg-ember text-ember-foreground'
                                                            : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                                                    )}
                                                >
                                                    {link.label}
                                                </button>
                                            )}
                                        </li>
                                    ))}
                                </ol>
                                <PageButton
                                    url={next}
                                    onVisit={goToPage}
                                    label="Berikutnya"
                                >
                                    <ChevronRight className="size-4" />
                                </PageButton>
                            </nav>
                        )}
                    </section>
                </div>
            </div>

            <CompareTray />
        </>
    );
}

function FilterHeading({
    active,
    resetHref,
}: {
    active: number;
    resetHref: string;
}) {
    return (
        <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-2xl leading-none font-extrabold uppercase">
                Filter
            </h2>
            {active > 0 && (
                <Link
                    href={resetHref}
                    preserveState
                    preserveScroll
                    only={['cars', 'filters']}
                    className="label-spec text-ember underline-offset-4 hover:underline"
                >
                    Reset ({active})
                </Link>
            )}
        </div>
    );
}

function EmptyState({ resetHref }: { resetHref: string }) {
    return (
        <div className="relative isolate mt-8 overflow-hidden rounded-lg border border-dashed border-border px-6 py-20 text-center md:py-28">
            <div
                aria-hidden="true"
                className="absolute inset-x-0 top-1/2 -z-10 mx-auto size-72 -translate-y-1/2 rounded-full bg-ember/10 blur-[100px]"
            />
            <p className="label-spec text-ember">00 — Hasil</p>
            <h2 className="mx-auto mt-4 max-w-[16ch] font-display text-4xl leading-none font-extrabold uppercase md:text-5xl">
                Tidak ada mobil yang cocok
            </h2>
            <p className="mx-auto mt-4 max-w-sm text-muted-foreground">
                Coba longgarkan filter atau kata kunci pencarian Anda.
            </p>
            <Button asChild className="mt-8 rounded-full px-6 font-semibold">
                <Link
                    href={resetHref}
                    preserveState
                    preserveScroll
                    only={['cars', 'filters']}
                >
                    Reset filter
                </Link>
            </Button>
        </div>
    );
}

function PageButton({
    url,
    onVisit,
    label,
    children,
}: {
    url: string | null;
    onVisit: (url: string) => void;
    label: string;
    children: React.ReactNode;
}) {
    return (
        <Button
            type="button"
            variant="outline"
            aria-label={label}
            disabled={url === null}
            onClick={() => url && onVisit(url)}
            className="rounded-full bg-transparent"
        >
            {label === 'Sebelumnya' && children}
            <span className="hidden sm:inline">{label}</span>
            {label === 'Berikutnya' && children}
        </Button>
    );
}
