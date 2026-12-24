import type { Campaign } from '../data.ts';
import { h, icon, type Html } from '../html.ts';
import { marksOf, toggleFound, togglePlayed } from './path.ts';
import { outcomeAction } from './outcome.ts';

/** «Вечер сыгран» on the evening's last spread, beside the ribbon. */
export function playedButton(campaign: Campaign, chapter: number): Html {
  const on = marksOf(campaign).played.includes(chapter);
  return h`<button type="button" class="cast is-wide is-quiet played-mark" data-act="played" data-chapter="${chapter}" aria-pressed="${String(on)}">${icon('check')}<span>Вечер сыгран</span></button>`;
}

/** A press on the path's marks; true when it was one (the book redraws the spread). */
export function pathAction(campaign: Campaign, act: string, target: HTMLElement): boolean {
  if (act === 'played') {
    togglePlayed(campaign, Number(target.dataset['chapter'] ?? 0));
    return true;
  }
  if (act === 'found') {
    toggleFound(campaign, target.dataset['key'] ?? '');
    return true;
  }
  return outcomeAction(campaign, act, target);
}
