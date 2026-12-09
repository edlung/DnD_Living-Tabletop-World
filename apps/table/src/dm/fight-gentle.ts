import type { Campaign } from '../data.ts';
import { h, type Html } from '../html.ts';
import type { FightState } from '../link.ts';
import { heal } from './fight-state.ts';

/**
 * A fight in a book that rolls no death saving throws (`Campaign.noDeathSaves`, playtest
 * 2026-12-09, finding 7): a hero at 0 hit points lies unconscious and rises with 1 when the fight
 * ends. The book lifts the heroes whose hit points it keeps itself; a hero with a phone presses
 * «Встать с 1 хитом» on the card (the phone owns its hit points, ADR 0088), and the fight's
 * summary reminds of it.
 */
export const DOWN_WORD = 'Без сознания: встанет после боя с 1 хитом';

const down = (state: FightState, byDm: boolean) =>
  state.fighters.filter((f) => f.kind === 'hero' && f.hp === 0 && (f.byDm ?? false) === byDm);

/** The fight ended: the heroes the book keeps rise with 1 hit point. */
export function riseAfter(campaign: Campaign, state: FightState): FightState {
  if (!campaign.noDeathSaves) return state;
  return down(state, true).reduce((next, f) => heal(next, f.id, 1), state);
}

/** The summary's reminder for the heroes whose phones still say 0. */
export function downNote(campaign: Campaign, state: FightState): Html | '' {
  if (!campaign.noDeathSaves) return '';
  const names = down(state, false).map((f) => f.name);
  if (!names.length) return '';
  return h`<p class="summary-note" role="note">В этой книге спасброски от смерти не бросают. ${names.join(', ')}: после боя ${names.length > 1 ? 'приходят' : 'приходит'} в себя с 1 хитом — игрок нажимает «Встать с 1 хитом» на своём телефоне.</p>`;
}
