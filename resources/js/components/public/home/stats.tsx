import { useRef } from 'react';
import SectionLabel from '@/components/public/section-label';
import { gsap } from '@/lib/motion/core';
import { useGsapContext } from '@/lib/motion/hooks';
import { revealFadeUp } from '@/lib/motion/reveal';
import type { HomeStats } from '@/types/catalog';

const number = new Intl.NumberFormat('id-ID');

/**
 * Numbers are rendered final (no-JS and reduced motion read correctly); with
 * motion allowed each counts up from 0 once when the row scrolls into view.
 */
export default function Stats({ stats }: { stats: HomeStats }) {
    const listRef = useRef<HTMLDListElement>(null);
    const items = [
        { label: 'Unit tersedia', value: stats.cars },
        { label: 'Merek pilihan', value: stats.brands },
        { label: 'Showroom', value: stats.showrooms },
    ];

    const root = useGsapContext<HTMLElement>(({ reduced }) => {
        const list = listRef.current;

        if (!list) {
            return;
        }

        revealFadeUp(list.children);

        if (reduced) {
            return;
        }

        list.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
            const target = Number(el.dataset.count);
            const counter = { value: 0 };
            el.textContent = '0';

            gsap.to(counter, {
                value: target,
                duration: 1.6,
                ease: 'power3.out',
                onUpdate: () => {
                    el.textContent = number.format(Math.round(counter.value));
                },
                onComplete: () => {
                    el.textContent = number.format(target);
                },
                scrollTrigger: { trigger: list, start: 'top 80%', once: true },
            });
        });
    });

    return (
        <section
            ref={root}
            aria-labelledby="angka-judul"
            className="mx-auto max-w-screen-2xl px-5 py-24 md:px-10 md:py-32"
        >
            <SectionLabel>04 — Dalam Angka</SectionLabel>
            <h2 id="angka-judul" className="sr-only">
                Pemecut Motors dalam angka
            </h2>
            <dl
                ref={listRef}
                className="mt-10 grid border-t border-border md:mt-14 md:grid-cols-3"
            >
                {items.map((item) => (
                    <div
                        key={item.label}
                        className="flex items-baseline justify-between gap-6 border-b border-border py-8 md:flex-col md:items-start md:border-b-0 md:py-12 md:not-first:border-l md:not-first:pl-10"
                    >
                        <dt className="order-2 label-spec text-muted-foreground md:order-none">
                            {item.label}
                        </dt>
                        <dd className="font-display text-[clamp(4.5rem,12vw,11rem)] leading-[0.85] font-extrabold tabular-nums">
                            {/* GSAP writes this span's text; keyed so React replaces it when the value changes. */}
                            <span key={item.value} data-count={item.value}>
                                {number.format(item.value)}
                            </span>
                        </dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}
