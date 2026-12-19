import { useTranslation } from '../../../hooks/useTranslation';
import { getBattleIcon, handleBattleSpriteError } from '../../../utils/battleSprites';
import { hpTone } from '../../../utils/battleState';
import { megaDisplayName } from '../../../hooks/useMegaStones';

/*
 * The teams beside a desktop's one screen (DsConsole `rails`) — app UI, not
 * the game: what the phone's Pokétch shows, always in view. The ranking in
 * the other rail is ChallengeRanking.
 */

function HpBar({ pct }) {
    return (
        <span className="challenge-team__hp" aria-hidden="true">
            <span className={`is-${hpTone(pct)}`} style={{ '--hp': pct / 100 }} />
        </span>
    );
}

/**
 * Both teams: yours with its HP (`mine`: `{species, hpPct, fainted}`), hers as
 * the dossier (`championRoster` + `hpPct`) — a silhouette (a "?" for the
 * wildcard) and "???" until each one is sent out, as on the phone's Pokétch — but
 * Steven's Mega of the day is announced, so it is drawn as its Mega from the start.
 * `active` marks who is on the field (its Mega forme counts): a species a
 * side, or a list of them — two in a double battle.
 */
const onFieldOf = (value) => [].concat(value || []);

export function ChallengeTeamsRail({ title, mine = [], foe = [], championName, active = {}, foeTitle = null }) {
    const { t } = useTranslation();
    const mineOut = onFieldOf(active.mine);
    const foeOut = onFieldOf(active.foe);
    return (
        <div className="challenge-teams">
            <h2 className="m-0 shrink-0 truncate text-sm">{title}</h2>
            <ul className="challenge-teams__grid m-0 list-none p-0">
                {mine.slice(0, 6).map((mon, index) => {
                    const icon = getBattleIcon(mon.species);
                    return (
                        // The team's order is fixed for the day.
                        <li
                            key={`${mon.species}-${index}`}
                            className={`challenge-team__mon rounded-lg bg-surface-raised ${mon.fainted ? 'is-fainted' : ''} ${mineOut.includes(mon.species) ? 'is-active' : ''}`}
                        >
                            {icon.url ? <img src={icon.url} alt="" width={40} height={30} loading="lazy" decoding="async" draggable="false" onError={(e) => handleBattleSpriteError(e, mon.species)} /> : <span />}
                            <span className="truncate text-xs font-medium">{mon.species}</span>
                            <HpBar pct={mon.fainted ? 0 : mon.hpPct ?? 100} />
                        </li>
                    );
                })}
            </ul>
            <h2 className="m-0 shrink-0 truncate text-sm">{foeTitle || t('challenge.poketch.dossier', { name: championName })}</h2>
            <ul className="challenge-teams__grid m-0 list-none p-0">
                {foe.map((mon, index) => {
                    // The Mega of the day (Steven) is announced: its Mega, never a "???".
                    const drawn = mon.mega || mon.species;
                    const icon = drawn ? getBattleIcon(drawn) : null;
                    const known = mon.revealed || Boolean(mon.mega);
                    const name = mon.mega ? megaDisplayName(mon.mega) : mon.revealed ? mon.species : t('challenge.poketch.unknown');
                    const onField = mon.revealed && foeOut.some((species) => [mon.species, mon.mega].includes(species));
                    return (
                        // Her sending order is fixed for the day.
                        <li
                            key={index}
                            className={`challenge-team__mon rounded-lg bg-surface-raised ${known ? 'is-revealed' : 'is-mystery'} ${mon.mega ? 'is-mega' : ''} ${mon.fainted ? 'is-fainted' : ''} ${onField ? 'is-active' : ''}`}
                        >
                            {icon?.url
                                ? <img src={icon.url} alt={name} width={40} height={30} loading="lazy" decoding="async" draggable="false" onError={(e) => handleBattleSpriteError(e, drawn)} />
                                : <span className="font-display text-sm text-muted" aria-label={name}>?</span>}
                            <span className={`truncate text-xs font-medium ${known ? '' : 'text-muted'}`}>{name}</span>
                            {mon.revealed && <HpBar pct={mon.fainted ? 0 : mon.hpPct ?? 100} />}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
