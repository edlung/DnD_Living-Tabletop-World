import type { Hero, Sheet } from '../data.ts';
import { h, raw, type Html } from '../html.ts';
import { spellPower } from '../sheet.ts';
import { ABILITY, signed } from '../words.ts';
import type { Kept } from './hero-state.ts';
import { castButton } from './card-cast.ts';
import { CAST, circleName, spellDice, SPELLS, spellsOf } from './spells.ts';
import { upcastRolls } from './upcast.ts';

/**
 * The spells on the hero's card (offline Stage 1470, ADR 0090): by circle, the cantrips first; each
 * circle's slots to mark beside its name; each spell with what it takes to cast, what it does, and
 * what the card rolls for it — the spell attack, the damage, the healing — or the saving throw its
 * target makes against the hero's spell save DC.
 */
export function slotRow(sheet: Sheet, kept: Kept, circle: number): Html {
  const max = sheet.spellSlots.max[circle - 1] ?? 0;
  if (circle === 0 || max === 0)
    return h`<div class="slot-row"><span>${circleName(circle)}</span></div>`;
  return h`<div class="slot-row"><span>${circleName(circle)}</span>${Array.from(
    { length: max },
    (_v, i) =>
      h`<button type="button" class="slot ${i < (kept.slots[circle - 1] ?? 0) ? 'is-spent' : ''}" data-p="slot" data-level="${circle - 1}" data-i="${i}" aria-pressed="${String(i < (kept.slots[circle - 1] ?? 0))}" aria-label="Ячейка ${circle} круга, ${i + 1} из ${max}"></button>`,
  )}</div>`;
}

function spellCard(
  sheet: Sheet,
  kept: Kept,
  entry: Hero['spells'][number] | { readonly id: string },
): Html {
  const spell = SPELLS[entry.id];
  const power = spellPower(sheet);
  if (!spell || !power) return raw('');
  const art = 'art' in entry ? entry.art : null;
  const dice = spellDice(sheet, entry.id);
  const tags = [
    CAST[spell.cast],
    spell.range,
    ...(spell.concentration ? ['концентрация'] : []),
    ...(spell.ritual ? ['ритуал'] : []),
  ];
  const each = spell.dice?.each ? ` · ${spell.dice.each}` : '';
  return h`<article class="spell${art ? '' : ' is-plain'}" data-spell="${entry.id}">${art ? h`<img src="${art.src}" alt="" />` : ''}<div><h3>${spell.name}</h3><p class="spell-cast">${tags.join(' · ')}</p><p>${spell.line}${spell.up ? h` <span class="spell-up">Ячейкой выше: ${spell.up}.</span>` : ''}</p></div>
    ${
      spell.attack || spell.save || dice || spell.level > 0 || spell.concentration
        ? h`<div class="spell-rolls">
      ${castButton(sheet, kept, entry.id)}
      ${spell.attack ? h`<button type="button" class="roll-pill" data-combat data-p="roll" data-formula="1к20${signed(power.attack).replace('−', '-')}" data-label="${spell.name}: атака" data-d20="1">Атака ${signed(power.attack)}</button>` : ''}
      ${spell.save ? h`<span class="spell-save">Спасбросок: ${ABILITY[spell.save].name} · Сл ${power.dc}</span>` : ''}
      ${dice && spell.dice ? h`<button type="button" ${spell.dice.kind === 'damage' ? 'data-combat' : ''} class="roll-pill ${spell.dice.kind === 'damage' ? 'is-damage' : ''}" data-p="roll" data-formula="${dice.replace('−', '-')}" data-label="${spell.dice.kind === 'damage' ? `${spell.name}: урон` : spell.name}">${spell.dice.kind === 'damage' ? 'Урон' : 'Лечение'} ${dice}${each}</button>` : ''}
      ${upcastRolls(sheet, entry.id).map(
        ([circle, roll]) =>
          h`<button type="button" ${spell.dice?.kind === 'damage' ? 'data-combat' : ''} class="roll-pill is-quiet upcast" data-p="roll" data-formula="${roll.replace('−', '-')}" data-label="${spell.name}: ячейкой ${String(circle)}-го круга">Ячейкой ${String(circle)}-го: ${roll}</button>`,
      )}
    </div>`
        : ''
    }</article>`;
}

export function spellsPanel(hero: Hero, kept: Kept): Html {
  const s = hero.sheet;
  const power = spellPower(s);
  const list = spellsOf(s, hero.spells);
  if (!power || list.length === 0) return raw('');
  const circles = [...new Set(list.map((entry) => SPELLS[entry.id]?.level ?? 0))];
  // Slots of the circles above the spells the card knows strengthen the ones it has.
  const higher = s.spellSlots.max
    .map((max, i) => ({ max, circle: i + 1 }))
    .filter(({ max, circle }) => max > 0 && !circles.includes(circle));
  return h`<section class="panel spell-book"><h2>Заклинания <small>атака ${signed(power.attack)} · Сл ${power.dc}</small></h2>
    <p class="sheet-hint">${
      s.classes[0]?.classId === 'warlock'
        ? 'Заговоры ячеек не тратят. Ячейки договора — все одного круга: любое заклинание творится такой ячейкой и усиливается до её круга. «Сотворить» погасит одну; короткий или долгий отдых вернёт все.'
        : 'Заговоры ячеек не тратят. «Сотворить» гасит ячейку и запоминает, если заклинание надо держать. Долгий отдых вернёт все ячейки.'
    }</p>
    ${circles.map(
      (circle) =>
        h`<div class="circle">${slotRow(s, kept, circle)}<div class="spells">${list
          .filter((entry) => (SPELLS[entry.id]?.level ?? 0) === circle)
          .map((entry) => spellCard(s, kept, entry))}</div></div>`,
    )}
    ${
      higher.length
        ? h`<div class="circle is-higher"><p class="sheet-hint">Ячейками старших кругов усиливайте заклинания, которые знаете: у каждого сказано, что прибавляет ячейка выше.</p>${higher.map(({ circle }) => slotRow(s, kept, circle))}</div>`
        : ''
    }
  </section>`;
}
