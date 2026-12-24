import type { Campaign, Encounter, StatBlock } from '../data.ts';
import { h, icon, raw, type Html } from '../html.ts';
import { chosenLevel } from '../party.ts';
import { isOwnFight } from './own-fight.ts';
import { plural } from '../words.ts';

/**
 * What the book counted a fight to be (offline Stage 1640, ADR 0104): said to the DM before the
 * fight — for how many heroes of which level, how long, what it costs — and a foe's moves beside
 * its attacks. The count is the pack's (`fight/balance.ts`), or the device's own for a party
 * whose classes the DM changed (`fight-recount.ts`, offline Stage 1760).
 */
export function gaugeLine(campaign: Campaign, encounter: Encounter): Html {
  const gauge = encounter.gauge;
  if (!gauge) return raw('');
  const table = chosenLevel(campaign);
  const rounds = Math.round(gauge.rounds);
  const other =
    table > gauge.level
      ? `Стол сейчас на ${String(table)}-м уровне — бой пройдёт легче.`
      : table < gauge.level
        ? `Стол сейчас на ${String(table)}-м уровне — бой будет тяжелее: книга ведёт этот вечер на ${String(gauge.level)}-м.`
        : '';
  return h`<p class="fight-gauge" data-kind="${gauge.kind}">${icon('sword')}<span><b>${isOwnFight(encounter.key) ? '' : gauge.kind === 'final' ? 'Финальный бой книги: трудный.' : 'Обычный бой.'}</b>
    Расчёт для ${gauge.heroes} ${plural(gauge.heroes, 'героя', 'героев', 'героев')} ${gauge.level}-го уровня: около ${rounds} ${plural(rounds, 'раунда', 'раундов', 'раундов')}, отнимет ${
      gauge.loss >= 50
        ? 'больше половины'
        : gauge.loss >= 40
          ? 'почти половину'
          : gauge.loss >= 25
            ? 'около трети'
            : 'малую часть'
    } хитов партии. ${gauge.recounted ? 'Пересчитан под героев за этим столом. ' : ''}${other}</span></p>`;
}

/** A foe's moves, under its attacks: on the fight's page and on the foe's slip. */
export function movesList(stats: StatBlock, name: string): Html {
  const moves = stats.moves ?? [];
  if (!moves.length) return raw('');
  return h`<section class="foe-moves"><h4>Приёмы</h4><ul>${moves.map(
    (move) =>
      h`<li><b>${move.name}.</b> ${move.text}${
        move.id === 'heavy'
          ? h` <button type="button" class="ref roll" data-act="roll" data-formula="1к6" data-label="${name}: перезарядка (5–6)">к6</button>`
          : ''
      }</li>`,
  )}</ul></section>`;
}
