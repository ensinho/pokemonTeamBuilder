import React from 'react';
import { JOURNEYS_BY_ID } from '../utils/journeys';
import { fewestWinsOverAChampion } from '../utils/challengeRecord';

/**
 * High-fidelity Vector SVGs for Pokémon Trainer Badges (Gym Badges & Achievements)
 * All badges are precision-crafted vector enamel pins/gems with specular highlights,
 * gradients, and metallic bezels.
 */

// 1. BOULDER BADGE (Cinza / Rocha - Insígnia de Pedra)
export const BoulderBadgeSvg = ({ className = 'w-6 h-6', ...props }) => (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
        <defs>
            <linearGradient id="boulderBezel" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
            <linearGradient id="boulderCenter" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#94a3b8" />
                <stop offset="50%" stopColor="#64748b" />
                <stop offset="100%" stopColor="#475569" />
            </linearGradient>
            <linearGradient id="boulderFacetTop" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#cbd5e1" />
                <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>
            <linearGradient id="boulderFacetBottom" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#64748b" />
                <stop offset="100%" stopColor="#334155" />
            </linearGradient>
            <filter id="boulderGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000" floodOpacity="0.4" />
            </filter>
        </defs>
        <g filter="url(#boulderGlow)">
            {/* Outer Bezel (Octagon) */}
            <polygon points="30,6 70,6 94,30 94,70 70,94 30,94 6,70 6,30" fill="url(#boulderBezel)" stroke="#0f172a" strokeWidth="3" strokeLinejoin="round" />
            {/* Facet Top */}
            <polygon points="30,8 70,8 64,28 36,28" fill="url(#boulderFacetTop)" opacity="0.95" />
            {/* Facet Top Right */}
            <polygon points="70,8 92,30 72,36 64,28" fill="#94a3b8" />
            {/* Facet Right */}
            <polygon points="92,30 92,70 72,64 72,36" fill="#64748b" />
            {/* Facet Bottom Right */}
            <polygon points="92,70 70,92 64,72 72,64" fill="url(#boulderFacetBottom)" />
            {/* Facet Bottom */}
            <polygon points="70,92 30,92 36,72 64,72" fill="#334155" />
            {/* Facet Bottom Left */}
            <polygon points="30,92 8,70 28,64 36,72" fill="#475569" />
            {/* Facet Left */}
            <polygon points="8,70 8,30 28,36 28,64" fill="#64748b" />
            {/* Facet Top Left */}
            <polygon points="8,30 30,8 36,28 28,36" fill="#cbd5e1" />
            {/* Center Octagon Gem */}
            <polygon points="36,28 64,28 72,36 72,64 64,72 36,72 28,64 28,36" fill="url(#boulderCenter)" stroke="#1e293b" strokeWidth="2" />
            {/* Specular Highlight */}
            <polygon points="37,30 63,30 70,37 66,40 38,40 30,37" fill="#ffffff" opacity="0.35" />
        </g>
    </svg>
);

// 2. CASCADE BADGE (Azul / Água - Insígnia da Cascata)
export const CascadeBadgeSvg = ({ className = 'w-6 h-6', ...props }) => (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
        <defs>
            <linearGradient id="cascadeDrop" x1="20%" y1="10%" x2="80%" y2="90%">
                <stop offset="0%" stopColor="#7dd3fc" />
                <stop offset="40%" stopColor="#38bdf8" />
                <stop offset="85%" stopColor="#0284c7" />
                <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
            <linearGradient id="cascadeHighlight" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>
            <filter id="cascadeGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#0284c7" floodOpacity="0.5" />
            </filter>
        </defs>
        <g filter="url(#cascadeGlow)">
            {/* Dark Enamel Outer Bezel */}
            <path
                d="M50 4 C48 8, 12 52, 12 70 A38 38 0 0 0 88 70 C88 52, 52 8, 50 4 Z"
                fill="#0c4a6e"
                stroke="#082f49"
                strokeWidth="3.5"
                strokeLinejoin="round"
            />
            {/* Cyan Gemstone Core */}
            <path
                d="M50 8 C48.5 12, 16 53, 16 69 A34 34 0 0 0 84 69 C84 53, 51.5 12, 50 8 Z"
                fill="url(#cascadeDrop)"
            />
            {/* Gloss Highlight Arc */}
            <path
                d="M50 14 C48 20, 24 54, 24 67 A26 26 0 0 0 50 90 C32 88, 22 72, 24 62 C26 50, 48 22, 50 14 Z"
                fill="url(#cascadeHighlight)"
            />
            {/* Crisp Point Specular Sparkle */}
            <ellipse cx="46" cy="30" rx="3.5" ry="8" transform="rotate(-20 46 30)" fill="#ffffff" opacity="0.65" />
        </g>
    </svg>
);

// 3. THUNDER BADGE (Dourado / Sol - Insígnia do Trovão)
export const ThunderBadgeSvg = ({ className = 'w-6 h-6', ...props }) => (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
        <defs>
            <linearGradient id="thunderRays" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="50%" stopColor="#facc15" />
                <stop offset="100%" stopColor="#eab308" />
            </linearGradient>
            <linearGradient id="thunderCore" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fb923c" />
                <stop offset="50%" stopColor="#ea580c" />
                <stop offset="100%" stopColor="#c2410c" />
            </linearGradient>
            <filter id="thunderGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#ea580c" floodOpacity="0.45" />
            </filter>
        </defs>
        <g filter="url(#thunderGlow)">
            {/* 8-pointed star base */}
            <polygon
                points="50,2 62,18 84,16 82,38 98,50 82,62 84,84 62,82 50,98 38,82 16,84 18,62 2,50 18,38 16,16 38,18"
                fill="url(#thunderRays)"
                stroke="#78350f"
                strokeWidth="3"
                strokeLinejoin="round"
            />
            {/* Inner Octagonal Ring */}
            <polygon
                points="35,20 65,20 80,35 80,65 65,80 35,80 20,65 20,35"
                fill="#ca8a04"
                stroke="#78350f"
                strokeWidth="2"
            />
            {/* Inner Sun Gem (Orange Octagon) */}
            <polygon
                points="37,25 63,25 75,37 75,63 63,75 37,75 25,63 25,37"
                fill="url(#thunderCore)"
                stroke="#7c2d12"
                strokeWidth="2"
            />
            {/* Center Amber Facet */}
            <polygon
                points="42,32 58,32 68,42 68,58 58,68 42,68 32,58 32,42"
                fill="#f97316"
                stroke="#9a3412"
                strokeWidth="1.5"
            />
            {/* Top Gloss Highlight */}
            <polygon points="38,27 62,27 73,38 67,42 40,42 28,38" fill="#ffffff" opacity="0.45" />
        </g>
    </svg>
);

// 4. RAINBOW BADGE (Multicolor / Flor - Insígnia do Arco-Íris)
export const RainbowBadgeSvg = ({ className = 'w-6 h-6', ...props }) => (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
        <defs>
            <filter id="rainbowGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#000" floodOpacity="0.4" />
            </filter>
        </defs>
        <g filter="url(#rainbowGlow)" stroke="#1e293b" strokeWidth="2.5" strokeLinejoin="round">
            {/* 8 Flower Petals (Hexagonal/Rounded Segments in Rainbow sequence) */}
            {/* Top: Red */}
            <polygon points="42,6 58,6 64,22 50,28 36,22" fill="#ef4444" />
            {/* Top-Right: Orange */}
            <polygon points="68,14 80,24 76,40 60,36 56,22" fill="#f97316" />
            {/* Right: Yellow */}
            <polygon points="86,34 94,48 84,62 70,52 70,36" fill="#eab308" />
            {/* Bottom-Right: Light Green */}
            <polygon points="80,68 70,82 56,76 60,60 74,56" fill="#84cc16" />
            {/* Bottom: Green */}
            <polygon points="58,94 42,94 36,78 50,72 64,78" fill="#22c55e" />
            {/* Bottom-Left: Cyan */}
            <polygon points="20,82 12,68 24,56 38,60 34,76" fill="#06b6d4" />
            {/* Left: Blue / Indigo */}
            <polygon points="6,48 14,34 28,36 28,52 16,62" fill="#3b82f6" />
            {/* Top-Left: Violet / Pink */}
            <polygon points="24,24 36,14 44,22 40,36 24,40" fill="#a855f7" />

            {/* Central Octagon (Indigo Dark Core) */}
            <polygon points="38,32 62,32 68,38 68,62 62,68 38,68 32,62 32,38" fill="#1e1b4b" stroke="#0f172a" strokeWidth="2.5" />
            
            {/* Inner Four-Point Flower/Cross Icon (White/Cream Enamel) */}
            <path
                d="M50 36 C50 44, 44 50, 36 50 C44 50, 50 56, 50 64 C50 56, 56 50, 64 50 C56 50, 50 44, 50 36 Z"
                fill="#f8fafc"
                stroke="#6366f1"
                strokeWidth="1.5"
            />
            {/* Tiny Core Dot */}
            <circle cx="50" cy="50" r="2.5" fill="#f43f5e" stroke="none" />
        </g>
    </svg>
);

// 5. SOUL BADGE (Rosa / Coração - Insígnia da Alma)
export const SoulBadgeSvg = ({ className = 'w-6 h-6', ...props }) => (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
        <defs>
            <linearGradient id="soulLeft" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f472b6" />
                <stop offset="50%" stopColor="#ec4899" />
                <stop offset="100%" stopColor="#be185d" />
            </linearGradient>
            <linearGradient id="soulRight" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fb7185" />
                <stop offset="50%" stopColor="#f43f5e" />
                <stop offset="100%" stopColor="#9f1239" />
            </linearGradient>
            <filter id="soulGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#ec4899" floodOpacity="0.45" />
            </filter>
        </defs>
        <g filter="url(#soulGlow)">
            {/* Outer Dark Bezel */}
            <path
                d="M50 20 L24 8 C10 8, 4 24, 6 42 L24 76 L50 94 L76 76 L94 42 C96 24, 90 8, 76 8 Z"
                fill="#500724"
                stroke="#831843"
                strokeWidth="3.5"
                strokeLinejoin="round"
            />
            {/* Left Faceted Wing */}
            <path
                d="M49 23 L25 12 C13 12, 8 26, 10 42 L26 74 L49 90 Z"
                fill="url(#soulLeft)"
                stroke="#831843"
                strokeWidth="2"
            />
            {/* Right Faceted Wing */}
            <path
                d="M51 23 L75 12 C87 12, 92 26, 90 42 L74 74 L51 90 Z"
                fill="url(#soulRight)"
                stroke="#831843"
                strokeWidth="2"
            />
            {/* Left Top Gloss Highlight */}
            <path
                d="M26 14 C18 14, 13 22, 13 32 L26 40 L44 26 Z"
                fill="#ffffff"
                opacity="0.4"
            />
            {/* Center Seam Line */}
            <line x1="50" y1="21" x2="50" y2="92" stroke="#4c0519" strokeWidth="2.5" />
        </g>
    </svg>
);

// 6. MARSH BADGE (Ouro / Círculo Duplo - Insígnia do Pântano)
export const MarshBadgeSvg = ({ className = 'w-6 h-6', ...props }) => (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
        <defs>
            <linearGradient id="marshOuter" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="40%" stopColor="#eab308" />
                <stop offset="100%" stopColor="#a16207" />
            </linearGradient>
            <linearGradient id="marshInner" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="50%" stopColor="#ca8a04" />
                <stop offset="100%" stopColor="#713f12" />
            </linearGradient>
            <filter id="marshGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#ca8a04" floodOpacity="0.5" />
            </filter>
        </defs>
        <g filter="url(#marshGlow)">
            {/* Outer Dark Gold Ring */}
            <circle cx="50" cy="50" r="44" fill="url(#marshOuter)" stroke="#451a03" strokeWidth="3.5" />
            {/* Outer Concentric Black Channel */}
            <circle cx="50" cy="50" r="32" fill="none" stroke="#292524" strokeWidth="3" />
            {/* Inner Gold Disc */}
            <circle cx="50" cy="50" r="28" fill="url(#marshInner)" stroke="#78350f" strokeWidth="2.5" />
            {/* Center Accent Core */}
            <circle cx="50" cy="50" r="14" fill="#eab308" stroke="#a16207" strokeWidth="1.5" />
            {/* Specular Crescent Highlight */}
            <path
                d="M20 36 A36 36 0 0 1 68 18 A40 40 0 0 0 20 36 Z"
                fill="#ffffff"
                opacity="0.5"
            />
        </g>
    </svg>
);

// 7. VOLCANO BADGE (Fogo / Chama Tripla - Insígnia do Vulcão)
export const VolcanoBadgeSvg = ({ className = 'w-6 h-6', ...props }) => (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
        <defs>
            <linearGradient id="volcanoOuter" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fb923c" />
                <stop offset="50%" stopColor="#ea580c" />
                <stop offset="100%" stopColor="#c2410c" />
            </linearGradient>
            <linearGradient id="volcanoDrop" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ef4444" />
                <stop offset="50%" stopColor="#b91c1c" />
                <stop offset="100%" stopColor="#7f1d1d" />
            </linearGradient>
            <filter id="volcanoGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#dc2626" floodOpacity="0.5" />
            </filter>
        </defs>
        <g filter="url(#volcanoGlow)">
            {/* Triple Crest Flame Body */}
            <path
                d="M50 12 L66 32 L88 20 L80 62 L66 88 L34 88 L20 62 L12 20 L34 32 Z"
                fill="url(#volcanoOuter)"
                stroke="#431407"
                strokeWidth="3.5"
                strokeLinejoin="round"
            />
            {/* Inner Red Teardrop / Flame Center */}
            <path
                d="M50 36 C48 42, 32 60, 32 70 A18 18 0 0 0 68 70 C68 60, 52 42, 50 36 Z"
                fill="url(#volcanoDrop)"
                stroke="#450a0a"
                strokeWidth="2.5"
            />
            {/* Flame Center Inner Yellow Core */}
            <path
                d="M50 48 C49 52, 40 64, 40 69 A10 10 0 0 0 60 69 C60 64, 51 52, 50 48 Z"
                fill="#fde047"
                opacity="0.85"
            />
            {/* Top Left Specular Highlight */}
            <path
                d="M32 36 L24 26 L26 48 L34 52 Z"
                fill="#ffffff"
                opacity="0.4"
            />
        </g>
    </svg>
);

// 8. EARTH BADGE (Verde / Pena / Folha - Insígnia da Terra)
export const EarthBadgeSvg = ({ className = 'w-6 h-6', ...props }) => (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
        <defs>
            <linearGradient id="earthLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#86efac" />
                <stop offset="50%" stopColor="#4ade80" />
                <stop offset="100%" stopColor="#16a34a" />
            </linearGradient>
            <filter id="earthGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#16a34a" floodOpacity="0.45" />
            </filter>
        </defs>
        <g filter="url(#earthGlow)">
            {/* Green Feather / Leaf Body */}
            <path
                d="M20 8 L72 8 L72 26 L62 26 L80 34 L80 50 L68 50 L84 58 L84 72 L66 72 L70 82 L60 88 L52 76 L44 80 L38 68 L28 72 L20 8 Z"
                fill="url(#earthLeaf)"
                stroke="#052e16"
                strokeWidth="3.5"
                strokeLinejoin="round"
            />
            {/* Quill Stem Line */}
            <line x1="24" y1="12" x2="68" y2="86" stroke="#052e16" strokeWidth="3" strokeLinecap="round" />
            {/* Feather Vanes (Angular cuts) */}
            <line x1="40" y1="28" x2="68" y2="28" stroke="#065f46" strokeWidth="2.5" />
            <line x1="48" y1="46" x2="76" y2="46" stroke="#065f46" strokeWidth="2.5" />
            <line x1="56" y1="64" x2="80" y2="64" stroke="#065f46" strokeWidth="2.5" />
            {/* Quill Stem Base Stem Tail */}
            <line x1="68" y1="86" x2="82" y2="96" stroke="#052e16" strokeWidth="4" strokeLinecap="round" />
            {/* Gloss Highlight on top blade */}
            <polygon points="23,12 68,12 60,22 26,18" fill="#ffffff" opacity="0.45" />
        </g>
    </svg>
);

// 9. MASTER CHAMPION STAR (Estrela de Campeão - Grande Mestre da Liga)
export const ChampionBadgeSvg = ({ className = 'w-6 h-6', ...props }) => (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
        <defs>
            <linearGradient id="champStar" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#c084fc" />
                <stop offset="50%" stopColor="#818cf8" />
                <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
            <linearGradient id="champRim" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="100%" stopColor="#ca8a04" />
            </linearGradient>
            <filter id="champGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#818cf8" floodOpacity="0.6" />
            </filter>
        </defs>
        <g filter="url(#champGlow)">
            {/* Golden Star Bezel */}
            <polygon
                points="50,4 63,33 95,35 70,56 78,87 50,70 22,87 30,56 5,35 37,33"
                fill="url(#champRim)"
                stroke="#713f12"
                strokeWidth="3.5"
                strokeLinejoin="round"
            />
            {/* Prismatic Gem Star Core */}
            <polygon
                points="50,12 60,36 86,38 66,54 72,80 50,65 28,80 34,54 14,38 40,36"
                fill="url(#champStar)"
                stroke="#312e81"
                strokeWidth="2"
            />
            {/* Center Crystal Core */}
            <polygon
                points="50,28 58,44 72,46 62,56 65,70 50,60 35,70 38,56 28,46 42,44"
                fill="#ffffff"
                opacity="0.6"
            />
            {/* Bright Center Sparkle */}
            <circle cx="50" cy="50" r="4" fill="#ffffff" />
        </g>
    </svg>
);

// 10. STREAK FLAME BADGE (Chama da Constância - Sequência Diária)
export const FlameStreakBadgeSvg = ({ className = 'w-6 h-6', ...props }) => (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
        <defs>
            <linearGradient id="flameOuter" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#facc15" />
                <stop offset="40%" stopColor="#f97316" />
                <stop offset="100%" stopColor="#dc2626" />
            </linearGradient>
            <linearGradient id="flameInner" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="60%" stopColor="#fef08a" />
                <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
            <filter id="flameGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#f97316" floodOpacity="0.6" />
            </filter>
        </defs>
        <g filter="url(#flameGlow)">
            {/* Outer Flame Crest */}
            <path
                d="M50 4 C54 18, 76 28, 80 48 C84 66, 74 88, 50 94 C26 88, 16 66, 20 48 C22 36, 32 26, 38 32 C38 24, 46 12, 50 4 Z"
                fill="url(#flameOuter)"
                stroke="#7f1d1d"
                strokeWidth="3.5"
                strokeLinejoin="round"
            />
            {/* Secondary Inner Flame */}
            <path
                d="M50 28 C52 36, 68 46, 68 62 C68 76, 60 84, 50 86 C40 84, 32 76, 32 62 C32 50, 42 42, 44 48 C44 38, 48 32, 50 28 Z"
                fill="url(#flameInner)"
                stroke="#9a3412"
                strokeWidth="2"
            />
            {/* Core Sparkle */}
            <circle cx="50" cy="68" r="5" fill="#ffffff" />
        </g>
    </svg>
);

// 11+. EMBLEMS — the activity badges (days active, teams, forum, collection).
// One parametric enamel pin instead of a hand-drawn SVG each: a bezel shape,
// a two-stop face and a white glyph. Gradient ids are namespaced by `id`, so
// two emblems on one screen never resolve each other's fills.
const EMBLEM_SHAPES = {
    circle: {
        outer: (p) => <circle cx="50" cy="50" r="44" {...p} />,
        inner: (p) => <circle cx="50" cy="50" r="34" {...p} />,
    },
    hexagon: {
        outer: (p) => <polygon points="50,5 89,27.5 89,72.5 50,95 11,72.5 11,27.5" strokeLinejoin="round" {...p} />,
        inner: (p) => <polygon points="50,15 80,32.5 80,67.5 50,85 20,67.5 20,32.5" strokeLinejoin="round" {...p} />,
    },
    shield: {
        outer: (p) => <path d="M50 5 L88 18 V48 C88 72 70 88 50 95 C30 88 12 72 12 48 V18 Z" strokeLinejoin="round" {...p} />,
        inner: (p) => <path d="M50 14 L79 24 V48 C79 66 66 79 50 85 C34 79 21 66 21 48 V24 Z" strokeLinejoin="round" {...p} />,
    },
    diamond: {
        outer: (p) => <polygon points="50,4 96,50 50,96 4,50" strokeLinejoin="round" {...p} />,
        inner: (p) => <polygon points="50,15 85,50 50,85 15,50" strokeLinejoin="round" {...p} />,
    },
};

const EMBLEM_GLYPHS = {
    calendar: (rim) => (
        <g stroke={rim} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <rect x="31" y="35" width="38" height="33" rx="5" fill="#ffffff" />
            <path d="M31 45 H69" />
            <path d="M40 29 V39 M60 29 V39" />
            <path d="M41 56 L47 62 L59 50" fill="none" />
        </g>
    ),
    pokeball: (rim) => (
        <g stroke={rim} strokeWidth="3">
            <circle cx="50" cy="50" r="19" fill="#ffffff" />
            <path d="M31 50 H69" />
            <circle cx="50" cy="50" r="6" fill="#ffffff" />
        </g>
    ),
    speech: (rim) => (
        <g stroke={rim} strokeWidth="3" strokeLinejoin="round">
            <path d="M31 33 H69 A6 6 0 0 1 75 39 V58 A6 6 0 0 1 69 64 H48 L38 73 V64 H31 A6 6 0 0 1 25 58 V39 A6 6 0 0 1 31 33 Z" fill="#ffffff" />
            <circle cx="40" cy="48.5" r="2.5" fill={rim} stroke="none" />
            <circle cx="50" cy="48.5" r="2.5" fill={rim} stroke="none" />
            <circle cx="60" cy="48.5" r="2.5" fill={rim} stroke="none" />
        </g>
    ),
    heart: (rim) => (
        <path d="M50 70 C30 56 26 46 32 39 C37 33 46 34 50 41 C54 34 63 33 68 39 C74 46 70 56 50 70 Z" fill="#ffffff" stroke={rim} strokeWidth="3" strokeLinejoin="round" />
    ),
    star: (rim) => (
        <polygon points="50,30 55,43.1 69,43.8 58.1,52.6 61.8,66.2 50,58.5 38.2,66.2 41.9,52.6 31,43.8 45,43.1" fill="#ffffff" stroke={rim} strokeWidth="3" strokeLinejoin="round" />
    ),
    flame: (rim) => (
        <path d="M50 28 C54 39 66 45 66 57 C66 66 59 72 50 72 C41 72 34 66 34 57 C34 49 40 45 43 49 C43 41 47 34 50 28 Z" fill="#ffffff" stroke={rim} strokeWidth="3" strokeLinejoin="round" />
    ),
    // The journey glyphs (2026-10-17). Line glyphs are drawn twice — a wide
    // rim stroke under a narrow white one — so they keep an edge on any face.
    compass: (rim) => (
        <g>
            <circle cx="50" cy="50" r="20" fill="#ffffff" stroke={rim} strokeWidth="3" />
            <polygon points="50,35 56,50 44,50" fill={rim} />
            <polygon points="44,50 56,50 50,65" fill={rim} opacity="0.45" />
            <circle cx="50" cy="50" r="2.5" fill="#ffffff" />
        </g>
    ),
    swords: (rim) => (
        <g strokeLinecap="round" fill="none">
            <path d="M35 65 L63 37 M37 37 L65 65" stroke={rim} strokeWidth="11" />
            <path d="M37 55 L45 63 M55 63 L63 55" stroke={rim} strokeWidth="9" />
            <path d="M35 65 L63 37 M37 37 L65 65" stroke="#ffffff" strokeWidth="5" />
            <path d="M37 55 L45 63 M55 63 L63 55" stroke="#ffffff" strokeWidth="3.5" />
        </g>
    ),
    target: (rim) => (
        <g>
            <circle cx="50" cy="50" r="20" fill="#ffffff" stroke={rim} strokeWidth="3" />
            <circle cx="50" cy="50" r="12" fill="none" stroke={rim} strokeWidth="4" />
            <circle cx="50" cy="50" r="4" fill={rim} />
        </g>
    ),
    people: (rim) => (
        <g stroke={rim} strokeWidth="3" strokeLinejoin="round" fill="#ffffff">
            <circle cx="61" cy="42" r="6" />
            <path d="M51 66 C52 58 56 53 61 53 C67 53 73 58 73 66 Z" />
            <circle cx="40" cy="40" r="7" />
            <path d="M26 67 C26 56 32 51 40 51 C48 51 54 56 54 67 Z" />
        </g>
    ),
    crown: (rim) => (
        <g stroke={rim} strokeWidth="3" strokeLinejoin="round" fill="#ffffff">
            <path d="M31 61 L29 37 L41 47 L50 31 L59 47 L71 37 L69 61 Z" />
            <rect x="30" y="64" width="40" height="6" rx="2" />
        </g>
    ),
    // The Key Stone (2026-12-19, Steven): the orb with Mega Evolution's helix.
    keystone: (rim) => (
        <g>
            <circle cx="50" cy="50" r="20" fill="#ffffff" stroke={rim} strokeWidth="3" />
            <path d="M41 38 C56 42 44 58 59 62" fill="none" stroke={rim} strokeWidth="4.5" strokeLinecap="round" />
            <path d="M59 38 C52 40 50 44 50 50" fill="none" stroke={rim} strokeWidth="4.5" strokeLinecap="round" opacity="0.45" />
        </g>
    ),
};

const createEmblemSvg = ({ id, shape, from, to, rim, glyph }) => {
    const Shape = EMBLEM_SHAPES[shape];
    const Glyph = EMBLEM_GLYPHS[glyph];
    const EmblemSvg = ({ className = 'w-6 h-6', ...props }) => (
        <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
            <defs>
                <linearGradient id={`${id}Bezel`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={to} />
                    <stop offset="100%" stopColor={rim} />
                </linearGradient>
                <linearGradient id={`${id}Face`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={from} />
                    <stop offset="100%" stopColor={to} />
                </linearGradient>
                <filter id={`${id}Glow`} x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000" floodOpacity="0.4" />
                </filter>
            </defs>
            <g filter={`url(#${id}Glow)`}>
                {Shape.outer({ fill: `url(#${id}Bezel)`, stroke: rim, strokeWidth: 3 })}
                {Shape.inner({ fill: `url(#${id}Face)` })}
                {Glyph(rim)}
            </g>
        </svg>
    );
    EmblemSvg.displayName = `EmblemSvg(${id})`;
    return EmblemSvg;
};

// A badge earned by reaching `target` on one counter in the stats object.
const countBadge = (statKey, target) => ({
    targetCount: target,
    getProgress: (stats) => {
        const current = stats[statKey] || 0;
        return { current: Math.min(current, target), target, percent: Math.min(100, Math.round((current / target) * 100)) };
    },
    checkUnlocked: (stats) => (stats[statKey] || 0) >= target,
});

// A badge earned by finishing one journey (utils/journeys.js). The stats carry
// the evaluated journeys (`stats.journeys`, from useTrainerBadges); without
// them the badge reads as 0 of the journey's missions, never as unlocked.
const journeyBadge = (journeyId) => {
    const total = JOURNEYS_BY_ID[journeyId].missions.length;
    const find = (stats) => (stats.journeys || []).find((j) => j.id === journeyId);
    return {
        journeyId,
        targetCount: total,
        getProgress: (stats) => {
            const current = find(stats)?.doneCount || 0;
            return { current, target: total, percent: Math.round((current / total) * 100) };
        },
        checkUnlocked: (stats) => Boolean(find(stats)?.isComplete),
    };
};

// A badge the community grants (2026-11-06): a journey mark recorded when the
// app saw it happen (socialRecord reads the weekly tournament, the season and
// accepted answers). `stats.marks` is the trainer's marks.
const markBadge = (mark) => ({
    targetCount: 1,
    getProgress: (stats) => {
        const current = stats.marks?.[mark] ? 1 : 0;
        return { current, target: 1, percent: current * 100 };
    },
    checkUnlocked: (stats) => Boolean(stats.marks?.[mark]),
});

// A Champion Challenge badge: `read` takes the record (`stats.challenge`, from
// the trainer's official runs — utils/challengeRecord.js) to one count.
const challengeBadge = (read, target) => ({
    targetCount: target,
    getProgress: (stats) => {
        const current = stats.challenge ? read(stats.challenge) : 0;
        return { current: Math.min(current, target), target, percent: Math.min(100, Math.round((current / target) * 100)) };
    },
    checkUnlocked: (stats) => Boolean(stats.challenge) && read(stats.challenge) >= target,
});

/**
 * Registry of all available Trainer Badges with requirements and criteria.
 * The journey badges come first: they are the path a new trainer is on, so
 * they are what the badge gallery and the "next badge" pick should lead with.
 */
export const BADGES_LIST = [
    // ── Journeys (one per level, all hexagons — the shape says "journey")
    {
        id: 'badge_journey_first_steps',
        key: 'journey_first_steps',
        nameEn: 'Pallet Trainer',
        namePt: 'Treinador de Pallet',
        descEn: 'Every master started in Pallet Town. Earned by finishing the First steps journey.',
        descPt: 'Todo mestre começou em Pallet. Conquistada ao concluir a jornada Primeiros passos.',
        reqEn: 'First steps journey',
        reqPt: 'Jornada Primeiros passos',
        category: 'journey',
        ...journeyBadge('first-steps'),
        Icon: createEmblemSvg({ id: 'emJourney1', shape: 'hexagon', from: '#fdba74', to: '#c2410c', rim: '#7c2d12', glyph: 'compass' }),
        accentColor: '#c2410c',
    },
    {
        id: 'badge_journey_first_team',
        key: 'journey_first_team',
        nameEn: 'Squad Leader',
        namePt: 'Líder de Equipe',
        descEn: 'Six slots, one plan, saved for good. Earned by finishing the Your first team journey.',
        descPt: 'Seis espaços, um plano, salvo para sempre. Conquistada ao concluir a jornada Seu primeiro time.',
        reqEn: 'Your first team journey',
        reqPt: 'Jornada Seu primeiro time',
        category: 'journey',
        ...journeyBadge('first-team'),
        Icon: createEmblemSvg({ id: 'emJourney2', shape: 'hexagon', from: '#fca5a5', to: '#dc2626', rim: '#7f1d1d', glyph: 'swords' }),
        accentColor: '#dc2626',
    },
    {
        id: 'badge_journey_strategy',
        key: 'journey_strategy',
        nameEn: 'Tactician',
        namePt: 'Mente Tática',
        descEn: 'You read the matchup before the battle starts. Earned by finishing the Strategy journey.',
        descPt: 'Você lê o confronto antes da batalha começar. Conquistada ao concluir a jornada Estratégia.',
        reqEn: 'Strategy journey',
        reqPt: 'Jornada Estratégia',
        category: 'journey',
        ...journeyBadge('strategy'),
        Icon: createEmblemSvg({ id: 'emJourney3', shape: 'hexagon', from: '#93c5fd', to: '#2563eb', rim: '#1e3a8a', glyph: 'target' }),
        accentColor: '#2563eb',
    },
    {
        id: 'badge_journey_community',
        key: 'journey_community',
        nameEn: 'Familiar Face',
        namePt: 'Rosto Conhecido',
        descEn: 'The region knows your name now. Earned by finishing the Community journey.',
        descPt: 'A região já sabe o seu nome. Conquistada ao concluir a jornada Comunidade.',
        reqEn: 'Community journey',
        reqPt: 'Jornada Comunidade',
        category: 'journey',
        ...journeyBadge('community'),
        Icon: createEmblemSvg({ id: 'emJourney4', shape: 'hexagon', from: '#86efac', to: '#16a34a', rim: '#14532d', glyph: 'people' }),
        accentColor: '#16a34a',
    },
    {
        id: 'badge_journey_league',
        key: 'journey_league',
        nameEn: 'League Challenger',
        namePt: 'Desafiante da Liga',
        descEn: 'Puzzles, quizzes, the Champion and a friend: you have faced them all. Earned by finishing the Road to the League journey.',
        descPt: 'Puzzle, quiz, a Campeã e um amigo: você encarou todos. Conquistada ao concluir a jornada Rumo à Liga.',
        reqEn: 'Road to the League journey',
        reqPt: 'Jornada Rumo à Liga',
        category: 'journey',
        ...journeyBadge('league'),
        Icon: createEmblemSvg({ id: 'emJourney5', shape: 'hexagon', from: '#d8b4fe', to: '#7c3aed', rim: '#4c1d95', glyph: 'crown' }),
        accentColor: '#7c3aed',
    },
    {
        id: 'badge_journey_champions',
        key: 'journey_champions',
        nameEn: 'Master of Champions',
        namePt: 'Mestre dos Campeões',
        descEn: 'Cynthia and Blue, the Daily team and both in one day. Earned by finishing The two Champions journey.',
        descPt: 'Cynthia e Blue, o Time do dia e os dois num dia só. Conquistada ao concluir a jornada Os dois Campeões.',
        reqEn: 'The two Champions journey',
        reqPt: 'Jornada Os dois Campeões',
        category: 'journey',
        ...journeyBadge('champions'),
        Icon: createEmblemSvg({ id: 'emJourney6', shape: 'hexagon', from: '#fde68a', to: '#d97706', rim: '#78350f', glyph: 'crown' }),
        accentColor: '#d97706',
    },
    // ── Persona journeys (2026-11-05, trainer profile): a diamond — "yours" —
    // in the persona's type colour (Dragon, Electric, Psychic).
    {
        id: 'badge_persona_strategist',
        key: 'persona_strategist',
        nameEn: 'War Room',
        namePt: 'Sala de Guerra',
        descEn: 'The meta read, the threats checked, every set finished. Earned by finishing the Strategist journey.',
        descPt: 'O meta lido, as ameaças conferidas, cada set fechado. Conquistada ao concluir a jornada do Estrategista.',
        reqEn: 'Strategist journey',
        reqPt: 'Jornada do Estrategista',
        category: 'journey',
        ...journeyBadge('persona-strategist'),
        Icon: createEmblemSvg({ id: 'emPersona1', shape: 'diamond', from: '#a78bfa', to: '#6f35fc', rim: '#2e1065', glyph: 'target' }),
        accentColor: '#6f35fc',
    },
    {
        id: 'badge_persona_traveler',
        key: 'persona_traveler',
        nameEn: 'Gym Route',
        namePt: 'Rota dos Ginásios',
        descEn: 'Gyms scouted, types learnt, a team for the run. Earned by finishing the Traveler journey.',
        descPt: 'Ginásios estudados, tipos aprendidos, um time para a aventura. Conquistada ao concluir a jornada do Viajante.',
        reqEn: 'Traveler journey',
        reqPt: 'Jornada do Viajante',
        category: 'journey',
        ...journeyBadge('persona-traveler'),
        Icon: createEmblemSvg({ id: 'emPersona2', shape: 'diamond', from: '#fde047', to: '#ca8a04', rim: '#713f12', glyph: 'compass' }),
        accentColor: '#ca8a04',
    },
    {
        id: 'badge_persona_challenger',
        key: 'persona_challenger',
        nameEn: 'Daily Contender',
        namePt: 'Desafiante Diário',
        descEn: 'Three puzzles, three days in a row, a perfect quiz and a Champion down. Earned by finishing the Challenger journey.',
        descPt: 'Três puzzles, três dias seguidos, um quiz perfeito e um Campeão vencido. Conquistada ao concluir a jornada do Desafiante.',
        reqEn: 'Challenger journey',
        reqPt: 'Jornada do Desafiante',
        category: 'journey',
        ...journeyBadge('persona-challenger'),
        Icon: createEmblemSvg({ id: 'emPersona3', shape: 'diamond', from: '#f9a8d4', to: '#db2777', rim: '#831843', glyph: 'star' }),
        accentColor: '#db2777',
    },
    // ── Persona chapter 2 (2026-11-06, docs/plans/social-heart.md E)
    {
        id: 'badge_persona_strategist_2',
        key: 'persona_strategist_2',
        nameEn: "Strategy Professor",
        namePt: 'Professor de Estratégia',
        descEn: "Your teams in the tournament, your answers accepted. Earned by finishing the Strategist chapter 2.",
        descPt: 'Seus times no torneio, suas respostas aceitas. Conquistada ao concluir o capítulo 2 do Estrategista.',
        reqEn: 'Strategist chapter 2',
        reqPt: 'Capítulo 2 do Estrategista',
        category: 'journey',
        ...journeyBadge('persona-strategist-2'),
        Icon: createEmblemSvg({ id: 'emPersona4', shape: 'diamond', from: '#c4b5fd', to: '#5b21b6', rim: '#2e1065', glyph: 'people' }),
        accentColor: '#5b21b6',
    },
    {
        id: 'badge_persona_traveler_2',
        key: 'persona_traveler_2',
        nameEn: "Travel Log",
        namePt: 'Diário de Viagem',
        descEn: "Your case shared, a fellow traveler helped. Earned by finishing the Traveler chapter 2.",
        descPt: 'Seu estojo compartilhado, um colega de viagem ajudado. Conquistada ao concluir o capítulo 2 do Viajante.',
        reqEn: 'Traveler chapter 2',
        reqPt: 'Capítulo 2 do Viajante',
        category: 'journey',
        ...journeyBadge('persona-traveler-2'),
        Icon: createEmblemSvg({ id: 'emPersona5', shape: 'diamond', from: '#fef08a', to: '#a16207', rim: '#713f12', glyph: 'people' }),
        accentColor: '#a16207',
    },
    {
        id: 'badge_persona_challenger_2',
        key: 'persona_challenger_2',
        nameEn: "Rival",
        namePt: 'Rival',
        descEn: "A friend passed, a duel won, a podium reached. Earned by finishing the Challenger chapter 2.",
        descPt: 'Um amigo ultrapassado, um duelo vencido, um pódio. Conquistada ao concluir o capítulo 2 do Desafiante.',
        reqEn: 'Challenger chapter 2',
        reqPt: 'Capítulo 2 do Desafiante',
        category: 'journey',
        ...journeyBadge('persona-challenger-2'),
        Icon: createEmblemSvg({ id: 'emPersona6', shape: 'diamond', from: '#fbcfe8', to: '#be185d', rim: '#831843', glyph: 'people' }),
        accentColor: '#be185d',
    },
    {
        id: 'badge_persona_master_2',
        key: 'persona_master_2',
        nameEn: "Center Legend",
        namePt: 'Lenda do Centro',
        descEn: "A bit of every corner of the Pokémon Center. Earned by finishing the Master chapter 2.",
        descPt: 'Um pouco de cada canto do Centro Pokémon. Conquistada ao concluir o capítulo 2 do Mestre.',
        reqEn: 'Master chapter 2',
        reqPt: 'Capítulo 2 do Mestre',
        category: 'journey',
        ...journeyBadge('persona-master-2'),
        Icon: createEmblemSvg({ id: 'emPersona7', shape: 'diamond', from: '#e9d5ff', to: '#6d28d9', rim: '#2e1065', glyph: 'crown' }),
        accentColor: '#6d28d9',
    },
    // ── The social heart's own (2026-11-06): earned by the community, read by socialRecord
    {
        id: 'badge_weekly_champion',
        key: 'weekly_champion',
        nameEn: "Weekly Champion",
        namePt: 'Campeão da Semana',
        descEn: "The most voted team of a week. Earned by winning a Weekly tournament.",
        descPt: 'O time mais votado da semana. Conquistada ao vencer um Torneio da semana.',
        reqEn: "Win a Weekly tournament",
        reqPt: 'Vencer um Torneio da semana',
        category: 'social',
        ...markBadge('weeklyChampion'),
        Icon: createEmblemSvg({ id: 'emSocial1', shape: 'shield', from: '#fde68a', to: '#b45309', rim: '#78350f', glyph: 'crown' }),
        accentColor: '#b45309',
    },
    {
        id: 'badge_season_podium',
        key: 'season_podium',
        nameEn: "Season Podium",
        namePt: 'Pódio da Temporada',
        descEn: "Seven days of steady wins. Earned by finishing a Champion week in the top three.",
        descPt: 'Sete dias de vitórias firmes. Conquistada ao fechar uma semana do Campeão entre os três primeiros.',
        reqEn: "Top three of a Champion week",
        reqPt: 'Top 3 de uma semana do Campeão',
        category: 'social',
        ...markBadge('seasonPodium'),
        Icon: createEmblemSvg({ id: 'emSocial2', shape: 'shield', from: '#e5e7eb', to: '#6b7280', rim: '#1f2937', glyph: 'star' }),
        accentColor: '#6b7280',
    },
    {
        id: 'badge_professor',
        key: 'professor',
        nameEn: "Professor's Pick",
        namePt: 'Resposta do Professor',
        descEn: "Someone asked, you knew. Earned when an answer of yours is accepted.",
        descPt: 'Alguém perguntou, você sabia. Conquistada quando uma resposta sua é aceita.',
        reqEn: "An accepted answer",
        reqPt: 'Uma resposta aceita',
        category: 'social',
        ...markBadge('acceptedAnswer'),
        Icon: createEmblemSvg({ id: 'emSocial3', shape: 'circle', from: '#bae6fd', to: '#0369a1', rim: '#0c4a6e', glyph: 'speech' }),
        accentColor: '#0369a1',
    },
    // ── Champion Challenge (the trainer's official runs — utils/challengeRecord.js)
    {
        id: 'badge_challenge_double',
        key: 'challenge_double',
        nameEn: 'Double Crown',
        namePt: 'Coroa Dupla',
        descEn: 'Two champions, one day, two wins. Earned by beating Cynthia and Blue on the same day.',
        descPt: 'Dois campeões, um dia, duas vitórias. Conquistada ao vencer a Cynthia e o Blue no mesmo dia.',
        reqEn: 'Beat both champions in one day',
        reqPt: 'Vencer os dois campeões no mesmo dia',
        category: 'challenge',
        ...challengeBadge((c) => c.bothWonDays, 1),
        Icon: createEmblemSvg({ id: 'emChDouble', shape: 'shield', from: '#fde68a', to: '#eab308', rim: '#713f12', glyph: 'crown' }),
        accentColor: '#eab308',
    },
    {
        id: 'badge_challenge_daily_double',
        key: 'challenge_daily_double',
        nameEn: 'Daily Crown',
        namePt: 'Coroa do Dia',
        descEn: 'Same six as everyone else, and both champions down. Earned by beating Cynthia and Blue with the Daily team on the same day.',
        descPt: 'Os mesmos seis de todo mundo, e os dois campeões no chão. Conquistada ao vencer a Cynthia e o Blue com o Time do dia no mesmo dia.',
        reqEn: 'Both champions with the Daily team, one day',
        reqPt: 'Os dois campeões com o Time do dia, num dia',
        category: 'challenge',
        ...challengeBadge((c) => c.bothDailyWonDays, 1),
        Icon: createEmblemSvg({ id: 'emChDailyDouble', shape: 'hexagon', from: '#c4b5fd', to: '#7c3aed', rim: '#3b0764', glyph: 'swords' }),
        accentColor: '#7c3aed',
    },
    {
        id: 'badge_challenge_daily_double_5',
        key: 'challenge_daily_double_5',
        nameEn: 'Master of the Room',
        namePt: 'Dono da Sala',
        descEn: 'They know your footsteps by now. Earned by beating both champions with the Daily team on 5 different days.',
        descPt: 'Eles já reconhecem os seus passos. Conquistada ao vencer os dois campeões com o Time do dia em 5 dias diferentes.',
        reqEn: '5 days beating both with the Daily team',
        reqPt: '5 dias vencendo os dois com o Time do dia',
        category: 'challenge',
        ...challengeBadge((c) => c.bothDailyWonDays, 5),
        Icon: createEmblemSvg({ id: 'emChDailyDouble5', shape: 'diamond', from: '#a5b4fc', to: '#4f46e5', rim: '#1e1b4b', glyph: 'crown' }),
        accentColor: '#4f46e5',
    },
    {
        id: 'badge_challenge_sweep',
        key: 'challenge_sweep',
        nameEn: 'Grand Slam',
        namePt: 'Grand Slam',
        descEn: 'Every board, every champion, one day. Earned by winning all four official battles of a day — both champions, with the Daily team and with your own team.',
        descPt: 'Todos os rankings, todos os campeões, um dia. Conquistada ao vencer as quatro batalhas oficiais de um dia — os dois campeões, com o Time do dia e com um time seu.',
        reqEn: 'All four officials won in one day',
        reqPt: 'As quatro oficiais vencidas num dia',
        category: 'challenge',
        ...challengeBadge((c) => c.sweepDays, 1),
        Icon: createEmblemSvg({ id: 'emChSweep', shape: 'diamond', from: '#fef08a', to: '#f59e0b', rim: '#78350f', glyph: 'star' }),
        accentColor: '#f59e0b',
    },
    {
        id: 'badge_challenge_keystone',
        key: 'challenge_keystone',
        nameEn: 'Key Stone',
        namePt: 'Pedra-Chave',
        descEn: 'A bond answered with a bond. Earned by beating Steven and his Mega of the day.',
        descPt: 'Um vínculo respondido com outro. Conquistada ao vencer o Steven e a Mega do dia dele.',
        reqEn: 'Beat Steven',
        reqPt: 'Vencer o Steven',
        category: 'challenge',
        ...challengeBadge((c) => c.winsBy?.steven || 0, 1),
        Icon: createEmblemSvg({ id: 'emChKeystone', shape: 'circle', from: '#a5f3fc', to: '#0e7490', rim: '#164e63', glyph: 'keystone' }),
        accentColor: '#0e7490',
    },
    {
        id: 'badge_challenge_triple',
        key: 'challenge_triple',
        nameEn: 'Triple Crown',
        namePt: 'Coroa Tripla',
        descEn: 'Sinnoh, Kanto and Hoenn in a single day. Earned by beating Cynthia, Blue and Steven on the same day.',
        descPt: 'Sinnoh, Kanto e Hoenn num dia só. Conquistada ao vencer a Cynthia, o Blue e o Steven no mesmo dia.',
        reqEn: 'Beat all three champions in one day',
        reqPt: 'Vencer os três campeões no mesmo dia',
        category: 'challenge',
        ...challengeBadge((c) => c.tripleWonDays, 1),
        Icon: createEmblemSvg({ id: 'emChTriple', shape: 'hexagon', from: '#fef3c7', to: '#d97706', rim: '#78350f', glyph: 'crown' }),
        accentColor: '#d97706',
    },
    {
        id: 'badge_challenge_daily_10',
        key: 'challenge_daily_10',
        nameEn: 'Daily Team Ace',
        namePt: 'Ás do Time do Dia',
        descEn: 'A new team every day, and you make it work. Earned by winning 10 official battles with the Daily team.',
        descPt: 'Um time novo a cada dia, e você faz funcionar. Conquistada ao vencer 10 batalhas oficiais com o Time do dia.',
        reqEn: '10 wins with the Daily team',
        reqPt: '10 vitórias com o Time do dia',
        category: 'challenge',
        ...challengeBadge((c) => c.dailyTeamWins, 10),
        Icon: createEmblemSvg({ id: 'emChDaily10', shape: 'circle', from: '#5eead4', to: '#0d9488', rim: '#134e4a', glyph: 'calendar' }),
        accentColor: '#0d9488',
    },
    {
        id: 'badge_challenge_rivals_5',
        key: 'challenge_rivals_5',
        nameEn: 'Worthy Rival',
        namePt: 'Rival à Altura',
        descEn: 'Neither of them is a fluke anymore. Earned by beating Cynthia 5 times and Blue 5 times.',
        descPt: 'Nenhum dos dois é mais sorte. Conquistada ao vencer a Cynthia 5 vezes e o Blue 5 vezes.',
        reqEn: '5 wins over each champion',
        reqPt: '5 vitórias sobre cada campeão',
        category: 'challenge',
        ...challengeBadge(fewestWinsOverAChampion, 5),
        Icon: createEmblemSvg({ id: 'emChRivals5', shape: 'shield', from: '#fca5a5', to: '#dc2626', rim: '#7f1d1d', glyph: 'swords' }),
        accentColor: '#dc2626',
    },
    {
        id: 'badge_challenge_flawless',
        key: 'challenge_flawless',
        nameEn: 'Not a Scratch',
        namePt: 'Sem Arranhões',
        descEn: 'All six walked out of the battle. Earned by beating a champion without losing a Pokémon.',
        descPt: 'Os seis saíram da batalha de pé. Conquistada ao vencer um campeão sem perder nenhum Pokémon.',
        reqEn: 'Win with all six standing',
        reqPt: 'Vencer com os seis de pé',
        category: 'challenge',
        ...challengeBadge((c) => c.flawlessWins, 1),
        Icon: createEmblemSvg({ id: 'emChFlawless', shape: 'circle', from: '#bae6fd', to: '#0284c7', rim: '#0c4a6e', glyph: 'heart' }),
        accentColor: '#0284c7',
    },
    {
        id: 'badge_boulder',
        key: 'boulder',
        nameEn: 'Boulder Badge',
        namePt: 'Insígnia de Pedra',
        descEn: 'The first step of every Pokémon master. Earned by solving your 1st PokéPuzzle or Quiz.',
        descPt: 'O primeiro passo de todo mestre Pokémon. Conquistada ao resolver seu 1º PokéPuzzle ou Quiz.',
        reqEn: '1 PokéPuzzle or Quiz',
        reqPt: '1 PokéPuzzle ou Quiz',
        category: 'milestone',
        targetCount: 1,
        getProgress: (stats) => {
            const current = Math.max(stats.pokepuzzleWins || 0, stats.completedQuizzesCount || 0);
            return { current: Math.min(current, 1), target: 1, percent: current >= 1 ? 100 : 0 };
        },
        checkUnlocked: (stats) => (stats.pokepuzzleWins || 0) >= 1 || (stats.completedQuizzesCount || 0) >= 1,
        Icon: BoulderBadgeSvg,
        accentColor: '#64748b',
    },
    {
        id: 'badge_cascade',
        key: 'cascade',
        nameEn: 'Cascade Badge',
        namePt: 'Insígnia da Cascata',
        descEn: 'Fluidity and sharp intuition. Earned by solving 5 PokéPuzzles.',
        descPt: 'Fluidez e intuição aguçada. Conquistada ao resolver 5 PokéPuzzles.',
        reqEn: '5 PokéPuzzles',
        reqPt: '5 PokéPuzzles',
        category: 'pokepuzzle',
        targetCount: 5,
        getProgress: (stats) => {
            const current = stats.pokepuzzleWins || 0;
            return { current: Math.min(current, 5), target: 5, percent: Math.min(100, Math.round((current / 5) * 100)) };
        },
        checkUnlocked: (stats) => (stats.pokepuzzleWins || 0) >= 5,
        Icon: CascadeBadgeSvg,
        accentColor: '#0284c7',
    },
    {
        id: 'badge_thunder',
        key: 'thunder',
        nameEn: 'Thunder Badge',
        namePt: 'Insígnia do Trovão',
        descEn: 'Quick wit and energy. Earned by solving 15 PokéPuzzles.',
        descPt: 'Rapidez de raciocínio e energia. Conquistada ao resolver 15 PokéPuzzles.',
        reqEn: '15 PokéPuzzles',
        reqPt: '15 PokéPuzzles',
        category: 'pokepuzzle',
        targetCount: 15,
        getProgress: (stats) => {
            const current = stats.pokepuzzleWins || 0;
            return { current: Math.min(current, 15), target: 15, percent: Math.min(100, Math.round((current / 15) * 100)) };
        },
        checkUnlocked: (stats) => (stats.pokepuzzleWins || 0) >= 15,
        Icon: ThunderBadgeSvg,
        accentColor: '#eab308',
    },
    {
        id: 'badge_rainbow',
        key: 'rainbow',
        nameEn: 'Rainbow Badge',
        namePt: 'Insígnia do Arco-Íris',
        descEn: 'Chromatic mastery and dedication. Earned by solving 30 PokéPuzzles.',
        descPt: 'Maestria cromática e dedicação. Conquistada ao resolver 30 PokéPuzzles.',
        reqEn: '30 PokéPuzzles',
        reqPt: '30 PokéPuzzles',
        category: 'pokepuzzle',
        targetCount: 30,
        getProgress: (stats) => {
            const current = stats.pokepuzzleWins || 0;
            return { current: Math.min(current, 30), target: 30, percent: Math.min(100, Math.round((current / 30) * 100)) };
        },
        checkUnlocked: (stats) => (stats.pokepuzzleWins || 0) >= 30,
        Icon: RainbowBadgeSvg,
        accentColor: '#a855f7',
    },
    {
        id: 'badge_soul',
        key: 'soul',
        nameEn: 'Soul Badge',
        namePt: 'Insígnia da Alma',
        descEn: 'Grandmaster solver with an unwavering spirit of deduction. Earned by solving 50 PokéPuzzles!',
        descPt: 'Grande mestre com espírito inabalável de dedução. Conquistada ao solucionar 50 PokéPuzzles!',
        reqEn: '50 PokéPuzzles',
        reqPt: '50 PokéPuzzles',
        category: 'pokepuzzle',
        targetCount: 50,
        getProgress: (stats) => {
            const current = stats.pokepuzzleWins || 0;
            return { current: Math.min(current, 50), target: 50, percent: Math.min(100, Math.round((current / 50) * 100)) };
        },
        checkUnlocked: (stats) => (stats.pokepuzzleWins || 0) >= 50,
        Icon: SoulBadgeSvg,
        accentColor: '#ec4899',
    },
    {
        id: 'badge_marsh',
        key: 'marsh',
        nameEn: 'Marsh Badge',
        namePt: 'Insígnia do Pântano',
        descEn: 'Flawless generational knowledge. Earned by completing 1 Generation Quiz with 100% accuracy.',
        descPt: 'Conhecimento impecável de uma geração. Conquistada ao completar 1 Quiz com 100% de acerto.',
        reqEn: '1 Perfect Quiz (100%)',
        reqPt: '1 Quiz com 100%',
        category: 'quiz',
        targetCount: 1,
        getProgress: (stats) => {
            const current = stats.perfectQuizzesCount || 0;
            return { current: Math.min(current, 1), target: 1, percent: current >= 1 ? 100 : 0 };
        },
        checkUnlocked: (stats) => (stats.perfectQuizzesCount || 0) >= 1,
        Icon: MarshBadgeSvg,
        accentColor: '#ca8a04',
    },
    {
        id: 'badge_volcano',
        key: 'volcano',
        nameEn: 'Volcano Badge',
        namePt: 'Insígnia do Vulcão',
        descEn: 'A burning passion for Pokémon lore. Earned by completing 3 different Generation Quizzes.',
        descPt: 'Paixão ardente pelo universo Pokémon. Conquistada ao completar 3 gerações de Quizzes.',
        reqEn: '3 Generation Quizzes',
        reqPt: '3 Quizzes de Geração',
        category: 'quiz',
        targetCount: 3,
        getProgress: (stats) => {
            const current = stats.completedQuizzesCount || 0;
            return { current: Math.min(current, 3), target: 3, percent: Math.min(100, Math.round((current / 3) * 100)) };
        },
        checkUnlocked: (stats) => (stats.completedQuizzesCount || 0) >= 3,
        Icon: VolcanoBadgeSvg,
        accentColor: '#ea580c',
    },
    {
        id: 'badge_earth',
        key: 'earth',
        nameEn: 'Earth Badge',
        namePt: 'Insígnia da Terra',
        descEn: 'Highest regional honor. Earned by completing 6 Generation Quizzes or solving 75 PokéPuzzles.',
        descPt: 'A mais alta honraria da Liga. Conquistada ao completar 6 Quizzes ou solucionar 75 PokéPuzzles.',
        reqEn: '6 Quizzes or 75 Puzzles',
        reqPt: '6 Quizzes ou 75 Puzzles',
        category: 'milestone',
        targetCount: 6,
        getProgress: (stats) => {
            const quizProg = (stats.completedQuizzesCount || 0) / 6;
            const puzzleProg = (stats.pokepuzzleWins || 0) / 75;
            const best = Math.max(quizProg, puzzleProg);
            const currentDisplay = (stats.completedQuizzesCount || 0) >= 6
                ? 6
                : stats.completedQuizzesCount || 0;
            return { current: currentDisplay, target: 6, percent: Math.min(100, Math.round(best * 100)) };
        },
        checkUnlocked: (stats) => (stats.completedQuizzesCount || 0) >= 6 || (stats.pokepuzzleWins || 0) >= 75,
        Icon: EarthBadgeSvg,
        accentColor: '#16a34a',
    },
    {
        id: 'badge_champion',
        key: 'champion',
        nameEn: 'Grand Champion Star',
        namePt: 'Estrela de Campeão',
        descEn: 'Supreme League Champion status. Earned by completing 8+ Generation Quizzes or 100 PokéPuzzles.',
        descPt: 'Status de Campeão Supremo da Liga. Conquistada com 8+ Quizzes de Geração ou 100 PokéPuzzles.',
        reqEn: '8 Quizzes or 100 Puzzles',
        reqPt: '8 Quizzes ou 100 Puzzles',
        category: 'master',
        targetCount: 8,
        getProgress: (stats) => {
            const quizProg = (stats.completedQuizzesCount || 0) / 8;
            const puzzleProg = (stats.pokepuzzleWins || 0) / 100;
            const best = Math.max(quizProg, puzzleProg);
            return { current: stats.completedQuizzesCount || 0, target: 8, percent: Math.min(100, Math.round(best * 100)) };
        },
        checkUnlocked: (stats) => (stats.completedQuizzesCount || 0) >= 8 || (stats.pokepuzzleWins || 0) >= 100,
        Icon: ChampionBadgeSvg,
        accentColor: '#818cf8',
    },
    {
        id: 'badge_streak_7',
        key: 'streak_7',
        nameEn: 'Flame of Consistency',
        namePt: 'Chama da Constância',
        descEn: 'Eternal flame of discipline. Earned by maintaining a 7-day Trainer streak.',
        descPt: 'Chama eterna da disciplina. Conquistada ao atingir uma sequência de 7 dias consecutivos.',
        reqEn: '7-day Streak',
        reqPt: 'Sequência de 7 dias',
        category: 'streak',
        targetCount: 7,
        getProgress: (stats) => {
            const streak = Math.max(stats.currentStreak || 0, stats.bestStreak || 0);
            return { current: Math.min(streak, 7), target: 7, percent: Math.min(100, Math.round((streak / 7) * 100)) };
        },
        checkUnlocked: (stats) => Math.max(stats.currentStreak || 0, stats.bestStreak || 0) >= 7,
        Icon: FlameStreakBadgeSvg,
        accentColor: '#f97316',
    },
    // ── Days active (distinct days the app was opened — useAuthStore.activeDays)
    {
        id: 'badge_days_3',
        key: 'days_3',
        nameEn: 'Rookie Trainer',
        namePt: 'Treinador Novato',
        descEn: 'Every journey starts with a few steps. Earned by visiting on 3 different days.',
        descPt: 'Toda jornada começa com alguns passos. Conquistada ao visitar em 3 dias diferentes.',
        reqEn: '3 days active',
        reqPt: '3 dias ativos',
        category: 'activity',
        ...countBadge('activeDays', 3),
        Icon: createEmblemSvg({ id: 'emDays3', shape: 'circle', from: '#7dd3fc', to: '#0ea5e9', rim: '#0c4a6e', glyph: 'calendar' }),
        accentColor: '#0ea5e9',
    },
    {
        id: 'badge_days_10',
        key: 'days_10',
        nameEn: 'Regular Trainer',
        namePt: 'Treinador Assíduo',
        descEn: 'A familiar face around the region. Earned by visiting on 10 different days.',
        descPt: 'Um rosto conhecido na região. Conquistada ao visitar em 10 dias diferentes.',
        reqEn: '10 days active',
        reqPt: '10 dias ativos',
        category: 'activity',
        ...countBadge('activeDays', 10),
        Icon: createEmblemSvg({ id: 'emDays10', shape: 'hexagon', from: '#5eead4', to: '#0d9488', rim: '#134e4a', glyph: 'calendar' }),
        accentColor: '#14b8a6',
    },
    {
        id: 'badge_days_30',
        key: 'days_30',
        nameEn: 'Veteran Trainer',
        namePt: 'Treinador Veterano',
        descEn: 'A month of dedication to the craft. Earned by visiting on 30 different days.',
        descPt: 'Um mês de dedicação ao ofício. Conquistada ao visitar em 30 dias diferentes.',
        reqEn: '30 days active',
        reqPt: '30 dias ativos',
        category: 'activity',
        ...countBadge('activeDays', 30),
        Icon: createEmblemSvg({ id: 'emDays30', shape: 'shield', from: '#a5b4fc', to: '#6366f1', rim: '#312e81', glyph: 'calendar' }),
        accentColor: '#6366f1',
    },
    {
        id: 'badge_days_100',
        key: 'days_100',
        nameEn: 'Regional Legend',
        namePt: 'Lenda da Região',
        descEn: 'They tell stories about you in every town. Earned by visiting on 100 different days.',
        descPt: 'Contam histórias sobre você em cada cidade. Conquistada ao visitar em 100 dias diferentes.',
        reqEn: '100 days active',
        reqPt: '100 dias ativos',
        category: 'activity',
        ...countBadge('activeDays', 100),
        Icon: createEmblemSvg({ id: 'emDays100', shape: 'diamond', from: '#fde68a', to: '#d97706', rim: '#78350f', glyph: 'star' }),
        accentColor: '#f59e0b',
    },
    // ── Streak, the long tier
    {
        id: 'badge_streak_30',
        key: 'streak_30',
        nameEn: 'Eternal Flame',
        namePt: 'Chama Eterna',
        descEn: 'A fire that never goes out. Earned by reaching a 30-day Trainer streak.',
        descPt: 'Um fogo que nunca se apaga. Conquistada ao atingir uma sequência de 30 dias.',
        reqEn: '30-day Streak',
        reqPt: 'Sequência de 30 dias',
        category: 'streak',
        targetCount: 30,
        getProgress: (stats) => {
            const streak = Math.max(stats.currentStreak || 0, stats.bestStreak || 0);
            return { current: Math.min(streak, 30), target: 30, percent: Math.min(100, Math.round((streak / 30) * 100)) };
        },
        checkUnlocked: (stats) => Math.max(stats.currentStreak || 0, stats.bestStreak || 0) >= 30,
        Icon: createEmblemSvg({ id: 'emStreak30', shape: 'shield', from: '#fca5a5', to: '#dc2626', rim: '#7f1d1d', glyph: 'flame' }),
        accentColor: '#dc2626',
    },
    // ── Teams saved (useFirestoreTeamsStore.savedTeams)
    {
        id: 'badge_teams_1',
        key: 'teams_1',
        nameEn: 'First Squad',
        namePt: 'Primeira Equipe',
        descEn: 'Six partners, one plan. Earned by saving your first team.',
        descPt: 'Seis parceiros, um plano. Conquistada ao salvar seu primeiro time.',
        reqEn: '1 saved team',
        reqPt: '1 time salvo',
        category: 'teams',
        ...countBadge('teamsCount', 1),
        Icon: createEmblemSvg({ id: 'emTeams1', shape: 'circle', from: '#fca5a5', to: '#ef4444', rim: '#7f1d1d', glyph: 'pokeball' }),
        accentColor: '#ef4444',
    },
    {
        id: 'badge_teams_5',
        key: 'teams_5',
        nameEn: 'Strategist',
        namePt: 'Estrategista',
        descEn: 'A plan for every matchup. Earned by keeping 5 saved teams.',
        descPt: 'Um plano para cada confronto. Conquistada ao manter 5 times salvos.',
        reqEn: '5 saved teams',
        reqPt: '5 times salvos',
        category: 'teams',
        ...countBadge('teamsCount', 5),
        Icon: createEmblemSvg({ id: 'emTeams5', shape: 'hexagon', from: '#93c5fd', to: '#2563eb', rim: '#1e3a8a', glyph: 'pokeball' }),
        accentColor: '#2563eb',
    },
    {
        id: 'badge_teams_15',
        key: 'teams_15',
        nameEn: 'Team Architect',
        namePt: 'Arquiteto de Times',
        descEn: 'A whole box of battle-ready squads. Earned by keeping 15 saved teams.',
        descPt: 'Uma caixa inteira de times prontos para batalha. Conquistada ao manter 15 times salvos.',
        reqEn: '15 saved teams',
        reqPt: '15 times salvos',
        category: 'teams',
        ...countBadge('teamsCount', 15),
        Icon: createEmblemSvg({ id: 'emTeams15', shape: 'shield', from: '#d8b4fe', to: '#9333ea', rim: '#4c1d95', glyph: 'pokeball' }),
        accentColor: '#9333ea',
    },
    // ── Forum messages (own posts, counted server-side)
    {
        id: 'badge_forum_1',
        key: 'forum_1',
        nameEn: 'First Words',
        namePt: 'Primeiras Palavras',
        descEn: 'Hello, region! Earned by posting your first message on the forum.',
        descPt: 'Olá, região! Conquistada ao publicar sua primeira mensagem no fórum.',
        reqEn: '1 forum message',
        reqPt: '1 mensagem no fórum',
        category: 'forum',
        ...countBadge('forumMessages', 1),
        Icon: createEmblemSvg({ id: 'emForum1', shape: 'circle', from: '#86efac', to: '#16a34a', rim: '#14532d', glyph: 'speech' }),
        accentColor: '#22c55e',
    },
    {
        id: 'badge_forum_10',
        key: 'forum_10',
        nameEn: 'Community Voice',
        namePt: 'Voz da Comunidade',
        descEn: 'Your takes are part of the meta now. Earned by posting 10 forum messages.',
        descPt: 'Suas opiniões já fazem parte do meta. Conquistada ao publicar 10 mensagens no fórum.',
        reqEn: '10 forum messages',
        reqPt: '10 mensagens no fórum',
        category: 'forum',
        ...countBadge('forumMessages', 10),
        Icon: createEmblemSvg({ id: 'emForum10', shape: 'hexagon', from: '#67e8f9', to: '#0891b2', rim: '#164e63', glyph: 'speech' }),
        accentColor: '#06b6d4',
    },
    {
        id: 'badge_forum_50',
        key: 'forum_50',
        nameEn: 'League Orator',
        namePt: 'Orador da Liga',
        descEn: 'When you speak, the whole League listens. Earned by posting 50 forum messages.',
        descPt: 'Quando você fala, a Liga inteira escuta. Conquistada ao publicar 50 mensagens no fórum.',
        reqEn: '50 forum messages',
        reqPt: '50 mensagens no fórum',
        category: 'forum',
        ...countBadge('forumMessages', 50),
        Icon: createEmblemSvg({ id: 'emForum50', shape: 'diamond', from: '#f9a8d4', to: '#db2777', rim: '#831843', glyph: 'speech' }),
        accentColor: '#ec4899',
    },
    // ── Favourites (useFirestoreTeamsStore.favoritePokemons)
    {
        id: 'badge_favorites_25',
        key: 'favorites_25',
        nameEn: 'Collector',
        namePt: 'Colecionador',
        descEn: 'A Pokédex full of personal picks. Earned by favouriting 25 Pokémon.',
        descPt: 'Uma Pokédex cheia de escolhas pessoais. Conquistada ao favoritar 25 Pokémon.',
        reqEn: '25 favourite Pokémon',
        reqPt: '25 Pokémon favoritos',
        category: 'collection',
        ...countBadge('favoritesCount', 25),
        Icon: createEmblemSvg({ id: 'emFav25', shape: 'circle', from: '#fbcfe8', to: '#e11d48', rim: '#881337', glyph: 'heart' }),
        accentColor: '#e11d48',
    },
];

export const BADGES_BY_ID = BADGES_LIST.reduce((acc, badge) => {
    acc[badge.id] = badge;
    return acc;
}, {});

export const getBadgeById = (id) => BADGES_BY_ID[id] || null;

export const isBadgeUnlocked = (badgeId, stats) => {
    const badge = getBadgeById(badgeId);
    if (!badge || !stats) return false;
    return badge.checkUnlocked(stats);
};

/**
 * The Champion Challenge badges a battle just earned: locked with `before`,
 * unlocked with `after` (both utils/challengeRecord.js records) — the
 * challenge category and the journey that is all challenge. Most valuable
 * first is not attempted; the list order is the gallery's.
 */
export const challengeBadgesEarned = (before, after) => {
    if (!before || !after) return [];
    const champions = JOURNEYS_BY_ID.champions;
    const journeyDone = (record) => champions.missions.every((mission) => mission.done({ challenge: record }));
    return BADGES_LIST.filter((badge) => {
        if (badge.id === champions.badgeId) return !journeyDone(before) && journeyDone(after);
        if (badge.category !== 'challenge') return false;
        return !badge.checkUnlocked({ challenge: before }) && badge.checkUnlocked({ challenge: after });
    }).map((badge) => badge.id);
};
