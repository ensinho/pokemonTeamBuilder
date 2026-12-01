/**
 * Pure helpers for tracking which Trainer Badges have already been celebrated
 * with BadgeUnlockModal.
 *
 * Synced to both localStorage (`CELEBRATED_BADGES_KEY`) and the account's
 * preferences doc (`useAuthStore.celebratedBadges`) so completing a PokéPuzzle
 * or Quiz on a new device, after a sign-out/sign-in, or with badges earned
 * elsewhere never re-celebrates badges the trainer already owns.
 */

export const CELEBRATED_BADGES_KEY = 'ptb:celebratedBadges';

/**
 * Clean a raw stored value (array, Set, or junk) into a deduplicated array of
 * non-empty badge id strings.
 */
export function normalizeCelebratedBadges(raw) {
    const items = raw instanceof Set ? Array.from(raw) : Array.isArray(raw) ? raw : [];
    const seen = new Set();
    const out = [];
    for (const item of items) {
        if (typeof item !== 'string') continue;
        const clean = item.trim();
        if (!clean || seen.has(clean)) continue;
        seen.add(clean);
        out.push(clean);
    }
    return out;
}

/**
 * Union of two celebrated-badge lists. A badge celebrated on any device stays
 * celebrated everywhere.
 */
export function mergeCelebratedBadges(local, remote) {
    return normalizeCelebratedBadges([
        ...normalizeCelebratedBadges(local),
        ...normalizeCelebratedBadges(remote),
    ]);
}

/**
 * Pick at most one badge to celebrate after a completed game action.
 *
 * Rules:
 * - Never celebrate a badge already in `celebrated`.
 * - When `baselineUnlocked` (badges already unlocked before the action) is
 *   provided, never celebrate a badge that was already unlocked before.
 * - When `allowedCategories` is provided, only consider badges whose category
 *   belongs to the action that just happened (e.g. a PokéPuzzle win shouldn't
 *   ambush the player with an old saved-teams or forum badge).
 *
 * Returns `{ badge, unlockedIds }` where `unlockedIds` lists every currently
 * unlocked badge id so the caller can mark already-owned badges as celebrated
 * and prevent any backlog from drip-feeding on future completions.
 */
export function pickBadgeToCelebrate(badges = [], { celebrated = new Set(), baselineUnlocked = null, allowedCategories = null } = {}) {
    const celebratedSet = celebrated instanceof Set ? celebrated : new Set(normalizeCelebratedBadges(celebrated));
    const baselineSet = baselineUnlocked instanceof Set
        ? baselineUnlocked
        : Array.isArray(baselineUnlocked)
            ? new Set(baselineUnlocked)
            : null;
    const categorySet = allowedCategories instanceof Set
        ? allowedCategories
        : Array.isArray(allowedCategories)
            ? new Set(allowedCategories)
            : null;

    const unlockedIds = [];
    let picked = null;

    for (const badge of badges) {
        if (!badge?.isUnlocked) continue;
        unlockedIds.push(badge.id);
        if (picked) continue;
        if (celebratedSet.has(badge.id)) continue;
        if (baselineSet && baselineSet.has(badge.id)) continue;
        if (categorySet && !categorySet.has(badge.category)) continue;
        picked = badge;
    }

    return { badge: picked, unlockedIds };
}
