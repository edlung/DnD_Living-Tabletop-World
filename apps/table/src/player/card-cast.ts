import type { Sheet } from '../data.ts';
import { h, raw, type Html } from '../html.ts';
import { circleName, SPELLS } from './spells.ts';
import type { Kept } from './hero-state.ts';

/**
 * «Сотворить» (docs/GRIMOIRE_PLAN.md, step 7): one press spends the slot and takes the concentration
 * a spell asks for, where a player had to remember both. With slots of several circles the card asks
 * which. The throws stay on their own buttons: a spell is cast once and may be thrown for often.
 */
const spent = (kept: Kept, circle: number): number => kept.slots[circle - 1] ?? 0;

/** The circles a spell can be cast with now, and how many slots of each are left. */
export function circlesFor(
  sheet: Sheet,
  kept: Kept,
  id: string,
): readonly { readonly circle: number; readonly left: number }[] {
  const from = SPELLS[id]?.level ?? 0;
  return sheet.spellSlots.max.flatMap((max, i) => {
    const left = max - spent(kept, i + 1);
    return from > 0 && i + 1 >= from && left > 0 ? [{ circle: i + 1, left }] : [];
  });
}

/** A spell's own circle, or the lowest that has slots at all (a Warlock's are all of one). */
export function spendSlot(kept: Kept, circle: number): Kept {
  const slots = [...kept.slots];
  for (let i = 0; i < circle; i += 1) slots[i] = slots[i] ?? 0;
  slots[circle - 1] = spent(kept, circle) + 1;
  return { ...kept, slots };
}

/** One press on a candle, one slot: a burning one goes out, a dark one is lit again. */
export function turnSlot(kept: Kept, circle: number, dark: boolean, max: number): Kept {
  const slots = [...kept.slots];
  for (let i = 0; i < circle; i += 1) slots[i] = slots[i] ?? 0;
  slots[circle - 1] = Math.max(0, Math.min(max, spent(kept, circle) + (dark ? -1 : 1)));
  return { ...kept, slots };
}

/** The spell cast: what the card keeps after it, and what it says. */
export function castWith(
  sheet: Sheet,
  kept: Kept,
  id: string,
  circle: number,
  now = Date.now(),
): { readonly kept: Kept; readonly said: string } {
  const spell = SPELLS[id];
  if (!spell) return { kept, said: '' };
  const told = { ...kept, cast: { id, at: now } };
  const after = circle > 0 ? spendSlot(told, circle) : told;
  const left = (sheet.spellSlots.max[circle - 1] ?? 0) - spent(after, circle);
  const words =
    circle > 0 ? [`Ячейка ${String(circle)}-го круга погашена, осталось ${String(left)}.`] : [];
  // What is left to do: the slot alone hurts nobody.
  if (spell.attack) words.push('Теперь бросьте атаку.');
  else if (spell.dice)
    words.push(spell.dice.kind === 'heal' ? 'Теперь бросьте лечение.' : 'Теперь бросьте урон.');
  if (!spell.concentration) return { kept: after, said: words.join(' ') };
  const before = kept.concentrating ? kept.focus : undefined;
  words.push(
    before && before !== spell.name
      ? `Вы держите «${spell.name}», «${before}» прервано.`
      : 'Вы держите это заклинание.',
  );
  return { kept: { ...after, concentrating: true, focus: spell.name }, said: words.join(' ') };
}

/** The button on a spell's card; a cantrip needs none unless it asks for concentration. */
export function castButton(sheet: Sheet, kept: Kept, id: string): Html {
  const spell = SPELLS[id];
  if (!spell || (spell.level === 0 && !spell.concentration)) return raw('');
  const none = spell.level > 0 && circlesFor(sheet, kept, id).length === 0;
  return h`<button type="button" class="roll-pill is-cast" data-p="cast" data-id="${id}" ${none ? 'disabled' : ''}>${none ? 'Ячеек не осталось' : 'Сотворить'}</button>`;
}

/** The buttons follow the slots without the list being drawn again. */
export function paintCast(root: ParentNode, sheet: Sheet, kept: Kept): void {
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-p="cast"][data-id]')) {
    const id = button.dataset['id'] ?? '';
    const none = (SPELLS[id]?.level ?? 0) > 0 && circlesFor(sheet, kept, id).length === 0;
    button.disabled = none;
    (button.querySelector('span') ?? button).textContent = none ? 'Ячеек не осталось' : 'Сотворить';
  }
}

/** «Какой ячейкой?»: only when there is something to choose. */
export function castSheet(sheet: Sheet, kept: Kept, id: string): Html {
  const spell = SPELLS[id];
  return h`<p class="sheet-now"><b>${spell?.name ?? ''}</b></p>
    ${spell?.up ? h`<p class="sheet-hint">Ячейкой выше: ${spell.up}.</p>` : ''}
    <div class="cast-circles">${circlesFor(sheet, kept, id).map(
      ({ circle, left }) =>
        h`<button type="button" class="paper-btn" data-p="cast" data-id="${id}" data-circle="${circle}"><b>${circleName(circle)}</b> <small>осталось ${left}</small></button>`,
    )}</div>`;
}
