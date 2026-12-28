import type { Campaign, Chapter, Encounter, Handout } from '../data.ts';
import { notesOf } from '../dm/margin.ts';
import { h, paragraphs, raw, type Html } from '../html.ts';
import { initiative, passivePerception } from '../sheet.ts';
import { evening, signed } from '../words.ts';
import { dmText } from '../dm/cards.ts';
import { classLine } from '../player/subclass.ts';

/**
 * The DM's memo and the handouts on paper (offline Stage 1430, ADR 0087). The memo: the party's
 * numbers the DM asks for most, then every evening in the book's order — its goal, its scenes with
 * their minutes, checks and difficulties and what follows a failure, its people, its fights with
 * the foes' armour and hit points, its clues with a box to tick. The handouts: one a page, for the
 * players' hands; the book's secrets stay off them.
 */
const box = raw('<span class="box" aria-hidden="true"></span>');

function foesOf(encounter: Encounter): string {
  const count = new Map<string, number>();
  for (const c of encounter.combatants) {
    if (c.side === 'hostile') count.set(c.entity, (count.get(c.entity) ?? 0) + 1);
  }
  return [...count]
    .map(([key, n]) => {
      const foe = encounter.foes[key];
      if (!foe) return '';
      const b = foe.statBlock;
      return `${foe.name}${n > 1 ? ` ×${String(n)}` : ''} (КД ${String(b.armorClass)}, хиты ${String(b.hitPoints.max)})`;
    })
    .filter(Boolean)
    .join('; ');
}

/** What the master wrote on the evening's pages and on its people. */
function ownNotes(campaign: Campaign, chapter: Chapter): (readonly [string, string])[] {
  const notes = notesOf(campaign);
  const n = String(chapter.number);
  const at = (key: string, where: string): (readonly [string, string])[] =>
    notes[key]?.trim() ? [[where, notes[key].trim()]] : [];
  return [
    ...at(`chapter:${n}`, 'Начало'),
    ...chapter.pages.flatMap((page, i) => at(`scene:${n}:${String(i)}`, page.title)),
    ...at(`ending:${n}`, 'Конец вечера'),
    ...chapter.people.flatMap((key) => {
      const i = campaign.people.findIndex((x) => x.key === key);
      return at(`people:${String(i)}`, campaign.people[i]?.name ?? '');
    }),
  ];
}

/** `only`: the one evening the paper is for; null, the whole book. */
export function dmMemo(campaign: Campaign, only: number | null = null): Html {
  return h`<section class="print-page dm-memo" aria-label="Памятка мастера">
    <header class="ps-head is-plain"><div class="ps-title"><span class="ps-eyebrow">${campaign.title}</span><h2>Памятка мастера</h2>
      <p>Только для мастера: сложности, секреты и бои. Игрокам не показывать.</p></div></header>
    <h3>Отряд</h3>
    <table class="memo-party"><thead><tr><th>Герой</th><th>Класс</th><th>КД</th><th>Хиты</th><th>Иниц.</th><th>Пасс. вним.</th></tr></thead>
      <tbody>${campaign.heroes.map((hero) => h`<tr><th>${hero.name}</th><td>${classLine(hero.sheet)}</td><td>${hero.sheet.armorClass}</td><td>${hero.sheet.hitPoints.max}</td><td>${signed(initiative(hero.sheet))}</td><td>${passivePerception(hero.sheet)}</td></tr>`)}</tbody></table>
    ${campaign.chapters
      .filter((x) => only === null || x.number === only)
      .map((chapter) => {
        const fights = campaign.encounters.filter((e) => chapter.encounters.includes(e.key));
        const clues = campaign.clues.filter((c) => chapter.clues.includes(c.key));
        const people = chapter.people
          .map((key) => campaign.people.find((p) => p.key === key)?.name)
          .filter((name): name is string => Boolean(name));
        const own = ownNotes(campaign, chapter);
        return h`<article class="memo-evening">
        <h3><span>${evening(chapter.number)} · ${chapter.title}</span><small>${campaign.places[chapter.place]?.name ?? ''} · сыгран ${box}</small></h3>
        <p><b>Цель.</b> ${chapter.goal}</p>
        <ol class="memo-scenes">${chapter.pages.map((page) => {
          const dc = page.check?.options?.[0]?.dc;
          return h`<li><b>${page.title}</b>${page.minutes ? h` <small>${page.minutes} мин</small>` : ''}
            ${page.check ? h`<div class="memo-check"><b>Проверка${dc ? h` · Сл ${dc}` : ''}.</b> ${dmText(page.check.line)}</div>` : ''}
            ${page.failForward ? h`<div class="memo-check"><b>Если провал.</b> ${page.failForward}</div>` : ''}</li>`;
        })}</ol>
        ${people.length ? h`<p><b>Люди.</b> ${people.join(', ')}</p>` : ''}
        ${fights.length ? h`<p><b>Бой.</b> ${fights.map((f) => `${f.title}: ${foesOf(f)}`).join(' · ')}</p>` : ''}
        ${own.length ? h`<p class="memo-own"><b>Ваши заметки.</b> ${own.map(([where, words]) => h`<span>${where}: ${words}</span>`)}</p>` : ''}
        ${clues.length ? h`<p class="memo-clues"><b>Улики.</b> ${clues.map((c) => h`<span>${box} ${c.name}</span>`)}</p>` : ''}
      </article>`;
      })}
  </section>`;
}

/** The handouts of one evening, or all of them. */
export function handoutsOf(campaign: Campaign, only: number | null): readonly Handout[] {
  const mine = campaign.chapters.find((x) => x.number === only)?.handouts;
  return mine ? campaign.handouts.filter((x) => mine.includes(x.key)) : campaign.handouts;
}

export function handoutPages(campaign: Campaign, only: number | null = null): Html {
  return h`${handoutsOf(campaign, only).map(
    (x) => h`<section class="print-page handout-page" aria-label="Раздатка: ${x.title}">
      <span class="ps-eyebrow">${campaign.title}</span>
      <h2>${x.title}</h2>
      <div class="handout-print">${paragraphs(x.text)}</div>
    </section>`,
  )}`;
}
