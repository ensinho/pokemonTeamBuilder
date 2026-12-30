// The name of the place Back lands on, from its app path. First match wins, so
// a detail (`/moves/x`) sits above its list (`/moves`).
const PLACES = [
    [/^\/$/, 'Voltar ao início', 'Back to home'],
    [/^\/pokemon\//, 'Voltar ao Pokémon', 'Back to Pokémon'],
    [/^\/pokedex/, 'Voltar à Pokédex', 'Back to Pokédex'],
    [/^\/builder/, 'Voltar ao construtor', 'Back to builder'],
    [/^\/moves\//, 'Voltar ao movimento', 'Back to move'],
    [/^\/moves/, 'Voltar aos movimentos', 'Back to moves'],
    [/^\/abilities\//, 'Voltar à habilidade', 'Back to ability'],
    [/^\/abilities/, 'Voltar às habilidades', 'Back to abilities'],
    [/^\/items\//, 'Voltar ao item', 'Back to item'],
    [/^\/items/, 'Voltar aos itens', 'Back to items'],
    [/^\/types\//, 'Voltar ao tipo', 'Back to type'],
    [/^\/types/, 'Voltar à tabela de tipos', 'Back to type chart'],
    [/^\/meta\//, 'Voltar ao uso do Pokémon', 'Back to Pokémon usage'],
    [/^\/meta/, 'Voltar ao meta', 'Back to meta'],
    [/^\/best-teams/, 'Voltar aos melhores times', 'Back to best teams'],
    [/^\/tournaments\/team/, 'Voltar ao time', 'Back to team'],
    [/^\/tournaments/, 'Voltar aos torneios', 'Back to tournaments'],
    [/^\/t\//, 'Voltar ao time', 'Back to team'],
    [/^\/teams\//, 'Voltar ao time', 'Back to team'],
    [/^\/favorites\?.*tab=pokemon/, 'Voltar aos favoritos', 'Back to favorites'],
    [/^\/(favorites|teams)/, 'Voltar aos meus times', 'Back to my teams'],
    [/^\/damage-calculator/, 'Voltar à calculadora', 'Back to calculator'],
    [/^\/speed-tiers/, 'Voltar às velocidades', 'Back to speed tiers'],
    [/^\/gyms/, 'Voltar aos ginásios', 'Back to gyms'],
    [/^\/guides\//, 'Voltar ao guia', 'Back to guide'],
    [/^\/guides/, 'Voltar aos guias', 'Back to guides'],
    [/^\/feed\?.*topic=/, 'Voltar ao tópico', 'Back to topic'],
    [/^\/feed/, 'Voltar ao fórum', 'Back to forum'],
    [/^\/games/, 'Voltar aos jogos', 'Back to games'],
    [/^\/pokepuzzle/, 'Voltar ao PokéPuzzle', 'Back to PokéPuzzle'],
    [/^\/challenge/, 'Voltar ao desafio', 'Back to challenge'],
    [/^\/tier-list/, 'Voltar à tier list', 'Back to tier list'],
    [/^\/quiz/, 'Voltar ao quiz', 'Back to quiz'],
    [/^\/journeys/, 'Voltar às jornadas', 'Back to journeys'],
    [/^\/friends/, 'Voltar aos amigos', 'Back to friends'],
    [/^\/battles/, 'Voltar às batalhas', 'Back to battles'],
    [/^\/profile/, 'Voltar ao perfil', 'Back to profile'],
];

/** An open forum post, as opposed to the forum's list: both live at `/feed`. */
export const isForumTopicPath = (path = '') => /^\/feed\?(.*&)?topic=/.test(path);

/**
 * Label for a back button given the app path it lands on (utils/navTrail.js).
 * With no path (a deep link) it is the caller's fallback — the name of the
 * parent list the button opens instead.
 */
export function backLabelFor(fromPath = '', pt = false, fallback = '') {
    if (!fromPath) return fallback || (pt ? 'Voltar' : 'Back');
    const place = PLACES.find(([pattern]) => pattern.test(fromPath));
    if (!place) return pt ? 'Voltar' : 'Back';
    return pt ? place[1] : place[2];
}
