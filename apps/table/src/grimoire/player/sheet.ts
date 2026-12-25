import type { Ability, Campaign, Hero } from '../../data.ts';
import { h, icon, paragraphs, raw, type Html } from '../../html.ts';
import { goodsList } from '../../goods.ts';
import { MAX_LEVEL } from '../../levels.ts';
import { attacksPanel, pauseButton, SIDES, tvToggle } from '../../player/card.ts';
import { conditionRow, itemsPanel, pursePanel } from '../../player/card-belongings.ts';
import { jumpsNav } from '../../player/card-jumps.ts';
import { growthPlace } from '../../player/card-growth.ts';
import { helpChip } from '../../player/card-help.ts';
import { seatLight, welcome } from './welcome.ts';
import { featuresPanel, hpNote, inspirationChip, restPanel } from '../../player/card-parts.ts';
import { spellsPanel } from '../../player/card-spells.ts';
import { LED, levelLed } from '../../player/card-table.ts';
import { downMarkup, NO_SAVES } from '../../player/death.ts';
import { speedOf } from '../../player/ailments.ts';
import type { Kept } from '../../player/hero-state.ts';
import { classLine } from '../../player/subclass.ts';
import { annalsPanel } from '../../player/card-annals.ts';
import { aboutField, lastingPanel } from '../../player/card-own.ts';
import { riseCall, riseList } from '../../player/card-rise.ts';
import { acBonus } from '../../player/purse.ts';
import { NOTES_MAX } from '../../remote/kept.ts';
import { joinedRoom } from '../../remote/room.ts';
import {
  abilityMod,
  initiative,
  level,
  passivePerception,
  proficiency,
  saveBonus,
  skillBonus,
} from '../../sheet.ts';
import { soundOn } from '../../sound.ts';
import { studioId, studioSheet } from '../../studio/sheets.ts';
import { ABILITIES, ABILITY, SKILLS, signed } from '../../words.ts';
import { art, lookOf } from '../look.ts';
import { arched, picture, sign } from '../kit.ts';

/**
 * The hero's sheet on the player's phone: the portrait in its arch, the vial of blood, four
 * bookmarks — deeds, skills, belongings, diary — and the dice at the foot. The presses, the rules
 * and everything the phone keeps are the card's (`player/card.ts`); this is only its face.
 */
export const PAGES: readonly (readonly [string, string])[] = [
  ['deeds', 'Дела'],
  ['skills', 'Навыки'],
  ['bag', 'Вещи'],
  ['diary', 'Дневник'],
];

const d20 = (bonus: number, label: string, more: Html): Html =>
  h`data-p="roll" data-formula="1к20${signed(bonus).replace('−', '-')}" data-label="${label}" data-d20="1" ${more}`;

const ability = (hero: Hero, a: Ability): Html => {
  const m = abilityMod(hero.sheet, a);
  return h`<button type="button" ${d20(m, `Проверка: ${ABILITY[a].name}`, raw('data-check="1"'))} aria-label="Проверка: ${ABILITY[a].name} ${signed(m)}"><strong>${signed(m)}</strong><span>${ABILITY[a].short}</span></button>`;
};

function skills(hero: Hero): Html {
  const s = hero.sheet;
  const all = Object.entries(SKILLS)
    .map(([id, skill]) => ({ id, name: skill.name, bonus: skillBonus(s, id) }))
    .sort((a, b) => b.bonus - a.bonus || a.name.localeCompare(b.name, 'ru'));
  const known = (id: string): string =>
    s.skills.expertise.includes(id)
      ? 'is-known is-expert'
      : s.skills.proficient.includes(id)
        ? 'is-known'
        : '';
  return h`<p class="soft">Коснитесь, и кость полетит на стол.</p>
    <div class="skills">${all.map(
      (x) =>
        h`<button type="button" class="${known(x.id)}" ${d20(x.bonus, x.name, raw('data-check="1"'))} aria-label="${x.name} ${signed(x.bonus)}${known(x.id) ? ', владение' : ''}"><strong>${signed(x.bonus)}</strong><span>${x.name}</span></button>`,
    )}</div>
    <h2>Спасброски</h2><p class="save-result" role="status" hidden></p>
    <div class="skills">${ABILITIES.map((a) => {
      const bonus = saveBonus(s, a);
      return h`<button type="button" class="${s.savingThrows.includes(a) ? 'is-known' : ''}" ${d20(bonus, `Спасбросок: ${ABILITY[a].name}`, h`data-save="${a}"`)} aria-label="Спасбросок: ${ABILITY[a].name} ${signed(bonus)}"><strong>${signed(bonus)}</strong><span>${ABILITY[a].name}</span></button>`;
    })}</div>
    <p class="soft">Замечает без броска: ${passivePerception(s)}. Бонус мастерства: ${signed(proficiency(s))}. ${ABILITIES.map((a) => `${ABILITY[a].name} ${String(s.abilities[a])}`).join(', ')}.</p>
    <p class="words"><button type="button" class="ink" data-p="roll" data-formula="1к100" data-label="к100"><span>Бросить к100</span></button></p>`;
}

/** The story written for this player's hero (ADR 0126). */
const toldStory = (hero: Hero): Html => {
  const id = hero.own ? studioId(hero.own.face) : null;
  const story = id ? studioSheet(id)?.story : '';
  return story
    ? h`<details class="made-story"><summary>Ваша история</summary>${paragraphs(story)}</details>`
    : raw('');
};

export function phoneSheet(campaign: Campaign, hero: Hero, kept: Kept, lowest: number): Html {
  const s = hero.sheet;
  const look = lookOf(campaign);
  const led = Boolean(joinedRoom(campaign.id)) && levelLed(campaign.id);
  const max = s.hitPoints.max;
  const spells = spellsPanel(hero, kept);
  const step = (delta: number, off: boolean, words: string) =>
    h`<button type="button" data-p="level" data-delta="${delta}" aria-label="${words}" ${off ? 'disabled' : ''}>${icon(delta < 0 ? 'minus' : 'plus')}</button>`;
  return h`<div class="player-scroll">
    <div class="player-head"><header class="p-head">
      ${arched(look, look.portrait(hero.key))}<button type="button" class="p-portrait" data-to="diary" aria-label="${hero.name}: кто вы"></button>
      <div class="p-name"><h1 class="${hero.name.length > 26 ? 'is-longer' : hero.name.length > 15 ? 'is-long' : ''}">${hero.name}</h1><p>${classLine(s).replace(' · ', '. ')}</p>${seatLight()}
        <p class="p-facts"><span>${sign('shield')}<strong class="ac-now">${s.armorClass + acBonus(kept)}</strong> КД</span><span>${sign('steps')}<strong class="speed-now">${speedOf(kept, s.speedFt)}</strong> фт</span></p>
        <button type="button" class="ink" ${d20(initiative(s), 'Инициатива', raw('data-check="1"'))}><span>Инициатива ${signed(initiative(s))}</span></button></div>
      <button type="button" class="vial hp-open" data-p="sheet" data-sheet="hp" aria-label="Хиты: ввести урон, лечение или временные">${picture(art('vial-empty'))}<i>${picture(art('vial-full'))}</i><b class="hp-now">${kept.hp}</b><span class="hp-note">${hpNote(kept, max)}</span></button>
    </header>
    <p class="turn-line" role="status" aria-live="polite" hidden></p><p class="last-roll" hidden></p></div>
    <p class="tv-heard" role="status" aria-live="polite"></p><div class="keep-note" role="status" hidden></div><div class="focus-ask" role="status" aria-live="polite" hidden></div>
    <nav class="p-tabs" aria-label="Мой герой"><button type="button" data-page="field" class="" aria-pressed="false" hidden>Поле</button>${PAGES.map(([id, name], i) => h`<button type="button" data-page="${id}" class="${i === 0 ? 'on' : ''}" aria-pressed="${String(i === 0)}">${name}</button>`)}</nav>
    <div class="sheet scroll" tabindex="0" role="region" aria-label="Лист героя">
      <section class="p-page" data-of="deeds"><div class="death-slot">${kept.hp === 0 ? downMarkup(kept.saves ?? NO_SAVES, campaign.noDeathSaves === true) : ''}</div>${welcome()}${riseCall(hero, kept)}
        ${spells.text ? jumpsNav() : ''}${conditionRow(kept)}${attacksPanel(hero)}<div class="stats">${ABILITIES.map((a) => ability(hero, a))}</div>${spells}${featuresPanel(s, kept)}${restPanel(s, kept)}</section>
      <section class="p-page p-field" data-of="field" hidden></section>
      <section class="p-page" data-of="skills" hidden>${skills(hero)}</section>
      <section class="p-page" data-of="bag" hidden>${pursePanel(kept)}<div class="from-dm-slot"></div>${itemsPanel(hero.items, kept)}${goodsList()}</section>
      <section class="p-page" data-of="diary" hidden>${jumpsNav('diary')}<section class="panel story-of"><h2>Кто вы</h2>${hero.own ? aboutField(kept) : paragraphs(hero.description)}${toldStory(hero)}<p class="words"><button type="button" class="ink" data-p="sheet" data-sheet="name" data-arg="${hero.name}"><span>Дать герою своё имя</span></button></p></section>
        ${lastingPanel(kept)}        <section class="panel own-notes"><h2>Мои записи</h2><label><span class="sr">Мои записи</span><textarea data-notes maxlength="${NOTES_MAX}" rows="4" placeholder="Догадки, долги, имена">${kept.notes ?? ''}</textarea></label><p class="soft">Видите только вы. Книга мастера хранит записи вместе с героем, но не показывает.</p></section>
        ${annalsPanel(campaign.id)}${growthPlace(campaign, hero.key)}
        <section class="panel player-level" role="group" aria-label="Уровень героя"><h2>Уровень ${level(s)}</h2>${led ? LED : h`<p class="p-level">${step(-1, level(s) <= lowest, 'Уровень ниже')}<b>${level(s)}</b>${step(1, level(s) >= MAX_LEVEL, 'Уровень выше')}</p>`}${riseList(hero, kept)}</section>
        <section class="panel p-more"><h2>За столом</h2><p class="words">${inspirationChip(kept)}${helpChip()}${tvToggle(campaign)}<button type="button" class="tool" data-p="sound" aria-label="Звук костей" aria-pressed="${String(soundOn())}">${icon(soundOn() ? 'sound' : 'mute')}<span>Звук</span></button><button type="button" class="tool" data-p="sheet" data-sheet="leave" data-arg="#player-${campaign.id}">${icon('people')}<span>Другой герой</span></button></p></section>
        <p class="keep-line" role="status"></p></section>
    </div></div>
    <nav class="player-dice" aria-label="Кости"><div class="player-mode" role="group" aria-label="Преимущество или помеха"><button type="button" data-p="mode" data-mode="advantage" aria-pressed="false">Преимущество</button><button type="button" data-p="mode" data-mode="disadvantage" aria-pressed="false">Помеха</button>${pauseButton(campaign)}</div>
      <div class="player-free">${SIDES.filter((d) => d !== 100).map((d) => h`<button type="button" data-p="roll" data-formula="1к${d}" data-label="к${d}" ${d === 20 ? raw('data-d20="1"') : ''} aria-label="Бросить к${d}">${picture(look.die(d, campaign.ui))}<b>${d}</b></button>`)}</div></nav>
    <div class="sheet-slot"></div>`;
}
