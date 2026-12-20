import '../styles/seal-ribbon.css';

/**
 * A Champion Challenge seal (utils/battleSeals.js) drawn as a ribbon — the
 * games' own mark for something a Pokémon earned, and Hoenn's, Steven's
 * region. Gold, because it is earned; what was earned is the mark inside:
 * a whole Poké Ball for flawless, a bolt for swift, a cracked Key Stone for
 * megaBreaker. Decorative: the caller names it.
 */
const MARKS = {
    flawless: (
        <>
            <circle cx="12" cy="10" r="3.4" fill="none" strokeWidth="1.4" />
            <path d="M8.6 10h6.8" strokeWidth="1.4" />
            <circle cx="12" cy="10" r="1" />
        </>
    ),
    swift: <path d="M12.9 5.6 9.4 10.6h2.6l-0.9 3.8 3.5-5h-2.6z" strokeWidth="0.6" strokeLinejoin="round" />,
    megaBreaker: (
        <>
            <path d="M12 6.2 15.4 10 12 13.8 8.6 10z" fill="none" strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M11.2 7.4l1.4 2.2-1.2 1.2 1 1.8" fill="none" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
        </>
    ),
};

export function SealRibbon({ seal, className = '' }) {
    if (!MARKS[seal]) return null;
    return (
        <svg className={`seal-ribbon is-${seal} ${className}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path className="seal-ribbon__tail" d="M8 14 5.2 22.6l3-1.6 1.8 2.4 1.4-8.4zM16 14l2.8 8.6-3-1.6-1.8 2.4-1.4-8.4z" />
            <circle className="seal-ribbon__rosette" cx="12" cy="10" r="8" />
            <circle className="seal-ribbon__face" cx="12" cy="10" r="5.6" />
            <g className="seal-ribbon__mark">{MARKS[seal]}</g>
        </svg>
    );
}
