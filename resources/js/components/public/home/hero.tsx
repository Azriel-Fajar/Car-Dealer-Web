import { Link } from '@inertiajs/react';
import { useRef } from 'react';
import SectionLabel from '@/components/public/section-label';
import { Button } from '@/components/ui/button';
import {
    PRELOADER_EXIT,
    shouldPreload,
} from '@/components/public/home/preloader';
import { useGsapContext } from '@/lib/motion/hooks';
import { parallax } from '@/lib/motion/parallax';
import { revealFadeUp } from '@/lib/motion/reveal';
import { splitLines } from '@/lib/motion/split-lines';
import cars from '@/routes/cars';

/** Fase 1 hero composition; the intro waits while the preloader leaves. */
export default function Hero() {
    const titleRef = useRef<HTMLHeadingElement>(null);
    const backdropRef = useRef<HTMLDivElement>(null);

    const root = useGsapContext<HTMLElement>(() => {
        // Runs after the preloader's layout effect, before it marks the session.
        const delay = shouldPreload() ? PRELOADER_EXIT : 0;

        if (titleRef.current) {
            splitLines(titleRef.current, { delay });
        }

        if (backdropRef.current) {
            parallax(backdropRef.current);
        }

        revealFadeUp('[data-hero-fade]', { stagger: 0.12, delay });
    });

    return (
        <section
            ref={root}
            className="relative isolate flex min-h-svh items-end overflow-hidden"
        >
            <div aria-hidden="true" className="absolute inset-0 -z-10">
                <div
                    ref={backdropRef}
                    className="absolute inset-x-0 top-0 h-[120%]"
                >
                    <div className="absolute inset-0 bg-linear-to-b from-card via-background to-background" />
                    <div className="absolute -top-[20vh] -right-[25vw] size-[90vw] max-w-[1100px] rounded-full bg-ember/25 blur-[140px] md:-right-[10vw] md:size-[60vw]" />
                    <div className="absolute bottom-[32%] -left-[20vw] size-[50vw] rounded-full bg-ember/10 blur-[120px]" />
                    <div className="absolute inset-x-0 bottom-[35%] h-px bg-linear-to-r from-transparent via-ember/50 to-transparent" />
                </div>
                <div className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-background to-transparent" />
            </div>

            <div className="mx-auto w-full max-w-screen-2xl px-5 pt-32 pb-16 md:px-10 md:pb-24">
                <div data-hero-fade>
                    <SectionLabel>01 — Pemecut Motors</SectionLabel>
                </div>
                <h1
                    ref={titleRef}
                    className="mt-6 max-w-[12ch] font-display text-display-xl font-extrabold text-balance uppercase"
                >
                    Temukan Mobil Impianmu
                </h1>
                <div
                    data-hero-fade
                    className="mt-10 flex flex-col gap-8 md:flex-row md:items-end md:justify-between"
                >
                    <p className="max-w-md text-base leading-relaxed text-muted-foreground md:text-lg">
                        Mobil baru &amp; bekas terkurasi, simulasi kredit
                        transparan, dan test drive tanpa ribet.
                    </p>
                    <Button
                        asChild
                        size="lg"
                        data-magnetic
                        className="h-12 w-fit rounded-full px-7 text-base font-semibold"
                    >
                        <Link href={cars.index.url()}>
                            Cari Mobil Impianmu ↗
                        </Link>
                    </Button>
                </div>
            </div>
        </section>
    );
}
