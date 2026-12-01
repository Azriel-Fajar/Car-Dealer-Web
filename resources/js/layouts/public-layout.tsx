import { usePage } from '@inertiajs/react';
import AiAdvisor from '@/components/public/ai-advisor';
import CursorFollower from '@/components/public/cursor-follower';
import PageTransition from '@/components/public/page-transition';
import SiteFooter from '@/components/public/site-footer';
import SiteHeader from '@/components/public/site-header';
import { usePublicSurface } from '@/hooks/use-public-surface';
import { useGsapContext, useLenis } from '@/lib/motion/hooks';
import { magnetic } from '@/lib/motion/magnetic';

const MAGNETIC_QUERY =
    '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

export default function PublicLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    usePublicSurface();
    useLenis();
    const { url } = usePage();

    // Re-scanned per page: primary CTAs opt in with `data-magnetic`.
    const root = useGsapContext(
        ({ mm }) => {
            mm.add(MAGNETIC_QUERY, () => {
                const cleanups = Array.from(
                    root.current?.querySelectorAll<HTMLElement>(
                        '[data-magnetic]',
                    ) ?? [],
                    (element) => magnetic(element),
                );

                return () => cleanups.forEach((cleanup) => cleanup());
            });
        },
        [url],
    );

    return (
        <div
            ref={root}
            className="surface-public dark flex min-h-svh flex-col overflow-x-clip bg-background font-sans text-foreground"
        >
            <a
                href="#konten"
                className="sr-only rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50"
            >
                Lewati ke konten
            </a>
            <SiteHeader />
            <main id="konten" tabIndex={-1} className="flex-1 outline-none">
                {children}
            </main>
            <SiteFooter />
            <PageTransition />
            <CursorFollower />
            <AiAdvisor />
        </div>
    );
}
