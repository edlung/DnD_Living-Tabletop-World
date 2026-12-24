import type { Campaign, Hero, Sheet } from '../data.ts';
import { h, raw, type Html } from '../html.ts';
import { HIT_DIE } from '../levels.ts';
import {
  abilityMod,
  initiative,
  level,
  passivePerception,
  proficiency,
  saveBonus,
  skillBonus,
  spellPower,
  weaponRoll,
} from '../sheet.ts';
import { risesOwed } from '../rises.ts';
import { ABILITIES, ABILITY, ordinal, SKILLS, WEAPONS, signed } from '../words.ts';
import { circleName, spellDice, SPELLS, spellsOf } from '../player/spells.ts';
import { heroLink, qr } from '../dm/atlas.ts';
import { copyOf } from '../dm/hero-health.ts';
import { featuresAt, RECHARGE } from '../player/features.ts';
import { classLine } from '../player/subclass.ts';

/**
 * A hero's sheet on paper (offline Stage 1430, ADR 0087): one A4 page a hero, at the table's level,
 * with the boxes a pencil fills in — hit points, temporary ones, uses of the features, spell slots,
 * death saves, Hit Point Dice, coins — and the hero's QR code that opens the card on a phone. The
 * numbers are the card's own (`sheet.ts`, `features.ts`, `subclass.ts`).
 */
const boxes = (n: number): Html =>
  raw(
    `<span class="boxes${n > 6 ? ' is-long' : ''}">${'<span class="box" aria-hidden="true"></span>'.repeat(n)}</span>`,
  );

/** A spell in a few words for paper: its name and what is rolled or saved. */
function spellWords(
  sheet: Sheet,
  id: string,
  power: { attack: number; dc: number } | null,
): string {
  const spell = SPELLS[id];
  if (!spell || !power) return '';
  const dice = spellDice(sheet, id);
  const parts = [
    ...(spell.attack ? [`атака ${signed(power.attack)}`] : []),
    ...(spell.save ? [`спасбросок ${ABILITY[spell.save].short} Сл ${String(power.dc)}`] : []),
    ...(dice ? [`${spell.dice?.kind === 'heal' ? 'лечение' : 'урон'} ${dice}`] : []),
    ...(spell.concentration ? ['конц.'] : []),
  ];
  return parts.length ? `${spell.name} (${parts.join(', ')})` : spell.name;
}

export function heroSheet(campaign: Campaign, hero: Hero): Html {
  const s = hero.sheet;
  const power = spellPower(s);
  const features = featuresAt(s);
  const spells = spellsOf(s, hero.spells);
  // A hero who came from another story has their things and what stays with them in the copy (ADR 0122).
  const kept = copyOf(campaign.id, hero.key)?.state;
  const { found = [], lasting = [] } = (hero.own ? kept : undefined) ?? {};
  const owed = risesOwed(s, kept?.rises);
  const items = [
    ...hero.items,
    ...found.map(({ name, note = '' }) => ({ name, description: note })),
  ];
  const die = HIT_DIE[s.classes[0]?.classId ?? ''] ?? 8;
  const skills = Object.entries(SKILLS).sort((a, b) => a[1].name.localeCompare(b[1].name, 'ru'));
  // A hero of a high level has many features: their words go a step smaller so the sheet stays
  // one page (at the 20th level a Fighter's ran 8 % over).
  const words =
    features.reduce((n, f) => n + f.name.length + f.text.length, 0) +
    spells.reduce((n, sp) => n + spellWords(s, sp.id, power).length, 0) +
    items.reduce((n, item) => n + item.description.length, 0) +
    lasting.reduce((n, one) => n + one.title.length + one.text.length, 0);
  return h`<section class="print-page hero-sheet${words > 1500 ? ' is-dense' : ''}" aria-label="Лист героя: ${hero.name}">
    <header class="ps-head">
      ${hero.img ? h`<img class="ps-face" src="${hero.img.thumb ?? hero.img.src}" alt="" />` : ''}
      <div class="ps-title"><span class="ps-eyebrow">${campaign.title}</span><h2>${hero.name}</h2>
        <p>${classLine(s)}</p></div>
      <figure class="ps-qr">${qr(heroLink(campaign, hero), `QR-код листа героя ${hero.name}`)}<figcaption>Лист на телефоне</figcaption></figure>
    </header>
    <div class="ps-vitals">
      <div><b>${s.armorClass}</b><span>КД</span></div>
      <div class="is-write"><b>${s.hitPoints.max}</b><span>хиты, максимум</span><i>сейчас</i></div>
      <div class="is-write"><b>&nbsp;</b><span>временные хиты</span></div>
      <div><b>${s.speedFt}</b><span>футов</span></div>
      <div><b>${signed(initiative(s))}</b><span>инициатива</span></div>
      <div><b>${signed(proficiency(s))}</b><span>бонус мастерства</span></div>
      <div><b>${passivePerception(s)}</b><span>пасс. внимательность</span></div>
    </div>
    <div class="ps-cols">
      <div class="ps-col">
        <table class="ps-abilities"><thead><tr><th>Характеристика</th><th>Знач.</th><th>Мод.</th><th>Спас</th></tr></thead>
          <tbody>${ABILITIES.map((a) => h`<tr><th>${ABILITY[a].name}</th><td>${s.abilities[a]}</td><td><b>${signed(abilityMod(s, a))}</b></td><td>${s.savingThrows.includes(a) ? '● ' : ''}${signed(saveBonus(s, a))}</td></tr>`)}</tbody></table>
        <h3>Навыки <small>● владение · ◆ экспертиза</small></h3>
        <ul class="ps-skills">${skills.map(([id, skill]) => {
          const mark = s.skills.expertise.includes(id)
            ? '◆'
            : s.skills.proficient.includes(id)
              ? '●'
              : '';
          return h`<li><span>${mark} ${skill.name} <small>${ABILITY[skill.ability].short}</small></span><b>${signed(skillBonus(s, id))}</b></li>`;
        })}</ul>
        <h3>Отдых и спасение</h3>
        <p class="ps-line">Кости хитов (к${die}): ${boxes(level(s))}</p>
        ${campaign.noDeathSaves ? h`<p class="ps-line">0 хитов: без сознания; после боя — 1 хит</p>` : h`<p class="ps-line">Спасброски от смерти: успехи ${boxes(3)} провалы ${boxes(3)}</p>`}
        <p class="ps-line">Героическое вдохновение ${boxes(1)}</p>
        <p class="ps-line ps-coins">Монеты: зм <u></u> см <u></u> мм <u></u></p>
      </div>
      <div class="ps-col">
        <h3>Атаки${(s.attacksPerAction ?? 1) > 1 ? h` <small>${s.attacksPerAction ?? 1} за действие «Атака»</small>` : ''}</h3>
        <table class="ps-attacks"><tbody>${hero.weapons.map((w) => {
          const r = weaponRoll(s, w.id);
          const weapon = WEAPONS[w.id];
          return r && weapon
            ? h`<tr><th>${weapon.name}</th><td>${signed(r.attack)}</td><td>${r.damage} ${weapon.type}</td></tr>`
            : '';
        })}</tbody></table>
        <h3>Умения</h3>
        <ul class="ps-features">${features.map(
          (f) =>
            h`<li><b>${f.name}</b>${f.from ? h` <small>${f.from}</small>` : ''}. ${f.text}${f.uses ? h` <span class="ps-uses">${boxes(f.uses.max)} <small>${RECHARGE[f.uses.recharge]}</small></span>` : ''}</li>`,
        )}</ul>${owed.length ? h`<p class="ps-line ps-rise">${owed.map((at, i) => h`${i ? ', ' : ''}${ordinal(at)}`)} уровень, на выбор: +2 к одной характеристике, по +1 к двум или черта <u></u></p>` : ''}
        ${
          power && spells.length
            ? h`<h3>Заклинания <small>атака ${signed(power.attack)} · Сл ${power.dc}</small></h3>
          <p class="ps-line ps-slots">Ячейки: ${s.spellSlots.max.map((n, i) => (n > 0 ? h`<span>${i + 1} кр. ${boxes(n)}</span>` : ''))}</p>
          ${[...new Set(spells.map((sp) => SPELLS[sp.id]?.level ?? 0))].map(
            (circle) =>
              h`<p class="ps-line ps-circle"><b>${circleName(circle)}.</b> ${spells
                .filter((sp) => (SPELLS[sp.id]?.level ?? 0) === circle)
                .map((sp) => spellWords(s, sp.id, power))
                .join('; ')}.</p>`,
          )}`
            : ''
        }
        ${items.length ? h`<h3>Снаряжение</h3><ul class="ps-items">${items.map((item) => h`<li><b>${item.name}.</b>${item.description && item.description !== item.name ? h` ${item.description}` : ''}</li>`)}</ul>` : ''}
        ${lasting.length ? h`<h3>Из прошлых историй</h3><ul class="ps-items">${lasting.map((one) => h`<li><b>${one.title}.</b> ${one.text}</li>`)}</ul>` : ''}
      </div>
    </div>
  </section>`;
}
