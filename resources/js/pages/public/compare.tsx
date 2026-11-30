import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowUpRight, Check, X } from 'lucide-react';
import { useEffect } from 'react';
import CarPhoto from '@/components/public/car-photo';
import CompareTray from '@/components/public/compare-tray';
import SectionLabel from '@/components/public/section-label';
import { Button } from '@/components/ui/button';
import {
    addToTray,
    clearTray,
    readTray,
    removeFromTray,
    trayHref,
} from '@/lib/compare-tray';
import { formatRupiah, formatRupiahShort } from '@/lib/format';
import { cn } from '@/lib/utils';
import { compare } from '@/routes';
import cars from '@/routes/cars';
import type { CarDetail } from '@/types/catalog';

type Props = {
    cars: CarDetail[];
};

type Row = {
    label: string;
    /** Numeric value used to find the best car; null = not comparable. */
    value: (car: CarDetail) => number | null;
    display: (car: CarDetail) => string;
    best?: 'min' | 'max';
};

const number = new Intl.NumberFormat('id-ID');

const rows: Row[] = [
    {
        label: 'Harga',
        value: (c) => c.base_price,
        display: (c) => formatRupiah(c.base_price),
        best: 'min',
    },
    {
        label: 'Cicilan mulai',
        value: (c) => c.monthly_installment,
        display: (c) => `${formatRupiahShort(c.monthly_installment)} / bln`,
    },
    {
        label: 'Tahun',
        value: () => null,
        display: (c) => String(c.year),
    },
    {
        label: 'Kondisi',
        value: () => null,
        display: (c) => c.condition.label,
    },
    {
        label: 'Kilometer',
        value: () => null,
        display: (c) => `${number.format(c.mileage_km)} km`,
    },
    {
        label: 'Transmisi',
        value: () => null,
        display: (c) => c.transmission.label,
    },
    {
        label: 'Bahan bakar',
        value: () => null,
        display: (c) => c.fuel_type.label,
    },
    {
        label: 'Mesin',
        value: () => null,
        display: (c) => c.engine,
    },
    {
        label: 'Tenaga',
        value: (c) => c.power_hp,
        display: (c) => `${number.format(c.power_hp)} hp`,
        best: 'max',
    },
    {
        label: 'Torsi',
        value: (c) => c.torque_nm,
        display: (c) => `${number.format(c.torque_nm)} Nm`,
        best: 'max',
    },
    {
        label: '0–100 km/j',
        value: (c) => (c.accel_0_100 ? Number(c.accel_0_100) : null),
        display: (c) =>
            c.accel_0_100 ? `${Number(c.accel_0_100)} detik` : '—',
        best: 'min',
    },
    {
        label: 'Kecepatan maks',
        value: (c) => c.top_speed,
        display: (c) => `${number.format(c.top_speed)} km/j`,
        best: 'max',
    },
    {
        label: 'Jarak tempuh',
        value: (c) => c.range_km,
        display: (c) => (c.range_km ? `${number.format(c.range_km)} km` : '—'),
        best: 'max',
    },
    {
        label: 'Kursi',
        value: () => null,
        display: (c) => String(c.seats),
    },
];

/** Indexes of the winning cars for a row; empty when there is nothing to rank. */
function bestIndexes(row: Row, list: CarDetail[]): number[] {
    if (!row.best || list.length < 2) {
        return [];
    }

    const values = list.map((car) => row.value(car));
    const present = values.filter((v): v is number => v !== null && v > 0);

    if (present.length === 0 || new Set(present).size === 1) {
        return [];
    }

    const target =
        row.best === 'min' ? Math.min(...present) : Math.max(...present);

    return values.flatMap((v, i) => (v === target ? [i] : []));
}

export default function Compare({ cars: list }: Props) {
    const { url } = usePage();
    const hasParam = new URL(url, 'http://localhost').searchParams.has('cars');

    useEffect(() => {
        // Opened without a list (header link): show the tray's cars instead.
        if (!hasParam) {
            const tray = readTray();

            if (tray.length > 0) {
                router.get(
                    trayHref(tray),
                    {},
                    { replace: true, preserveScroll: true },
                );
            }

            return;
        }

        // A link with a list is the source of truth: mirror it into the tray,
        // even when empty, so stale or unpublished entries are pruned.
        clearTray();
        list.forEach((car) =>
            addToTray({
                slug: car.slug,
                name: `${car.brand.name} ${car.name}`,
            }),
        );
    }, [list, hasParam]);

    const remove = (slug: string) => {
        removeFromTray(slug);

        const remaining = list.filter((car) => car.slug !== slug);

        router.get(
            compare.url(
                remaining.length > 0
                    ? {
                          query: {
                              cars: remaining.map((c) => c.slug).join(','),
                          },
                      }
                    : undefined,
            ),
            {},
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Bandingkan Mobil" />

            <div className="mx-auto max-w-screen-2xl px-5 pt-28 pb-40 md:px-10 md:pt-36">
                <SectionLabel>Bandingkan</SectionLabel>
                <h1 className="mt-5 font-display text-display-lg font-extrabold uppercase">
                    Bandingkan mobil
                </h1>

                {list.length === 0 ? (
                    <EmptyState />
                ) : (
                    <div className="relative mt-10 [scrollbar-width:thin] overflow-x-auto pb-4">
                        <table
                            className="w-full border-separate border-spacing-0 text-left"
                            style={{ minWidth: `${9 + list.length * 14}rem` }}
                        >
                            <caption className="sr-only">
                                Perbandingan {list.length} mobil
                            </caption>
                            <thead>
                                <tr>
                                    <th
                                        scope="col"
                                        className="sticky left-0 z-10 w-32 min-w-32 bg-background align-bottom md:w-44 md:min-w-44"
                                    >
                                        <span className="sr-only">
                                            Spesifikasi
                                        </span>
                                    </th>
                                    {list.map((car, i) => (
                                        <th
                                            key={car.id}
                                            scope="col"
                                            className="min-w-56 px-2 pb-6 align-top font-normal md:px-3"
                                        >
                                            <ColumnHead
                                                car={car}
                                                index={i + 1}
                                                onRemove={remove}
                                            />
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row) => {
                                    const best = bestIndexes(row, list);

                                    return (
                                        <tr key={row.label}>
                                            <th
                                                scope="row"
                                                className="sticky left-0 z-10 border-t border-border bg-background py-4 pr-3 align-baseline label-spec font-normal text-muted-foreground"
                                            >
                                                {row.label}
                                            </th>
                                            {list.map((car, i) => (
                                                <td
                                                    key={car.id}
                                                    className={cn(
                                                        'border-t border-border px-2 py-4 align-baseline font-mono text-sm md:px-3',
                                                        best.includes(i) &&
                                                            'text-ember',
                                                    )}
                                                >
                                                    <span className="inline-flex items-center gap-1.5">
                                                        {row.display(car)}
                                                        {best.includes(i) && (
                                                            <>
                                                                <Check
                                                                    aria-hidden="true"
                                                                    className="size-3.5"
                                                                />
                                                                <span className="sr-only">
                                                                    (terbaik)
                                                                </span>
                                                            </>
                                                        )}
                                                    </span>
                                                </td>
                                            ))}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <CompareTray />
        </>
    );
}

function ColumnHead({
    car,
    index,
    onRemove,
}: {
    car: CarDetail;
    index: number;
    onRemove: (slug: string) => void;
}) {
    const fullName = `${car.brand.name} ${car.name}`;

    return (
        <div className="relative">
            <CarPhoto
                src={car.cover_url ?? car.images[0]?.url ?? null}
                alt={fullName}
                index={index}
                brand={car.brand.name}
                className="aspect-4/3 rounded-lg"
            />
            <button
                type="button"
                onClick={() => onRemove(car.slug)}
                aria-label={`Hapus ${fullName} dari perbandingan`}
                className="absolute top-2 right-2 grid size-9 place-items-center rounded-full border border-border bg-background/80 backdrop-blur-sm transition-colors hover:border-ember hover:text-ember focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
                <X className="size-4" />
            </button>
            <p className="mt-4 label-spec text-muted-foreground">
                {car.brand.name} · {car.category.name}
            </p>
            <Link
                href={cars.show.url(car.slug)}
                className="mt-1 flex items-start gap-1 font-display text-2xl leading-tight font-extrabold uppercase transition-colors hover:text-ember"
            >
                {car.name}
                <ArrowUpRight className="mt-1 size-4 shrink-0" />
            </Link>
            {car.status === 'sold_out' && (
                <span className="mt-2 inline-block rounded-full border border-ember bg-ember/10 px-3 py-1 label-spec text-ember">
                    Terjual
                </span>
            )}
        </div>
    );
}

function EmptyState() {
    return (
        <div className="mt-12 flex flex-col items-start gap-6 border-y border-border py-16">
            <p className="max-w-prose text-lg text-muted-foreground">
                Belum ada mobil yang dibandingkan. Pilih 2–3 mobil dari katalog
                dengan tombol Bandingkan, lalu lihat selisihnya di sini.
            </p>
            <Button
                asChild
                size="lg"
                className="rounded-full px-6 font-semibold"
            >
                <Link href={cars.index.url()}>
                    Jelajahi katalog
                    <ArrowUpRight className="size-4" />
                </Link>
            </Button>
        </div>
    );
}
