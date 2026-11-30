import { Link } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import { useRef } from 'react';
import CarCard from '@/components/public/car-card';
import SectionLabel from '@/components/public/section-label';
import { DESKTOP_QUERY, gsap } from '@/lib/motion/core';
import { useGsapContext } from '@/lib/motion/hooks';
import cars from '@/routes/cars';
import type { CarCard as Card } from '@/types/catalog';

const slide =
    'w-[84vw] shrink-0 snap-start sm:w-[62vw] md:w-[min(80vw,720px)] lg:w-[min(64vw,880px)]';

/**
 * Pinned horizontal scroll from 1024 px with motion allowed; below that (or
 * with reduced motion) a native swipe carousel with scroll snap.
 */
export default function Featured({ cars: featured }: { cars: Card[] }) {
    const viewportRef = useRef<HTMLDivElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);

    const section = useGsapContext<HTMLElement>(({ mm }) => {
        mm.add(
            `${DESKTOP_QUERY} and (prefers-reduced-motion: no-preference)`,
            () => {
                const viewport = viewportRef.current;
                const track = trackRef.current;

                if (!section.current || !viewport || !track) {
                    return;
                }

                const distance = () =>
                    Math.max(0, track.scrollWidth - viewport.clientWidth);

                viewport.scrollLeft = 0;
                gsap.set(viewport, { overflow: 'hidden' });
                gsap.to(track, {
                    x: () => -distance(),
                    ease: 'none',
                    scrollTrigger: {
                        trigger: section.current,
                        start: 'top top',
                        end: () => `+=${distance()}`,
                        pin: true,
                        scrub: 1,
                        invalidateOnRefresh: true,
                    },
                });
            },
        );
    });

    if (featured.length === 0) {
        return null;
    }

    return (
        <section
            ref={section}
            id="sorotan"
            aria-labelledby="sorotan-judul"
            className="bg-background lg:flex lg:min-h-svh lg:flex-col lg:justify-center"
        >
            <div className="mx-auto w-full max-w-screen-2xl px-5 py-20 md:px-10 lg:pt-24 lg:pb-8">
                <div className="flex items-end justify-between gap-6">
                    <div>
                        <SectionLabel>02 — Sorotan</SectionLabel>
                        <h2
                            id="sorotan-judul"
                            className="mt-6 font-display text-display-lg font-extrabold uppercase"
                        >
                            Sorotan Minggu Ini
                        </h2>
                    </div>
                    <p
                        aria-hidden="true"
                        className="shrink-0 label-spec text-muted-foreground lg:hidden"
                    >
                        Geser →
                    </p>
                </div>

                <div
                    ref={viewportRef}
                    className="mt-10 snap-x snap-mandatory overflow-x-auto overscroll-x-contain pb-4 lg:mt-8"
                >
                    <div ref={trackRef} className="flex w-max gap-4 md:gap-6">
                        {featured.map((car, i) => (
                            <div key={car.id} className={slide}>
                                <CarCard
                                    car={car}
                                    index={i + 1}
                                    layout="list"
                                />
                            </div>
                        ))}
                        <Link
                            href={cars.index.url()}
                            className="group flex w-[60vw] shrink-0 snap-start flex-col justify-between rounded-lg border border-border p-6 transition-colors hover:border-ember sm:w-[40vw] md:w-72 md:p-8"
                        >
                            <span className="label-spec text-muted-foreground">
                                Katalog lengkap
                            </span>
                            <span className="flex items-end justify-between gap-4">
                                <span className="font-display text-4xl leading-none font-extrabold uppercase md:text-5xl">
                                    Lihat Semua Unit
                                </span>
                                <span
                                    aria-hidden="true"
                                    className="grid size-12 shrink-0 place-items-center rounded-full border border-border transition-colors group-hover:border-ember group-hover:bg-ember group-hover:text-ember-foreground"
                                >
                                    <ArrowUpRight className="size-5" />
                                </span>
                            </span>
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}
