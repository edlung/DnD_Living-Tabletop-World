import type { Sheet } from '../data.ts';
import { concentrationDc } from '../fight/rules.ts';
import { h } from '../html.ts';
import type { RollResult } from '../roll.ts';
import { saveBonus } from '../sheet.ts';
import { signed } from '../words.ts';
import { steadyHead } from './card-steady.ts';
import type { Kept } from './hero-state.ts';

/**
 * Concentration that is hurt (SRD 5.2.1): a Constitution save against 10 or half the damage. The card
 * knew the rule and only told it; now it asks for the throw and does what comes of it. A mark the
 * master's fight put on the hero is the master's to take off: the card says what to tell him.
 */
interface Hooks {
  readonly root: HTMLElement;
  readonly sheet: Sheet;
  readonly kept: () => Kept;
  /** Keeps the state and draws what shows it. */
  readonly change: (next: Kept) => void;
  /** The save thrown as the card's own is, or a line when it cannot be thrown. */
  readonly throwSave: (formula: string) => RollResult | string;
}

export const holding = (kept: Kept): boolean =>
  kept.concentrating === true || kept.fromDm?.concentrating === true;
export const letGo = (kept: Kept): Kept => {
  const next = { ...kept, concentrating: false };
  delete next.focus;
  return next;
};

export function bindFocus(o: Hooks): {
  readonly hurt: (amount: number) => void;
  readonly stop: () => void;
} {
  const slip = o.root.querySelector<HTMLElement>('.focus-ask');
  let dc = 0;
  let timer = 0;
  const show = (html: string | null) => {
    window.clearTimeout(timer);
    if (!slip) return;
    steadyHead(o.root, () => {
      slip.hidden = html === null;
      slip.innerHTML = html ?? '';
    });
  };
  const say = (words: string) => {
    show(h`<p>${words}</p>`.text);
    timer = window.setTimeout(() => {
      show(null);
    }, 6000);
  };
  const named = (kept: Kept) => (kept.focus ? `«${kept.focus}»` : 'заклинание');
  const onClick = (event: MouseEvent) => {
    if (!(event.target as Element).closest('[data-focus-throw]')) return;
    const result = o.throwSave(`1к20${signed(saveBonus(o.sheet, 'con')).replace('−', '-')}`);
    const kept = o.kept();
    if (typeof result !== 'string' && result.total >= dc) {
      say(`${String(result.total)} против ${String(dc)}: вы удержали ${named(kept)}.`);
      return;
    }
    const total =
      typeof result === 'string' ? '' : `${String(result.total)} против ${String(dc)}: `;
    const words = kept.fromDm?.concentrating ? ' Скажите мастеру.' : '';
    say(`${total}${named(kept)} прервано.${words}`);
    if (kept.concentrating) o.change(letGo(kept));
  };
  slip?.addEventListener('click', onClick);
  return {
    hurt: (amount) => {
      const kept = o.kept();
      if (!holding(kept) || amount <= 0) return;
      if (kept.hp === 0) {
        say(`Герой без сознания: ${named(kept)} прервано.`);
        if (kept.concentrating) o.change(letGo(kept));
        return;
      }
      dc = concentrationDc(amount);
      show(
        h`<p>Вы держите ${named(kept)}, и вас ранили. Спасбросок Телосложения, Сл ${dc}.</p><button type="button" class="roll-pill" data-focus-throw>Бросить</button>`
          .text,
      );
    },
    stop: () => {
      window.clearTimeout(timer);
      slip?.removeEventListener('click', onClick);
    },
  };
}
