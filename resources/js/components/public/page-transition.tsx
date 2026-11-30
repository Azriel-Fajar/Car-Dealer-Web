import { router } from '@inertiajs/react';
import { useAnimate } from 'motion/react';
import { useEffect } from 'react';
import BrandWordmark from '@/components/public/brand-wordmark';
import { prefersReducedMotion } from '@/lib/motion/core';
import { shouldShowCurtain } from '@/lib/motion/page-transition';

const EASE = [0.76, 0, 0.24, 1] as const;
const HIDDEN_BELOW = 'inset(100% 0% 0% 0%)';
const COVERED = 'inset(0% 0% 0% 0%)';
const HIDDEN_ABOVE = 'inset(0% 0% 100% 0%)';

/**
 * Curtain wipe between public pages: rises on Inertia `start`, leaves upward
 * once the visit finishes (and the cover has landed). Never on the initial
 * load, during the Home preloader, under reduced motion, or for visits that
 * `shouldShowCurtain` keeps in place (filters, pagination, form posts).
 */
export default function PageTransition() {
    const [scope, animate] = useAnimate<HTMLDivElement>();

    useEffect(() => {
        let token = 0;
        let covering: Promise<unknown> | null = null;
        let idle = true;

        const offStart = router.on('start', (event) => {
            const el = scope.current;

            if (
                !el ||
                prefersReducedMotion() ||
                document.querySelector('[data-preloader]') ||
                !shouldShowCurtain(
                    new URL(window.location.href),
                    event.detail.visit,
                )
            ) {
                return;
            }

            token += 1;
            // From rest it always rises from below; mid-reveal it reverses from where it is.
            covering = animate(
                el,
                { clipPath: idle ? [HIDDEN_BELOW, COVERED] : COVERED },
                { duration: 0.45, ease: EASE },
            ).finished;
            idle = false;
        });

        const offFinish = router.on('finish', () => {
            if (!covering) {
                return;
            }

            const visitToken = token;
            const cover = covering;

            void cover
                .then(async () => {
                    const el = scope.current;

                    // A newer visit took over the curtain; its finish reveals.
                    if (!el || visitToken !== token) {
                        return;
                    }

                    covering = null;
                    await animate(
                        el,
                        { clipPath: HIDDEN_ABOVE },
                        { duration: 0.6, ease: EASE, delay: 0.05 },
                    ).finished;

                    if (visitToken === token) {
                        idle = true;
                    }
                })
                .catch(() => {
                    // A superseded animation may reject its `finished`; nothing to do.
                });
        });

        return () => {
            offStart();
            offFinish();
        };
    }, [animate, scope]);

    return (
        <div
            ref={scope}
            data-page-transition
            aria-hidden="true"
            style={{ clipPath: HIDDEN_BELOW }}
            className="pointer-events-none fixed inset-0 z-[60] grid place-items-center overflow-hidden bg-card"
        >
            <div className="absolute inset-x-0 top-0 h-px bg-ember" />
            <div className="absolute -bottom-1/3 left-1/2 size-[70vmax] -translate-x-1/2 rounded-full bg-ember/15 blur-[140px]" />
            <BrandWordmark className="relative text-2xl md:text-3xl" />
        </div>
    );
}
