import { Link } from '@inertiajs/react';
import CarCard from '@/components/public/car-card';
import SectionLabel from '@/components/public/section-label';
import { useReveal } from '@/lib/motion/hooks';
import cars from '@/routes/cars';
import type { CarCard as Card } from '@/types/catalog';

export default function Deals({ cars: deals }: { cars: Card[] }) {
    const ref = useReveal<HTMLElement>();

    if (deals.length === 0) {
        return null;
    }

    return (
        <section
            ref={ref}
            aria-labelledby="penawaran-judul"
            className="mx-auto max-w-screen-2xl px-5 py-24 md:px-10 md:py-32"
        >
            <div
                data-reveal
                className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between"
            >
                <div>
                    <SectionLabel>05 — Penawaran</SectionLabel>
                    <h2
                        id="penawaran-judul"
                        className="mt-6 max-w-[14ch] font-display text-display-lg font-extrabold uppercase"
                    >
                        Penawaran Populer
                    </h2>
                </div>
                <Link
                    href={cars.index.url()}
                    className="w-fit label-spec text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                >
                    Lihat katalog ↗
                </Link>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 md:mt-16 md:gap-6 xl:grid-cols-4">
                {deals.map((car, i) => (
                    <div key={car.id} data-reveal className="flex">
                        <CarCard car={car} index={i + 1} layout="grid" />
                    </div>
                ))}
            </div>
        </section>
    );
}
