import type { Campaign } from '../../data.ts';
import { h, type Html } from '../../html.ts';
import type { Sides } from '../../roll.ts';
import { ornament, picture, sign } from '../kit.ts';
import { art, lookOf, type Look } from '../look.ts';
import { cx } from '../view.ts';

/**
 * The master's dice: a painted tray pushed out from under the book. The dice lie in it as they do in
 * the player's hand; what was taken lies written at the side, and two seals throw it, for the
 * master alone or before everyone. The workings are the table's own (`dm/tray.ts`): it finds its
 * parts by `data-…` and by the names of these boxes.
 */
const SIDES: readonly Sides[] = [4, 6, 8, 10, 12, 20, 100];
/** Two ten-sided ones throw a hundred where the book painted no pair of its own. */
const lying = (look: Look, s: Sides, own: Campaign['ui']): Html => {
  const pair = s === 100 && !look.dress;
  return h`<span class="${cx('die-lies', pair && 'is-pair')}">${picture(look.die(pair ? 10 : s, own))}${pair ? picture(look.die(10, own)) : ''}</span>`;
};
const NAMES: Partial<Record<Sides, string>> = { 100: '%' };

const cast = (where: 'self' | 'table', wax: string, words: string, under: string): Html =>
  h`<button type="button" class="seal big" data-where="${where}">${picture(art(`seal-${wax}`))}<span>${words}<small>${under}</small></span></button>`;

export function diceTray(campaign: Campaign): Html {
  const look = lookOf(campaign);
  return h`<section class="tray" aria-label="Кости мастера">
    <div class="tray-dice" role="group" aria-label="Взять кость">${SIDES.map(
      (s) =>
        h`<button type="button" class="die-button" data-die="${s}" aria-label="Взять к${s}">${lying(look, s, campaign.ui)}<i>${NAMES[s] ?? s}</i><b class="die-count" hidden></b></button>`,
    )}</div>
    <div class="tray-hand">
      <p class="tray-taken"><span>В руке</span><output class="tray-formula" aria-live="polite">к20</output></p>
      <div class="tray-mod" role="group" aria-label="Прибавить к броску"><button type="button" data-mod="-1" aria-label="Меньше">−</button><output class="tray-mod-value">+0</output><button type="button" data-mod="1" aria-label="Больше">+</button></div>
      <div class="tray-mode" role="group" aria-label="Преимущество или помеха"><button type="button" class="word" data-mode="advantage" aria-pressed="false">преимущество</button><button type="button" class="word" data-mode="disadvantage" aria-pressed="false">помеха</button></div>
      <button type="button" class="ink tray-clear" data-clear><span>Положить обратно</span></button>
    </div>
    <div class="tray-go">${cast('self', 'die', 'Бросить себе', 'видите только вы')}${cast('table', 'eye', 'Бросить на стол', 'видят все')}</div>
    <button type="button" class="ink tray-log-toggle" data-log aria-expanded="false">${sign('quill')}<span>Последние броски</span></button>
    <div class="tray-log" hidden>${ornament('line')}<div data-requests></div><ol></ol></div>
    <span class="tray-fold-word" hidden></span>
  </section>`;
}
