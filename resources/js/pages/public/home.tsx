import { Head } from '@inertiajs/react';
import { useRef } from 'react';
import CompareTray from '@/components/public/compare-tray';
import BrandMarquee from '@/components/public/home/brand-marquee';
import Deals from '@/components/public/home/deals';
import Featured from '@/components/public/home/featured';
import Hero from '@/components/public/home/hero';
import Preloader from '@/components/public/home/preloader';
import Services from '@/components/public/home/services';
import SplitCta from '@/components/public/home/split-cta';
import Stats from '@/components/public/home/stats';
import Testimonials from '@/components/public/home/testimonials';
import SectionLabel from '@/components/public/section-label';
import { useGsapContext } from '@/lib/motion/hooks';
import { scrubWords } from '@/lib/motion/scrub-words';
import type { BrandSummary, CarCard as Card, HomeStats } from '@/types/catalog';

type Props = {
    featured: Card[];
    deals: Card[];
    brands: BrandSummary[];
    stats: HomeStats;
};

function Statement() {
    const textRef = useRef<HTMLParagraphElement>(null);

    const root = useGsapContext<HTMLElement>(() => {
        if (textRef.current) {
            scrubWords(textRef.current);
        }
    });

    return (
        <section
            ref={root}
            aria-label="Filosofi"
            className="mx-auto max-w-screen-2xl px-5 py-28 md:px-10 md:py-44"
        >
            <SectionLabel>Cara kami bekerja</SectionLabel>
            <p
                ref={textRef}
                className="mt-8 max-w-[22ch] font-display text-display-lg font-extrabold text-balance uppercase"
            >
                Setiap unit kami pilih dengan teliti, supaya Anda cukup
                memikirkan satu hal: ke mana perjalanan berikutnya.
            </p>
        </section>
    );
}

export default function Home({ featured, deals, brands, stats }: Props) {
    return (
        <>
            <Head title="Beranda" />
            <Preloader />
            <Hero />
            <BrandMarquee brands={brands} />
            <Statement />
            <Featured cars={featured} />
            <Services />
            <Stats stats={stats} />
            <Deals cars={deals} />
            <Testimonials />
            <SplitCta />
            <CompareTray />
        </>
    );
}
