import type { Campaign, Chapter } from '../../data.ts';
import { h, raw, type Html } from '../../html.ts';
import { chosenLevel } from '../../party.ts';
import { plural } from '../../words.ts';
import { ink } from '../kit.ts';
import { aboutTime } from './card.ts';
import type { Desk } from './desk.ts';
import { arrivals } from './made-lines.ts';

/**
 * «Что понадобится сегодня»: the evening looked through before anybody sits down — how long it is,
 * what to print, who comes in, whether there is a fight and how hard it is, whether the heroes
 * should have grown. Each line leads to where the thing is done.
 */
function fights(campaign: Campaign, chapter: Chapter): Html {
  const list = campaign.encounters.filter((e) => chapter.encounters.includes(e.key));
  if (!list.length) return h`Боя книга не ждёт.`;
  const hard = (loss = 0): string => (loss >= 45 ? 'трудный' : loss >= 25 ? 'обычный' : 'лёгкий');
  return h`${plural(list.length, 'Бой', 'Бои', 'Бои')}: ${list
    .map((e) => `«${e.title}»${e.gauge ? `, ${hard(e.gauge.loss)}` : ''}`)
    .join('; ')}.`;
}

export function tonight(desk: Desk, chapter: Chapter | undefined): Html {
  if (!chapter) return raw('');
  const { campaign } = desk;
  const minutes = chapter.pages.reduce((sum, page) => sum + (page.minutes ?? 0), 0);
  const notes = campaign.handouts.filter((x) => chapter.handouts.includes(x.key));
  const people = chapter.people.flatMap((key) => campaign.people.find((x) => x.key === key) ?? []);
  const now = chosenLevel(campaign);
  const lines: (Html | null)[] = [
    minutes || chapter.duration
      ? h`${chapter.pages.length} ${plural(chapter.pages.length, 'сцена', 'сцены', 'сцен')}, ${chapter.duration ?? aboutTime(minutes)}.`
      : null,
    notes.length
      ? h`Записки игрокам: ${notes.map((x) => `«${x.title}»`).join(', ')}. ${ink({ act: 'g-print', data: { part: 'handouts' } }, 'Напечатать', { key: 'print' })}`
      : null,
    people.length ? h`Придут: ${people.map((x) => x.name).join(', ')}.` : null,
    h`${fights(campaign, chapter)}`,
    chapter.level && chapter.level > now
      ? h`Книга ведёт этот вечер на ${chapter.level}-м уровне, а герои на ${now}-м. ${ink({ act: 'level', data: { to: chapter.level } }, 'Поднять', { key: 'rise' })}`
      : null,
    chapter.rest ? h`Отдых: ${chapter.rest}` : null,
    // Whoever the book did not know has a reason of their own to be in its first scene (ADR 0126).
    ...(chapter === campaign.chapters[0]
      ? arrivals(campaign).map(({ name, words }) => h`<b>${name}.</b> ${words}`)
      : []),
  ];
  return h`<details class="tonight" data-k="tonight"><summary>Что понадобится сегодня</summary><ul>${lines.filter((x) => x !== null).map((x) => h`<li>${x}</li>`)}</ul></details>`;
}
