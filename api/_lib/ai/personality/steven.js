/**
 * Steven's manners — Cynthia's shape (`cynthia.js`), his own ace. A collector
 * who plays it calm and correct; his character is in his lines, not his odds.
 */
export const STEVEN = {
    id: 'steven',
    /**
     * Never switched out voluntarily, and sent in last while anyone else
     * stands. His ace is the Mega of the day (`challenge/megaPool.js`), passed
     * to `decide` as `aceSpecies` by its base form and recognised by it after
     * it Mega Evolves (`../ace.js`); Metagross — Sunday's — is the fallback.
     */
    aceSpecies: 'Metagross',
    coldLead: 2,
    coldRecoilPenalty: 8,
    coldInaccuracyPenalty: 10,
};
