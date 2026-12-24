import type { Sheet } from '../data.ts';
import type { RollResult } from '../roll.ts';
import { critFrom, keptD20 } from './subclass.ts';

/**
 * A critical hit on the phone (SRD 5.2.1: the attack's damage dice are rolled twice). The blow says
 * «Критическое попадание! Бросьте урон», so the button under it must already throw the doubled dice,
 * those of Sneak Attack and of the other dice added to a blow as well. It holds until the next
 * attack, two minutes at the longest: damage thrown later belongs to another blow.
 */
const HOLDS_MS = 120_000;
/** The features whose dice are a part of the blow's damage. */
const WITH_THE_BLOW = new Set([
  ...['sneak-attack', 'favored-enemy', 'hunters-prey', 'radiant-strikes'],
  ...['brutal-strike', 'frenzy'],
]);

let blow: { readonly title: string; readonly at: number } | null = null;

const waiting = (): string | null => (blow && Date.now() - blow.at < HOLDS_MS ? blow.title : null);

/** Hears every attack: a critical one waits for its damage, any other ends the waiting. */
export function heardAttack(sheet: Sheet, label: string, result: RollResult): void {
  const title = /^(.+): атака$/.exec(label)?.[1];
  if (!title) return;
  const face = keptD20(result);
  blow = face !== null && face >= critFrom(sheet) ? { title, at: Date.now() } : null;
}

export const doubled = (formula: string): string =>
  formula.replace(
    /(\d+)к(\d+)/g,
    (_all, count: string, sides: string) => `${String(2 * Number(count))}к${sides}`,
  );

/** The dice as they fall now: twice as many when they belong to the critical blow. */
export function damageNow(label: string, formula: string, feature?: string): string {
  const title = waiting();
  const part =
    title !== null && (label === `${title}: урон` || (!!feature && WITH_THE_BLOW.has(feature)));
  return part ? doubled(formula) : formula;
}

/** The buttons say what they will throw. */
export function paintCrit(root: ParentNode): void {
  for (const button of root.querySelectorAll<HTMLElement>('[data-combat]')) {
    const { label = '', id } = button.dataset;
    const words = button.querySelector<HTMLElement>('span') ?? button;
    const plain = button.dataset['plain'] ?? words.textContent;
    const said = damageNow(label, plain, id) === plain ? plain : `${doubled(plain)} · крит`;
    if (words.textContent !== said) words.textContent = said;
    button.classList.toggle('is-crit', said !== plain);
    if (said === plain) delete button.dataset['plain'];
    else button.dataset['plain'] = plain;
  }
}
