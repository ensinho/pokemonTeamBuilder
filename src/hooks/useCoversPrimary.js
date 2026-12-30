import { useEffect, useState } from 'react';
import { islandBand } from '../utils/liveIsland';

const PRIMARY = '.btn-primary';

/**
 * Whether a floating element (`ref`) sits over a primary button of the page.
 *
 * An IntersectionObserver whose root is cropped to the element's own band: the
 * browser says when a button enters or leaves it, so nothing is measured while
 * the page scrolls. Buttons that mount later are picked up as they arrive.
 */
export function useCoversPrimary(ref, active, page) {
    const [covers, setCovers] = useState(false);

    useEffect(() => {
        const root = document.querySelector('.app-shell__content');
        if (!active || !root || typeof IntersectionObserver === 'undefined') { setCovers(false); return undefined; }

        let watched = new Set();
        const under = new Set();
        let observer = null;
        let frame = 0;

        const scan = () => {
            frame = 0;
            const now = new Set(root.querySelectorAll(PRIMARY));
            watched.forEach((el) => { if (!now.has(el)) { observer.unobserve(el); under.delete(el); } });
            now.forEach((el) => { if (!watched.has(el)) observer.observe(el); });
            watched = now;
            setCovers(under.size > 0);
        };
        const rebuild = () => {
            if (!ref.current) return;
            observer?.disconnect();
            watched = new Set();
            under.clear();
            observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => (entry.isIntersecting ? under.add(entry.target) : under.delete(entry.target)));
                setCovers(under.size > 0);
            }, { root, rootMargin: islandBand(root.getBoundingClientRect(), ref.current.getBoundingClientRect()) });
            // Observed without a `scan` first: the answer waits for the browser's own.
            watched = new Set(root.querySelectorAll(PRIMARY));
            watched.forEach((el) => observer.observe(el));
        };

        const mutations = new MutationObserver(() => { if (observer && !frame) frame = requestAnimationFrame(scan); });
        mutations.observe(root, { childList: true, subtree: true });
        // Fires once on observe, which is the first build.
        const sizes = new ResizeObserver(rebuild);
        sizes.observe(root);
        return () => {
            cancelAnimationFrame(frame);
            mutations.disconnect();
            sizes.disconnect();
            observer?.disconnect();
        };
    }, [ref, active, page]);

    return covers;
}
