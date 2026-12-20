/**
 * The battle's pace, measured (2026-12-19, F2 · B0): how long a trainer waits
 * between a tap and the server's answer, turn by turn. The store keeps one
 * run's waits and sends their p50/p95 with `challenge_finish`
 * (docs/modules/analytics.md) — the baseline the plan's −30% is held to.
 */

/** The p-th percentile (nearest rank) of whole milliseconds, or null with none. */
export const percentile = (values, p) => {
    const sorted = values.filter(Number.isFinite).slice().sort((a, b) => a - b);
    if (!sorted.length) return null;
    const rank = Math.ceil((p / 100) * sorted.length);
    return Math.round(sorted[Math.min(sorted.length, Math.max(1, rank)) - 1]);
};

/** The finish event's pace fields: `{ wait_p50, wait_p95, waits }`. */
export const paceFields = (waits = []) => ({
    wait_p50: percentile(waits, 50),
    wait_p95: percentile(waits, 95),
    waits: waits.length,
});
