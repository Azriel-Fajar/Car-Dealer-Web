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
 * Curtain wipe between public pages. The visit is held back (cancelled on
 * Inertia `before`) until the curtain fully covers the screen, then re-issued,
 * so a fast response can never swap the page while it is still visible. The
 * curtain leaves upward once the re-issued visit finishes. Never on the initial
 * load, during the Home preloader, under reduced motion, or for visits that
 * `shouldShowCurtain` keeps in place (filters, pagination, form posts).
 */
export default function PageTransition() {
    const [scope, animate] = useAnimate<HTMLDivElement>();

    useEffect(() => {
        let token = 0;
        let covering: Promise<unknown> | null = null;
        let idle = true;

        // Set while the held-back visit is being re-issued, so `before` lets it through.
        let releasing = false;

        const offBefore = router.on('before', (event) => {
            const el = scope.current;
            const visit = event.detail.visit;

            if (releasing) {
                releasing = false;

                return;
            }

            if (
                !el ||
                prefersReducedMotion() ||
                document.querySelector('[data-preloader]') ||
                !shouldShowCurtain(new URL(window.location.href), visit)
            ) {
                return;
            }

            token += 1;
            const visitToken = token;
            // From rest it always rises from below; mid-reveal it reverses from where it is.
            covering = animate(
                el,
                { clipPath: idle ? [HIDDEN_BELOW, COVERED] : COVERED },
                { duration: 0.45, ease: EASE },
            ).finished;
            idle = false;

            void covering
                .then(() => {
                    // A newer click superseded this one; it releases its own visit.
                    if (visitToken !== token) {
                        return;
                    }

                    releasing = true;
                    router.visit(visit.url, {
                        replace: visit.replace,
                        preserveScroll: visit.preserveScroll,
                        preserveState: visit.preserveState,
                        headers: visit.headers,
                        errorBag: visit.errorBag,
                        queryStringArrayFormat: visit.queryStringArrayFormat,
                        showProgress: visit.showProgress,
                    });
                    releasing = false;
                })
                .catch(() => {
                    // A superseded animation may reject its `finished`; nothing to do.
                });

            // Hold the visit: it is re-issued once the curtain covers the page.
            event.preventDefault();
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
            offBefore();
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
