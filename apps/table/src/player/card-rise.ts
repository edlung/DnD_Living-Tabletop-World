import type { Hero } from '../data.ts';
import { h, raw, type Html } from '../html.ts';
import { draftFor, pressed, riseOf, risePage, riseWords, type RiseDraft } from '../rise-page.ts';
import { mergeRises, readRises, risesNow, risesOwed, sameRises, type Rise } from '../rises.ts';
import { ordinal } from '../words.ts';
import { sayNext } from './card-keep.ts';
import { drawAnew } from '../redraw.ts';
import type { Kept } from './hero-state.ts';

/**
 * The player's own word on how the hero grew (ADR 0123): the question on the first page while a level
 * waits for it, the page it is answered on, and the master's word for a player who had no phone.
 */
export const RISE_WORD = 'rises';

/** The question on the first page; nothing when every level has its answer. */
export function riseCall(hero: Hero, kept: Kept): Html {
  const [at, ...more] = risesOwed(hero.sheet, kept.rises);
  if (at === undefined) return raw('');
  return h`<section class="panel rise-call" data-part="rise"><h2>Герой вырос: ${ordinal(at)} уровень</h2><p>Прибавьте к характеристикам или возьмите черту. Можно и после игры.${more.length ? h` Потом выберете и за ${more.map((x, i) => h`${i ? ', ' : ''}${ordinal(x)}`)}.` : ''}</p><p class="words"><button type="button" class="paper-btn is-primary" data-p="sheet" data-sheet="rise" data-arg="${at}">Выбрать</button></p></section>`;
}

/** What was chosen, beside the level in the diary, with a way to think again. */
export function riseList(hero: Hero, kept: Kept): Html {
  const mine = risesNow(hero.sheet, kept.rises);
  if (!mine.length) return raw('');
  return h`<ul class="rise-list">${mine.map((rise) => h`<li><span><b>${ordinal(rise.at)} уровень.</b> ${riseWords(rise)}.</span><button type="button" class="ink" data-p="sheet" data-sheet="rise" data-arg="${rise.at}" aria-label="Передумать: ${rise.at}-й уровень"><span>Передумать</span></button></li>`)}</ul>`;
}

export interface RiseHost {
  readonly open: (at: number) => void;
  readonly page: () => Html;
  /** A press on the page; true when it wrote the choice down and the card is to be drawn anew. */
  readonly press: (target: HTMLElement) => boolean;
}

export function bindRise(o: {
  readonly hero: Hero;
  readonly stateKey: string;
  readonly kept: () => Kept;
  readonly save: (next: Kept) => void;
}): RiseHost {
  const rises = (): readonly Rise[] => o.kept().rises ?? [];
  let draft: RiseDraft | null = null;
  return {
    open: (at) => {
      draft = draftFor(o.hero, rises(), at);
    },
    page: () => (draft ? risePage(o.hero, rises(), draft) : raw('')),
    press: (target) => {
      const { rise: what = '', id = '' } = target.dataset;
      if (!draft) return false;
      if (what !== 'keep') {
        draft = pressed(o.hero, rises(), draft, what, id);
        return false;
      }
      const rise = riseOf(o.hero, draft, Date.now());
      if (!rise) return false;
      const next = mergeRises(rises(), [rise]);
      o.save({ ...o.kept(), rises: next });
      if (!sameRises(rises(), next)) return false;
      sayNext(o.stateKey, `Записано: ${riseWords(rise)}. Передумать можно в «Дневнике», у уровня.`);
      return true;
    },
  };
}

/** The master's word: taken where it is newer than the player's own. */
export function risesHeard(
  o: {
    readonly hero: Hero;
    readonly stateKey: string;
    readonly kept: () => Kept;
    readonly save: (next: Kept) => void;
  },
  body: Readonly<Record<string, unknown>>,
): void {
  const mine = o.kept().rises;
  const next = mergeRises(mine, readRises(body['rises']));
  if (sameRises(mine, next)) return;
  o.save({ ...o.kept(), rises: next });
  const now = risesNow(o.hero.sheet, next);
  const fresh = now.filter((rise) => !(mine ?? []).some((was) => was.when === rise.when));
  if (!fresh.length) return;
  sayNext(o.stateKey, `Мастер записал, чем вырос герой: ${fresh.map(riseWords).join('; ')}.`);
  drawAnew();
}
