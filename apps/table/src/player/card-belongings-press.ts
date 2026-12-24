import { isCondition } from '../fight/conditions.ts';
import { setExhaustion, exhaustionOf, toggleCondition } from './ailments.ts';
import type { Kept } from './hero-state.ts';
import { letGo } from './card-focus.ts';
import { dropFound, gainCoins, isCoin, spendCoins, spendRefusal, writeFound } from './purse.ts';

/**
 * The presses of offline Stage 1360 (ADR 0080) on the card's sheet: coins in and out, a found
 * thing written, changed or taken off, the conditions and Exhaustion marked, a call for a pause.
 */
export interface BelongingsSheet {
  readonly kept: Kept;
  readonly change: (next: Kept) => void;
  /** The keypad's number and what the sheet is about (a coin, a found thing's id). */
  readonly value: string;
  readonly arg: string;
  readonly slot: HTMLElement;
  /** Says a line on the open sheet (a refusal, an answer). */
  readonly say: (text: string) => void;
  readonly repaint: () => void;
  readonly close: () => void;
  readonly askPause: () => Promise<string>;
}

export function pressBelongings(what: string, target: HTMLElement, at: BelongingsSheet): boolean {
  const { kept } = at;
  switch (what) {
    case 'coin-apply': {
      const n = Number(at.value);
      if (!n || !isCoin(at.arg)) return true;
      if (target.dataset['kind'] === 'spend') {
        const why = spendRefusal(kept, at.arg, n);
        if (why) {
          at.say(why);
          return true;
        }
        at.change(spendCoins(kept, at.arg, n));
      } else {
        at.change(gainCoins(kept, at.arg, n));
      }
      at.close();
      return true;
    }
    case 'found-save': {
      const name = at.slot.querySelector<HTMLInputElement>('.found-name');
      const note = at.slot.querySelector<HTMLTextAreaElement>('.found-note');
      const ac = Number(at.slot.querySelector<HTMLSelectElement>('.found-ac')?.value ?? 0);
      if (!name?.value.trim()) {
        name?.setAttribute('aria-invalid', 'true');
        name?.focus();
        return true;
      }
      at.change(
        writeFound(kept, name.value, note?.value ?? '', target.dataset['arg'] || undefined, ac),
      );
      at.close();
      return true;
    }
    case 'found-drop':
      at.change(dropFound(kept, target.dataset['arg'] ?? ''));
      at.close();
      return true;
    case 'cond': {
      const id = target.dataset['arg'] ?? '';
      if (!isCondition(id)) return true;
      at.change(toggleCondition(kept, id));
      refocus(at, `[data-p="cond"][data-arg="${id}"]`);
      return true;
    }
    case 'exhaustion':
      at.change(setExhaustion(kept, exhaustionOf(kept) + Number(target.dataset['delta'] ?? 0)));
      refocus(at, `[data-p="exhaustion"][data-delta="${target.dataset['delta'] ?? ''}"]`);
      return true;
    case 'concentrating':
      at.change(kept.concentrating ? letGo(kept) : { ...kept, concentrating: true });
      refocus(at, '[data-p="concentrating"]');
      return true;
    case 'pause-send':
      target.setAttribute('disabled', '');
      void at.askPause().then(at.say);
      return true;
    default:
      return false;
  }
}

/** The sheet drawn again with the focus where the press was. */
function refocus(at: BelongingsSheet, selector: string): void {
  at.repaint();
  const again = at.slot.querySelector<HTMLElement>(selector);
  if (again && !again.hasAttribute('disabled')) again.focus();
  else at.slot.querySelector<HTMLElement>('.sheet-actions .is-primary')?.focus();
}
