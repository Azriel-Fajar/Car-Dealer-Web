import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    ArrowUpRight,
    Check,
    MapPin,
    Plus,
    SlidersHorizontal,
} from 'lucide-react';
import type { KeyboardEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import CarCard from '@/components/public/car-card';
import CarPhoto from '@/components/public/car-photo';
import CompareTray, {
    toggleCompare,
    useCompareTray,
} from '@/components/public/compare-tray';
import CreditSimulator from '@/components/public/credit-simulator';
import type { CreditConfig } from '@/components/public/credit-simulator';
import HotspotViewer from '@/components/public/hotspot-viewer';
import PriceMeter from '@/components/public/price-meter';
import WishlistButton from '@/components/public/wishlist-button';
import SectionLabel from '@/components/public/section-label';
import { Button } from '@/components/ui/button';
import { formatRupiah, formatRupiahShort } from '@/lib/format';
import { prefersReducedMotion } from '@/lib/motion/core';
import { useReveal } from '@/lib/motion/hooks';
import { getLenis } from '@/lib/motion/lenis';
import { cn } from '@/lib/utils';
import { contact } from '@/routes';
import cars from '@/routes/cars';
import type { CarCard as Card, CarDetail } from '@/types/catalog';

type Props = {
    car: CarDetail;
    similar: Card[];
    credit: CreditConfig;
};

const sections = [
    { id: 'ringkasan', label: 'Ringkasan' },
    { id: 'galeri', label: 'Galeri' },
    { id: 'fitur', label: 'Fitur' },
    { id: 'spesifikasi', label: 'Spesifikasi' },
    { id: 'kredit', label: 'Kredit' },
] as const;

type SectionId = (typeof sections)[number]['id'];

const number = new Intl.NumberFormat('id-ID');

function testDriveHref(car: CarDetail): string {
    return contact.url({ query: { car: car.slug, service: 'test_drive' } });
}

function scrollToSection(id: string): void {
    const target = document.getElementById(id);

    if (!target) {
        return;
    }

    const lenis = getLenis();

    // Both paths honour the sections' scroll-mt-32 (header + sub-nav).
    if (lenis) {
        lenis.scrollTo(target);
    } else {
        target.scrollIntoView({
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        });
    }
}

export default function CarShow({ car, similar, credit }: Props) {
    const fullName = `${car.brand.name} ${car.name}`;
    const soldOut = car.status === 'sold_out';
    const heroRef = useReveal<HTMLElement>();
    const bodyRef = useReveal<HTMLDivElement>();

    return (
        <>
            <Head title={fullName} />

            <section
                id="ringkasan"
                ref={heroRef}
                className="relative isolate scroll-mt-32 overflow-hidden"
            >
                <div
                    aria-hidden="true"
                    className="absolute -top-[25vh] -left-[25vw] -z-10 size-[80vw] max-w-[1000px] rounded-full bg-ember/15 blur-[160px]"
                />
                <div className="mx-auto max-w-screen-2xl px-5 pt-28 md:px-10 md:pt-36">
                    <Link
                        href={cars.index.url()}
                        className="inline-flex items-center gap-2 label-spec text-muted-foreground transition-colors hover:text-foreground"
                    >
                        <ArrowLeft className="size-3.5" />
                        Katalog
                    </Link>

                    <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
                        <div className="min-w-0">
                            <div data-reveal>
                                <SectionLabel>
                                    {car.brand.name} · {car.category.name}
                                </SectionLabel>
                            </div>
                            <h1
                                data-reveal
                                className="mt-5 font-display text-display-xl font-extrabold break-words uppercase"
                            >
                                {car.name}
                            </h1>
                            <div
                                data-reveal
                                className="mt-5 flex flex-wrap items-center gap-2"
                            >
                                <span className="font-mono text-sm text-muted-foreground">
                                    {car.year} · {number.format(car.mileage_km)}{' '}
                                    km · {car.transmission.label} ·{' '}
                                    {car.fuel_type.label}
                                </span>
                                {soldOut ? (
                                    <span className="rounded-full border border-ember bg-ember/10 px-3 py-1 label-spec text-ember">
                                        Terjual
                                    </span>
                                ) : (
                                    car.badge && (
                                        <span className="rounded-full border border-foreground/20 px-3 py-1 label-spec">
                                            {car.badge.label}
                                        </span>
                                    )
                                )}
                            </div>
                        </div>

                        <div
                            data-reveal
                            className="flex flex-col gap-4 lg:items-end lg:text-right"
                        >
                            <div>
                                <p className="font-mono text-sm text-ember">
                                    Mulai{' '}
                                    {formatRupiahShort(car.monthly_installment)}{' '}
                                    / bln
                                </p>
                                <p className="mt-1 font-display text-4xl leading-none font-extrabold tabular-nums md:text-5xl">
                                    {formatRupiah(car.base_price)}
                                </p>
                                <p className="mt-2 label-spec text-muted-foreground">
                                    OTR
                                    {car.showroom_city
                                        ? ` · ${car.showroom_city}`
                                        : ''}
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-2 lg:justify-end">
                                {!soldOut && (
                                    <Button
                                        asChild
                                        size="lg"
                                        className="rounded-full px-6 font-semibold"
                                    >
                                        <Link
                                            href={testDriveHref(car)}
                                            data-magnetic
                                        >
                                            Jadwalkan Test Drive
                                            <ArrowUpRight className="size-4" />
                                        </Link>
                                    </Button>
                                )}
                                {car.status === 'published' && (
                                    <Button
                                        asChild
                                        size="lg"
                                        variant="outline"
                                        className="rounded-full bg-transparent px-6"
                                    >
                                        <Link
                                            href={cars.configure.url(car.slug)}
                                        >
                                            <SlidersHorizontal className="size-4" />
                                            Konfigurasi
                                        </Link>
                                    </Button>
                                )}
                                <CompareToggle car={car} />
                                <WishlistButton
                                    carId={car.id}
                                    slug={car.slug}
                                />
                            </div>
                        </div>
                    </div>

                    <div data-reveal="clip" className="mt-10 md:mt-14">
                        <CarPhoto
                            src={car.cover_url ?? car.images[0]?.url ?? null}
                            alt={fullName}
                            index={1}
                            brand={car.brand.name}
                            priority
                            className="aspect-4/3 rounded-lg md:aspect-21/9"
                        />
                    </div>
                </div>
            </section>

            <SubNav />

            <div ref={bodyRef}>
                <StatsBand car={car} />

                <section
                    id="galeri"
                    aria-label="Galeri"
                    className="mx-auto max-w-screen-2xl scroll-mt-32 px-5 py-20 md:px-10 md:py-28"
                >
                    <Gallery car={car} />
                </section>

                <section
                    id="fitur"
                    className="mx-auto max-w-screen-2xl scroll-mt-32 px-5 py-20 md:px-10 md:py-28"
                >
                    <div data-reveal>
                        <SectionLabel>02 — Fitur</SectionLabel>
                    </div>
                    <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-end">
                        <h2
                            data-reveal
                            className="font-display text-display-lg font-extrabold uppercase"
                        >
                            Lihat lebih dekat
                        </h2>
                        {car.description && (
                            <p
                                data-reveal
                                className="max-w-prose text-base leading-relaxed whitespace-pre-line text-muted-foreground"
                            >
                                {car.description}
                            </p>
                        )}
                    </div>

                    {car.hotspots.length > 0 && car.cover_url && (
                        <div data-reveal className="mt-12">
                            <HotspotViewer
                                src={car.cover_url}
                                alt={`Fitur ${fullName}`}
                                hotspots={car.hotspots}
                            />
                        </div>
                    )}

                    {car.colors.length > 0 && (
                        <div data-reveal className="mt-16">
                            <ColorStrip car={car} />
                        </div>
                    )}
                </section>

                <section
                    id="spesifikasi"
                    className="mx-auto max-w-screen-2xl scroll-mt-32 px-5 py-20 md:px-10 md:py-28"
                >
                    <div data-reveal>
                        <SectionLabel>03 — Spesifikasi</SectionLabel>
                    </div>
                    <h2
                        data-reveal
                        className="mt-6 font-display text-display-lg font-extrabold uppercase"
                    >
                        Data teknis
                    </h2>
                    <div data-reveal className="mt-10">
                        <SpecTable car={car} />
                    </div>
                </section>

                <section
                    id="kredit"
                    className="mx-auto max-w-screen-2xl scroll-mt-32 px-5 py-20 md:px-10 md:py-28"
                >
                    <div data-reveal>
                        <SectionLabel>04 — Kredit</SectionLabel>
                    </div>
                    <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                        <h2
                            data-reveal
                            className="font-display text-display-lg font-extrabold uppercase"
                        >
                            Simulasi cicilan
                        </h2>
                        <div data-reveal>
                            <PriceMeter rating={car.price_meter} />
                        </div>
                    </div>
                    <div data-reveal className="mt-10">
                        <CreditSimulator
                            price={car.base_price}
                            credit={credit}
                        />
                    </div>
                </section>

                <CtaBand car={car} />

                {similar.length > 0 && (
                    <section className="mx-auto max-w-screen-2xl px-5 pt-20 pb-40 md:px-10 md:pt-28">
                        <div data-reveal>
                            <SectionLabel>05 — Serupa</SectionLabel>
                        </div>
                        <h2
                            data-reveal
                            className="mt-6 font-display text-display-lg font-extrabold uppercase"
                        >
                            Mobil serupa
                        </h2>
                        <ul className="mt-10 grid gap-5 sm:grid-cols-2 md:gap-6 xl:grid-cols-4">
                            {similar.map((item, i) => (
                                <li key={item.id} className="flex">
                                    <CarCard
                                        car={item}
                                        index={i + 1}
                                        layout="grid"
                                    />
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>

            <CompareTray />
        </>
    );
}

function CompareToggle({ car }: { car: CarDetail }) {
    const tray = useCompareTray();
    const selected = tray.some((item) => item.slug === car.slug);

    return (
        <Button
            type="button"
            variant="outline"
            size="lg"
            aria-pressed={selected}
            onClick={() =>
                toggleCompare(
                    { slug: car.slug, name: `${car.brand.name} ${car.name}` },
                    selected,
                )
            }
            className={cn(
                'rounded-full bg-transparent',
                selected && 'border-ember text-ember hover:text-ember',
            )}
        >
            {selected ? (
                <Check className="size-4" />
            ) : (
                <Plus className="size-4" />
            )}
            {selected ? 'Dibandingkan' : 'Bandingkan'}
        </Button>
    );
}

/** Sticky section links; the active one follows the scroll position. */
function SubNav() {
    const [active, setActive] = useState<SectionId>('ringkasan');

    useEffect(() => {
        const targets = sections
            .map((section) => document.getElementById(section.id))
            .filter((element) => element !== null);
        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries.find((entry) => entry.isIntersecting);

                if (visible) {
                    setActive(visible.target.id as SectionId);
                }
            },
            { rootMargin: '-45% 0px -50% 0px' },
        );

        targets.forEach((target) => observer.observe(target));

        return () => observer.disconnect();
    }, []);

    return (
        <nav
            aria-label="Bagian halaman"
            className="sticky top-16 z-30 mt-10 border-y border-border bg-background/85 backdrop-blur-md md:top-20"
        >
            <ul className="mx-auto flex max-w-screen-2xl [scrollbar-width:none] gap-1 overflow-x-auto px-3 md:px-8">
                {sections.map((section, i) => (
                    <li key={section.id} className="shrink-0">
                        <a
                            href={`#${section.id}`}
                            aria-current={
                                active === section.id ? 'location' : undefined
                            }
                            onClick={(event) => {
                                event.preventDefault();
                                scrollToSection(section.id);
                            }}
                            className={cn(
                                'relative flex h-12 items-center gap-2 px-3 text-sm transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset',
                                active === section.id
                                    ? 'text-foreground'
                                    : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            <span className="font-mono text-[0.625rem] text-ember">
                                {String(i).padStart(2, '0')}
                            </span>
                            {section.label}
                            <span
                                aria-hidden="true"
                                className={cn(
                                    'absolute inset-x-3 bottom-0 h-0.5 origin-left bg-ember transition-transform duration-300',
                                    active === section.id
                                        ? 'scale-x-100'
                                        : 'scale-x-0',
                                )}
                            />
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    );
}

function StatsBand({ car }: { car: CarDetail }) {
    const electric = car.fuel_type.value === 'electric' && car.range_km;
    const stats = [
        {
            label: '0–100 km/j',
            value: car.accel_0_100 ? String(Number(car.accel_0_100)) : '—',
            unit: car.accel_0_100 ? 'detik' : '',
        },
        { label: 'Tenaga', value: number.format(car.power_hp), unit: 'hp' },
        electric
            ? {
                  label: 'Jarak tempuh',
                  value: number.format(car.range_km ?? 0),
                  unit: 'km',
              }
            : {
                  label: 'Kecepatan maks',
                  value: number.format(car.top_speed),
                  unit: 'km/j',
              },
    ];

    return (
        <section
            aria-label="Performa"
            className="border-b border-border bg-secondary/30"
        >
            <dl className="mx-auto grid max-w-screen-2xl divide-y divide-border px-5 md:grid-cols-3 md:divide-x md:divide-y-0 md:px-10">
                {stats.map((stat) => (
                    <div
                        key={stat.label}
                        data-reveal
                        className="flex flex-col-reverse gap-3 py-10 md:px-8 md:py-16 md:first:pl-0"
                    >
                        <dt className="label-spec text-muted-foreground">
                            {stat.label}
                        </dt>
                        <dd className="flex items-baseline gap-2">
                            <span className="font-display text-[clamp(4rem,9vw,8.5rem)] leading-[0.85] font-extrabold tabular-nums">
                                {stat.value}
                            </span>
                            {stat.unit && (
                                <span className="font-mono text-sm text-ember">
                                    {stat.unit}
                                </span>
                            )}
                        </dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}

/** Scroll-snap carousel: swipe, arrow buttons, or ←/→ when focused. */
function Gallery({ car }: { car: CarDetail }) {
    const trackRef = useRef<HTMLDivElement>(null);
    const [current, setCurrent] = useState(0);
    const alt = `${car.brand.name} ${car.name}`;
    const total = Math.max(car.images.length, 1);

    const goTo = (index: number) => {
        const track = trackRef.current;
        const slide = track?.children[index] as HTMLElement | undefined;

        if (!track || !slide) {
            return;
        }

        setCurrent(index);
        track.scrollTo({
            left:
                slide.offsetLeft - (track.clientWidth - slide.clientWidth) / 2,
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        });
    };

    const onScroll = () => {
        const track = trackRef.current;

        if (!track) {
            return;
        }

        const center = track.scrollLeft + track.clientWidth / 2;
        let nearest = 0;

        Array.from(track.children).forEach((child, i) => {
            const slide = child as HTMLElement;
            const distance = Math.abs(
                slide.offsetLeft + slide.clientWidth / 2 - center,
            );
            const best = track.children[nearest] as HTMLElement;

            if (
                distance <
                Math.abs(best.offsetLeft + best.clientWidth / 2 - center)
            ) {
                nearest = i;
            }
        });

        setCurrent(nearest);
    };

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'ArrowRight') {
            event.preventDefault();
            goTo(Math.min(current + 1, total - 1));
        } else if (event.key === 'ArrowLeft') {
            event.preventDefault();
            goTo(Math.max(current - 1, 0));
        }
    };

    return (
        <>
            <div className="flex items-end justify-between gap-6">
                <div>
                    <div data-reveal>
                        <SectionLabel>01 — Galeri</SectionLabel>
                    </div>
                    <h2
                        data-reveal
                        className="mt-6 font-display text-display-lg font-extrabold uppercase"
                    >
                        Setiap sudut
                    </h2>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                    <p
                        aria-live="polite"
                        className="font-mono text-sm text-muted-foreground tabular-nums"
                    >
                        <span className="text-foreground">
                            {String(current + 1).padStart(2, '0')}
                        </span>{' '}
                        / {String(total).padStart(2, '0')}
                    </p>
                    {total > 1 && (
                        <div className="hidden gap-2 sm:flex">
                            <GalleryButton
                                label="Foto sebelumnya"
                                disabled={current === 0}
                                onClick={() => goTo(current - 1)}
                            >
                                <ArrowLeft className="size-4" />
                            </GalleryButton>
                            <GalleryButton
                                label="Foto berikutnya"
                                disabled={current === total - 1}
                                onClick={() => goTo(current + 1)}
                            >
                                <ArrowRight className="size-4" />
                            </GalleryButton>
                        </div>
                    )}
                </div>
            </div>

            <div
                ref={trackRef}
                role="region"
                aria-roledescription="carousel"
                aria-label={`Foto ${alt}`}
                tabIndex={0}
                onScroll={onScroll}
                onKeyDown={onKeyDown}
                className="relative -mx-5 mt-10 flex snap-x snap-mandatory [scrollbar-width:none] gap-4 overflow-x-auto px-5 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none md:-mx-10 md:gap-6 md:px-10"
            >
                {car.images.length === 0 ? (
                    <div className="w-full shrink-0 snap-center">
                        <CarPhoto
                            src={null}
                            alt={alt}
                            index={1}
                            brand={car.brand.name}
                            className="rounded-lg"
                        />
                    </div>
                ) : (
                    car.images.map((image, i) => (
                        <div
                            key={image.id}
                            role="group"
                            aria-roledescription="slide"
                            aria-label={`${i + 1} dari ${total}`}
                            className={cn(
                                'shrink-0 snap-center',
                                total > 1 ? 'w-[86%] md:w-[72%]' : 'w-full',
                            )}
                        >
                            <CarPhoto
                                src={image.url}
                                alt={`${alt} — foto ${i + 1}`}
                                index={i + 1}
                                brand={car.brand.name}
                                className="rounded-lg"
                            />
                        </div>
                    ))
                )}
            </div>
        </>
    );
}

function GalleryButton({
    label,
    disabled,
    onClick,
    children,
}: {
    label: string;
    disabled: boolean;
    onClick: () => void;
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            aria-label={label}
            disabled={disabled}
            onClick={onClick}
            className="grid size-11 place-items-center rounded-full border border-border transition-colors hover:border-ember hover:bg-ember hover:text-ember-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-30"
        >
            {children}
        </button>
    );
}

/** Swatches; picking one shows that color's photo, or the cover when it has none. */
function ColorStrip({ car }: { car: CarDetail }) {
    const [selectedId, setSelectedId] = useState(car.colors[0]?.id);
    const selected =
        car.colors.find((color) => color.id === selectedId) ?? car.colors[0];

    return (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-center lg:gap-12">
            <CarPhoto
                key={selected.id}
                src={selected.image_url ?? car.cover_url}
                alt={`${car.brand.name} ${car.name} warna ${selected.name}`}
                brand={car.brand.name}
                className="animate-in rounded-lg duration-500 fade-in"
            />
            <div>
                <p className="label-spec text-muted-foreground">
                    Warna · {car.colors.length} pilihan
                </p>
                <p className="mt-3 font-display text-4xl leading-none font-extrabold uppercase">
                    {selected.name}
                </p>
                <p className="mt-2 font-mono text-sm text-ember">
                    {selected.price_delta > 0
                        ? `+ ${formatRupiah(selected.price_delta)}`
                        : 'Tanpa biaya tambahan'}
                </p>
                <div
                    role="radiogroup"
                    aria-label="Pilih warna"
                    className="mt-6 flex flex-wrap gap-3"
                >
                    {car.colors.map((color) => (
                        <button
                            key={color.id}
                            type="button"
                            role="radio"
                            aria-checked={color.id === selected.id}
                            aria-label={color.name}
                            title={color.name}
                            onClick={() => setSelectedId(color.id)}
                            className={cn(
                                'grid size-12 place-items-center rounded-full border-2 transition-[border-color,transform] focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
                                color.id === selected.id
                                    ? 'scale-105 border-ember'
                                    : 'border-transparent hover:border-foreground/30',
                            )}
                        >
                            <span
                                className="size-9 rounded-full border border-foreground/20"
                                style={{ backgroundColor: color.hex }}
                            />
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}

function SpecTable({ car }: { car: CarDetail }) {
    const rows: [string, string][] = [
        ['Merek', car.brand.name],
        ['Model', car.name],
        ['Tahun', String(car.year)],
        ['Kategori', car.category.name],
        ['Kondisi', car.condition.label],
        ['Kilometer', `${number.format(car.mileage_km)} km`],
        ['Transmisi', car.transmission.label],
        ['Bahan bakar', car.fuel_type.label],
        ['Mesin', car.engine],
        ['Tenaga', `${number.format(car.power_hp)} hp`],
        ['Torsi', `${number.format(car.torque_nm)} Nm`],
        [
            '0–100 km/j',
            car.accel_0_100 ? `${Number(car.accel_0_100)} detik` : '—',
        ],
        ['Kecepatan maks', `${number.format(car.top_speed)} km/j`],
        ...(car.range_km
            ? ([['Jarak tempuh', `${number.format(car.range_km)} km`]] as [
                  string,
                  string,
              ][])
            : []),
        ['Kursi', String(car.seats)],
        ['Stok', car.stock > 0 ? `${car.stock} unit` : 'Habis'],
    ];

    return (
        <dl className="grid border-t border-border md:grid-cols-2 md:gap-x-12">
            {rows.map(([label, value]) => (
                <div
                    key={label}
                    className="flex items-baseline justify-between gap-6 border-b border-border py-4"
                >
                    <dt className="label-spec text-muted-foreground">
                        {label}
                    </dt>
                    <dd className="text-right font-mono text-sm">{value}</dd>
                </div>
            ))}
        </dl>
    );
}

function CtaBand({ car }: { car: CarDetail }) {
    const soldOut = car.status === 'sold_out';

    return (
        <section className="relative isolate overflow-hidden border-y border-border">
            <div
                aria-hidden="true"
                className="absolute -right-[10vw] -bottom-1/2 -z-10 size-[60vw] max-w-[800px] rounded-full bg-ember/20 blur-[140px]"
            />
            <div className="mx-auto grid max-w-screen-2xl gap-10 px-5 py-20 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] md:items-end md:px-10 md:py-28">
                <div>
                    <p data-reveal className="label-spec text-ember">
                        {soldOut ? 'Unit terjual' : 'Rasakan langsung'}
                    </p>
                    <h2
                        data-reveal
                        className="mt-5 font-display text-display-lg font-extrabold uppercase"
                    >
                        {soldOut
                            ? 'Unit ini sudah terjual'
                            : 'Duduk di balik kemudi'}
                    </h2>
                    <div data-reveal className="mt-8 flex flex-wrap gap-3">
                        {soldOut ? (
                            <Button
                                asChild
                                size="lg"
                                variant="outline"
                                className="rounded-full bg-transparent px-6"
                            >
                                <Link
                                    href={cars.index.url({
                                        query: { category: car.category.slug },
                                    })}
                                >
                                    Lihat {car.category.name} lainnya
                                    <ArrowUpRight className="size-4" />
                                </Link>
                            </Button>
                        ) : (
                            <Button
                                asChild
                                size="lg"
                                className="rounded-full px-6 font-semibold"
                            >
                                <Link href={testDriveHref(car)} data-magnetic>
                                    Jadwalkan Test Drive
                                    <ArrowUpRight className="size-4" />
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                {car.showroom && (
                    <address
                        data-reveal
                        className="grid gap-2 border-l border-border pl-6 not-italic"
                    >
                        <p className="flex items-center gap-2 label-spec text-muted-foreground">
                            <MapPin className="size-3.5 text-ember" />
                            Showroom
                        </p>
                        <p className="font-display text-2xl leading-none font-extrabold uppercase">
                            {car.showroom.name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                            {car.showroom.address}, {car.showroom.city}
                        </p>
                        <p className="font-mono text-sm">
                            {car.showroom.phone}
                        </p>
                    </address>
                )}
            </div>
        </section>
    );
}
