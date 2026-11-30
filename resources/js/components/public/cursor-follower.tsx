import { router } from '@inertiajs/react';
import {
    motion,
    useMotionValue,
    useReducedMotion,
    useSpring,
} from 'motion/react';
import { useEffect, useState } from 'react';

const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';

/** Desktop-only companion cursor: an ember "Lihat" disc over `[data-cursor="view"]`. */
export default function CursorFollower() {
    const [enabled, setEnabled] = useState(false);

    useEffect(() => {
        const query = window.matchMedia(FINE_POINTER_QUERY);
        const update = () => setEnabled(query.matches);

        update();
        query.addEventListener('change', update);

        return () => query.removeEventListener('change', update);
    }, []);

    return enabled ? <Follower /> : null;
}

function Follower() {
    const reduceMotion = useReducedMotion();
    const x = useMotionValue(-200);
    const y = useMotionValue(-200);
    const springX = useSpring(x, { stiffness: 450, damping: 40, mass: 0.6 });
    const springY = useSpring(y, { stiffness: 450, damping: 40, mass: 0.6 });
    const [active, setActive] = useState(false);

    useEffect(() => {
        // Last mouse position, so a scroll under a still pointer (pinned
        // Featured section) can re-run the hit test. Null once it leaves.
        let last: { x: number; y: number } | null = null;

        const hitTest = (target: Element | null) => {
            const view = target?.closest('[data-cursor="view"]');
            // Controls inside a card (compare toggle) keep the native cursor alone.
            const control = target?.closest(
                'button, input, select, textarea, label',
            );

            setActive(
                Boolean(view) && !(control && view && view.contains(control)),
            );
        };

        const onMove = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse') {
                return;
            }

            x.set(event.clientX);
            y.set(event.clientY);
            last = { x: event.clientX, y: event.clientY };

            hitTest(event.target instanceof Element ? event.target : null);
        };
        const onScroll = () => {
            if (last) {
                hitTest(document.elementFromPoint(last.x, last.y));
            }
        };
        const hide = () => setActive(false);
        const leave = () => {
            last = null;
            hide();
        };

        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('scroll', onScroll, { passive: true });
        document.documentElement.addEventListener('pointerleave', leave);
        const offNavigate = router.on('navigate', hide);

        return () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('scroll', onScroll);
            document.documentElement.removeEventListener('pointerleave', leave);
            offNavigate();
        };
    }, [x, y]);

    return (
        <motion.div
            data-cursor-follower
            aria-hidden="true"
            className="pointer-events-none fixed top-0 left-0 z-[65] size-0"
            style={{
                x: reduceMotion ? x : springX,
                y: reduceMotion ? y : springY,
            }}
            initial={false}
            animate={
                active
                    ? { opacity: 1, scale: 1 }
                    : { opacity: 0, scale: reduceMotion ? 1 : 0.3 }
            }
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
            <span className="absolute grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-ember label-spec text-ember-foreground">
                Lihat
            </span>
        </motion.div>
    );
}
