/**
 * Barrel for the fluid shadow/ghost loading rigs (line + 3D bot).
 * Production code that wants to stay off the boot path imports through
 * `components/mascot/engine.js` (line) and `botEngine.js` (3D bot).
 */
export { LOADER_VIEW, LOADING_VARIANTS, loadingLineMarkup } from './loadingLine.js';
export { loadingBotMarkup } from './bot/loading.js';
