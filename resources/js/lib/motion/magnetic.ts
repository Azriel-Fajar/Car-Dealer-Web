import { gsap } from './core';

/**
 * Pulls `el` toward the pointer while it hovers, springing back on leave.
 * Call inside a gsap context (fine pointer, motion allowed); returns cleanup.
 */
export function magnetic(el: HTMLElement, strength = 0.3): () => void {
    const toX = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
    const toY = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });

    const onMove = (event: PointerEvent) => {
        const rect = el.getBoundingClientRect();
        // The rect includes the current pull, so subtract it to find the resting centre.
        const centerX =
            rect.left + rect.width / 2 - Number(gsap.getProperty(el, 'x'));
        const centerY =
            rect.top + rect.height / 2 - Number(gsap.getProperty(el, 'y'));

        toX((event.clientX - centerX) * strength);
        toY((event.clientY - centerY) * strength);
    };

    const onLeave = () => {
        toX(0);
        toY(0);
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);

    return () => {
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerleave', onLeave);
        gsap.killTweensOf(el);
        gsap.set(el, { clearProps: 'transform' });
    };
}
