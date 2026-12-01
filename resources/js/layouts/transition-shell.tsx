import PageTransition from '@/components/public/page-transition';

/**
 * Outermost layout of every page. Sharing one parent across all layouts keeps
 * the curtain mounted when a visit swaps layouts (public, account, auth, ...),
 * so its animation is never cut short by a remount.
 */
export default function TransitionShell({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <>
            {children}
            <div className="dark surface-public contents">
                <PageTransition />
            </div>
        </>
    );
}
