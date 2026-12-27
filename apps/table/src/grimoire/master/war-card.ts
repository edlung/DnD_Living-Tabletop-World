import type { Encounter } from '../../data.ts';
import { dmText } from '../../dm/cards.ts';
import { gaugeLine } from '../../dm/fight-gauge.ts';
import { foeBlocks } from '../../dm/fight-sheet.ts';
import { local } from '../../dm/fight-store.ts';
import { h, type Html } from '../../html.ts';
import { hush, seal } from '../kit.ts';
import { plate } from './plate.ts';
import type { Desk } from './desk.ts';

/** A fight before it begins: its field, the seal that lays it out, how hard it is, who stands there. */
export function warCard(desk: Desk, encounter: Encounter, step = false): Html {
  const { campaign } = desk;
  const state = local(campaign, encounter);
  const place = campaign.places[encounter.location]?.name ?? '';
  return h`${plate(desk, encounter.map?.src ?? null, place, null, true)}
    <div class="how"><div class="do1">${seal({ act: 'g-war', data: { key: encounter.key, ...(step ? { step: 1 } : {}) } }, state.ended ? 'Итог боя' : state.started ? 'Вернуться к полю' : 'Разложить поле', 'swords', { big: true, key: 'war' })}</div>
      ${gaugeLine(campaign, encounter)}${dmText(encounter.trigger)}<p><b>Противники.</b> Числа посчитаны под ваш отряд.</p>${hush(foeBlocks(encounter))}</div>`;
}
