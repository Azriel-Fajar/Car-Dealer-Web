import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import cars from '@/routes/cars';
import type { BrandSummary } from '@/types/catalog';

/** Items per loop half, so the row is always wider than a 1920 px screen. */
const MIN_ITEMS = 10;

/**
 * CSS loop over two identical halves (translateX −50 %). Pauses on hover and
 * keyboard focus; under reduced motion it becomes a static, wrapped list of
 * the unique brands.
 */
export default function BrandMarquee({ brands }: { brands: BrandSummary[] }) {
    if (brands.length === 0) {
        return null;
    }

    const copies = Math.ceil(MIN_ITEMS / brands.length);
    const row = Array.from({ length: copies }, () => brands).flat();

    return (
        <section
            aria-label="Merek tersedia"
            className="group overflow-hidden border-y border-border py-6 md:py-8"
        >
            <div className="flex w-max animate-marquee group-focus-within:[animation-play-state:paused] group-hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:animate-none">
                {[0, 1].map((half) => (
                    <ul
                        key={half}
                        aria-hidden={half === 1 ? true : undefined}
                        className={cn(
                            'flex shrink-0 items-center',
                            half === 0
                                ? 'motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center'
                                : 'motion-reduce:hidden',
                        )}
                    >
                        {row.map((brand, i) => {
                            const duplicate = half === 1 || i >= brands.length;

                            return (
                                <li
                                    key={`${brand.slug}-${i}`}
                                    aria-hidden={
                                        half === 0 && duplicate
                                            ? true
                                            : undefined
                                    }
                                    className={cn(
                                        'flex items-center',
                                        half === 0 &&
                                            duplicate &&
                                            'motion-reduce:hidden',
                                    )}
                                >
                                    <Link
                                        href={cars.index.url({
                                            query: { brand: brand.slug },
                                        })}
                                        tabIndex={duplicate ? -1 : undefined}
                                        className="flex h-14 items-center px-6 font-display text-3xl leading-none font-extrabold tracking-[0.04em] text-foreground/30 uppercase transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none md:h-20 md:px-10 md:text-5xl"
                                    >
                                        {brand.logo_url ? (
                                            <img
                                                src={brand.logo_url}
                                                alt={brand.name}
                                                width={160}
                                                height={48}
                                                loading="lazy"
                                                decoding="async"
                                                className="h-8 w-auto opacity-60 brightness-0 invert transition-opacity hover:opacity-100 md:h-12"
                                            />
                                        ) : (
                                            brand.name
                                        )}
                                    </Link>
                                    <span
                                        aria-hidden="true"
                                        className="size-1.5 shrink-0 rotate-45 bg-ember/60"
                                    />
                                </li>
                            );
                        })}
                    </ul>
                ))}
            </div>
        </section>
    );
}
