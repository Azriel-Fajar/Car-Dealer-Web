import { Link } from '@inertiajs/react';
import { ArrowUpRight, Check, Plus } from 'lucide-react';
import CarPhoto from '@/components/public/car-photo';
import {
    toggleCompare,
    useCompareTray,
} from '@/components/public/compare-tray';
import PriceMeter from '@/components/public/price-meter';
import WishlistButton from '@/components/public/wishlist-button';
import { formatRupiah, formatRupiahShort } from '@/lib/format';
import { cn } from '@/lib/utils';
import cars from '@/routes/cars';
import type { CarCard as Car } from '@/types/catalog';

const transmissionShort: Record<string, string> = {
    automatic: 'AT',
    manual: 'MT',
    cvt: 'CVT',
    dct: 'DCT',
};

const km = new Intl.NumberFormat('id-ID');

function specs(car: Car): { label: string; value: string }[] {
    const electric = car.fuel_type.value === 'electric';

    return [
        {
            label: '0–100',
            value: car.accel_0_100 ? `${Number(car.accel_0_100)}s` : '—',
        },
        { label: 'Power', value: `${car.power_hp} hp` },
        electric
            ? {
                  label: 'Range',
                  value: car.range_km ? `${km.format(car.range_km)} km` : '—',
              }
            : { label: 'Engine', value: car.engine },
    ];
}

export function carHref(car: Pick<Car, 'slug'>): string {
    return cars.show.url(car);
}

export default function CarCard({
    car,
    index,
    layout,
}: {
    car: Car;
    index: number;
    layout: 'grid' | 'list';
}) {
    const tray = useCompareTray();
    const selected = tray.some((item) => item.slug === car.slug);
    const list = layout === 'list';
    const number = String(index).padStart(2, '0');
    const href = carHref(car);

    return (
        <article
            data-cursor="view"
            className={cn(
                'group relative flex w-full overflow-hidden rounded-lg border border-border bg-card transition-colors hover:border-foreground/25',
                list ? 'flex-col md:flex-row' : 'flex-col',
            )}
        >
            <div
                className={cn(
                    'relative block overflow-hidden',
                    list && 'md:w-[42%] md:shrink-0',
                )}
            >
                <CarPhoto
                    src={car.cover_url}
                    alt={`${car.brand.name} ${car.name}`}
                    index={index}
                    brand={car.brand.name}
                    className={cn(
                        'transition-transform duration-700 ease-out group-hover:scale-[1.03]',
                        list && 'md:aspect-auto md:h-full md:min-h-64',
                    )}
                />
                <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4">
                    <span className="label-spec text-ember">{number}</span>
                    {car.badge && (
                        <span className="rounded-full border border-foreground/20 bg-background/60 px-2.5 py-1 label-spec backdrop-blur">
                            {car.badge.label}
                        </span>
                    )}
                </div>
                <WishlistButton
                    carId={car.id}
                    slug={car.slug}
                    className="absolute right-3 bottom-3"
                />
            </div>

            <div
                className={cn(
                    'flex flex-1 flex-col gap-5 p-5',
                    list && 'md:p-7',
                )}
            >
                <div>
                    <p className="font-mono text-xs text-muted-foreground">
                        {car.year} · {km.format(car.mileage_km)} km ·{' '}
                        {transmissionShort[car.transmission.value] ??
                            car.transmission.label}
                    </p>
                    <h3 className="mt-2 font-display text-2xl leading-none font-extrabold uppercase md:text-3xl">
                        <Link
                            href={href}
                            className="rounded-sm after:absolute after:inset-0 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                        >
                            <span className="block label-spec font-normal text-muted-foreground normal-case">
                                {car.brand.name}
                            </span>
                            {car.name}
                        </Link>
                    </h3>
                </div>

                <dl className="grid grid-cols-3 divide-x divide-border border-y border-border">
                    {specs(car).map((spec) => (
                        <div
                            key={spec.label}
                            className="min-w-0 px-3 py-3 first:pl-0"
                        >
                            <dt className="label-spec text-muted-foreground">
                                {spec.label}
                            </dt>
                            <dd className="mt-1 truncate font-mono text-sm">
                                {spec.value}
                            </dd>
                        </div>
                    ))}
                </dl>

                <div className="mt-auto flex flex-col gap-4">
                    {car.price_meter ? (
                        <PriceMeter rating={car.price_meter} />
                    ) : (
                        <div aria-hidden="true" className="h-4" />
                    )}

                    <div className="flex items-end justify-between gap-4">
                        <div className="min-w-0">
                            <p className="font-mono text-sm text-ember">
                                {formatRupiahShort(car.monthly_installment)} /
                                bln
                            </p>
                            <p className="mt-1 font-display text-2xl leading-none font-extrabold md:text-3xl">
                                {formatRupiah(car.base_price)}
                            </p>
                            <p className="mt-1.5 label-spec text-muted-foreground">
                                OTR
                                {car.showroom_city
                                    ? ` · ${car.showroom_city}`
                                    : ''}
                            </p>
                        </div>
                        <span
                            aria-hidden="true"
                            className="grid size-11 shrink-0 place-items-center rounded-full border border-border transition-colors group-hover:border-ember group-hover:bg-ember group-hover:text-ember-foreground"
                        >
                            <ArrowUpRight className="size-5 transition-transform duration-300 group-hover:rotate-45" />
                        </span>
                    </div>

                    <button
                        type="button"
                        aria-pressed={selected}
                        aria-label={`Bandingkan ${car.brand.name} ${car.name}`}
                        onClick={() =>
                            toggleCompare(
                                {
                                    slug: car.slug,
                                    name: `${car.brand.name} ${car.name}`,
                                },
                                selected,
                            )
                        }
                        className={cn(
                            'relative z-10 flex h-10 items-center justify-center gap-2 rounded-full border label-spec transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
                            selected
                                ? 'border-ember bg-ember/10 text-ember'
                                : 'border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground',
                        )}
                    >
                        {selected ? (
                            <Check className="size-3.5" />
                        ) : (
                            <Plus className="size-3.5" />
                        )}
                        {selected ? 'Dibandingkan' : 'Bandingkan'}
                    </button>
                </div>
            </div>
        </article>
    );
}
