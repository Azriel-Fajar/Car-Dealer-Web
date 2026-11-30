import { useEffect, useState } from 'react';
import BrandWordmark from '@/components/public/brand-wordmark';
import { gsap, prefersReducedMotion } from '@/lib/motion/core';
import { useGsapContext } from '@/lib/motion/hooks';
import { getLenis } from '@/lib/motion/lenis';

const STORAGE_KEY = 'pm-preloaded';

/** Seconds until the preloader has fully left; the hero intro waits this long. */
export const PRELOADER_EXIT = 1.05;

/** First visit of this browser session, with motion allowed. */
export function shouldPreload(): boolean {
    if (typeof window === 'undefined' || prefersReducedMotion()) {
        return false;
    }

    try {
        return window.sessionStorage.getItem(STORAGE_KEY) === null;
    } catch {
        return false;
    }
}

function markPreloaded(): void {
    try {
        window.sessionStorage.setItem(STORAGE_KEY, '1');
    } catch {
        // Storage blocked: the preloader simply shows again next visit.
    }
}

/**
 * Fixed overlay (never takes layout space, so nothing jumps when it leaves):
 * wordmark rises, a hairline fills, then the panel wipes up. 1.45 s total.
 *
 * Always rendered, so server and client markup match. CSS hides it before
 * first paint on repeat visits (`html.pm-preloaded`, set by an inline head
 * script) and under reduced motion; the layout effect then unmounts it.
 * The storage flag is written on the timeline's first tick, after every
 * layout effect, so the hero reads the same `shouldPreload()` answer.
 */
export default function Preloader() {
    const [done, setDone] = useState(false);

    const ref = useGsapContext<HTMLDivElement>(() => {
        if (!shouldPreload()) {
            setDone(true);

            return;
        }

        gsap.timeline({ onComplete: () => setDone(true) })
            .call(() => {
                markPreloaded();
                getLenis()?.stop();
            })
            // CSS already holds the mark at 110 % (no jump after SSR paint).
            .fromTo(
                '[data-preloader-mark]',
                { y: 0, yPercent: 110 },
                { yPercent: 0, duration: 0.6, ease: 'expo.out' },
            )
            .fromTo(
                '[data-preloader-bar]',
                { scaleX: 0 },
                { scaleX: 1, duration: 0.8, ease: 'power2.inOut' },
                0.1,
            )
            .call(() => getLenis()?.start(), [], PRELOADER_EXIT)
            .to(
                ref.current,
                { yPercent: -100, duration: 0.5, ease: 'expo.inOut' },
                PRELOADER_EXIT - 0.1,
            );
    });

    useEffect(() => () => getLenis()?.start(), []);

    if (done) {
        return null;
    }

    return (
        <div
            ref={ref}
            data-preloader
            aria-hidden="true"
            className="fixed inset-0 z-[70] grid place-items-center bg-background"
        >
            <div className="flex flex-col items-center gap-5">
                <div className="overflow-hidden">
                    <div data-preloader-mark>
                        <BrandWordmark className="text-3xl md:text-4xl" />
                    </div>
                </div>
                <div className="h-px w-40 bg-border">
                    <div
                        data-preloader-bar
                        className="h-full origin-left bg-ember"
                    />
                </div>
            </div>
        </div>
    );
}
