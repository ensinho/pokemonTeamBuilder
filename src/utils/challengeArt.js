import blueBattleUrl from '../assets/challenge/blue-battle.png';
import blueSheetUrl from '../assets/challenge/blue-overworld.png';
import cynthiaSheetUrl from '../assets/challenge/cynthia-overworld.png';
import protagonistSheetUrl from '../assets/challenge/protagonist-overworld.png';
import stevenBattleUrl from '../assets/challenge/steven-battle.png';
import stevenSheetUrl from '../assets/challenge/steven-overworld.png';
import { trainerSpriteUrl } from './challengeView';

/**
 * Overworld art for the Champion Challenge's room: two 4 × 4 RPG-Maker sheets
 * (rows down/left/right/up, four walking frames each), drawn as CSS sprites at
 * half their file size — so both characters come out at Black & White's
 * overworld scale, about 22 × 30 DS px.
 *
 * - **Cynthia**: fan sprite sheet by zedubstep (DeviantArt), supplied by Enzo
 *   on 2026-10-15. Drawn 2× (every DS pixel a 2 × 2 block); one cell is
 *   34 × 36 DS px, the cell both characters share.
 * - **The protagonist**: Hilbert's BW overworld sheet, supplied by Enzo on
 *   2026-10-16 (`protagonist-overworld.png`, 64 px cells). One cell is
 *   32 × 32 DS px, set inside the shared cell by `offset` so his feet stand
 *   where Cynthia's do; the sheet has no ground shadow, so the room draws one.
 *
 * - **Blue**: his HeartGold & SoulSilver overworld frames and battle pose, from
 *   the rip Enzo supplied on 2026-11-04 (`assets-src/challenge/blueSprite.png`, "ripped by
 *   ChrisX698"). The rip has three frames per row (down, up, right, left);
 *   `blue-overworld.png` is them laid out as Cynthia's sheet — her rows, her
 *   stand/step/stand/step columns, her ground shadow, drawn 2× — so it shares
 *   `CYNTHIA_SHEET`'s geometry. `blue-battle.png` is his first battle pose
 *   mirrored to face left on an 80 × 80 canvas, as Showdown's trainers are
 *   (Showdown has no Gen 4 Blue).
 * - **Steven**: the room walks the Black & White-scale frames of "Steven Hair"
 *   by kimmylube (`assets-src/challenge/steven/steven-overworld-kimmylube.png`),
 *   laid out as Cynthia's sheet the same way as Blue's — her rows, her columns,
 *   Blue's ground shadow, drawn 2×; facing right is facing left mirrored. The
 *   battle pose is "Steven Stone Re-Sprite" by StarsOverCotesa
 *   (`steven-battle.png`): a 2× sprite on a grey-green ground, cut out and
 *   brought to 1× on Blue's 80 × 80 canvas, already facing left. Supplied by
 *   Enzo on 2026-12-19, with "Steven" by aveontrainer (a 32 × 48 RPG-Maker
 *   sheet, too tall for the room's scale) and the ORAS portrait by
 *   JetFiremaster, both kept in `assets-src/challenge/steven/`.
 *
 * Credited in docs/modules/daily_challenge.md. The Pokémon and Cynthia's battle
 * sprite are Showdown's, as everywhere else in the app.
 */

/** One overworld cell, in DS pixels — both characters share it. */
export const ACTOR_CELL = { width: 34, height: 36 };

/** Columns 0 and 2 are both "standing"; 1 and 3 are the two steps. */
const FRAMES = { stand: 0, stepA: 1, stepB: 3 };
const ROWS = { down: 0, left: 1, right: 2, up: 3 };

export const CYNTHIA_SHEET = {
    url: cynthiaSheetUrl,
    /** The whole sheet in DS pixels (the file is twice this). */
    width: 136,
    height: 144,
    cell: ACTOR_CELL,
    offset: { x: 0, y: 0 },
    row: ROWS,
    col: FRAMES,
};

/** Blue, cut to Cynthia's layout: the same sheet, cell and offset. */
export const BLUE_SHEET = { ...CYNTHIA_SHEET, url: blueSheetUrl };

/** Steven, cut to Cynthia's layout like Blue. */
export const STEVEN_SHEET = { ...CYNTHIA_SHEET, url: stevenSheetUrl };

/**
 * Each champion's art: the room's sheet, the trainer on the far platform before
 * the send-out (`battle`), and the VS card's portrait (`versus`).
 */
export const CHAMPION_ART = {
    cynthia: { sheet: CYNTHIA_SHEET, battle: trainerSpriteUrl('cynthia-gen4'), versus: trainerSpriteUrl('cynthia') },
    blue: { sheet: BLUE_SHEET, battle: blueBattleUrl, versus: blueBattleUrl },
    steven: { sheet: STEVEN_SHEET, battle: stevenBattleUrl, versus: stevenBattleUrl },
};

export const championArt = (championId) => CHAMPION_ART[championId] || CHAMPION_ART.cynthia;

export const PLAYER_SHEET = {
    url: protagonistSheetUrl,
    /** The whole sheet in DS pixels (the file is 256 × 256). */
    width: 128,
    height: 128,
    cell: { width: 32, height: 32 },
    /** Where his cell sits in the shared one: centred, feet on Cynthia's line. */
    offset: { x: 1, y: 4 },
    row: ROWS,
    col: FRAMES,
};

/** The inline style that shows one frame of a sheet (`.ds-sheet`). */
export const sheetStyle = (sheet, facing = 'down', frame = 'stand') => ({
    backgroundImage: `url(${sheet.url})`,
    '--sheet-w': sheet.width,
    '--sheet-h': sheet.height,
    '--cell-w': sheet.cell.width,
    '--cell-h': sheet.cell.height,
    '--cell-x': sheet.offset.x,
    '--cell-y': sheet.offset.y,
    '--sheet-col': sheet.col[frame] ?? sheet.col.stand,
    '--sheet-row': sheet.row[facing] ?? sheet.row.down,
});
