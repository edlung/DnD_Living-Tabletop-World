import type { Ability, Campaign, Chapter, Clue, Encounter, Handout, Page, Step } from '../data.ts';
import { STRENGTHS } from '../fight/balance.ts';
import { oneByOne, stationed } from '../fight/stations.ts';
import { level } from '../sheet.ts';
import { ABILITIES, ABILITY, SKILLS } from '../words.ts';
import type { Line, Night, OwnBook, Scene, Trial } from './types.ts';

/**
 * A story of the master's own as a book of the shelf (ADR 0124): the same `Campaign` a pack holds, so the
 * master's pages, the TV, the phones, the board, the chronicle and the paper need no word about it.
 * What was left empty is left out: no page shows the place of something that was not written.
 */
const dot = (text: string): string =>
  /[.!?…»]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`;

/** «Мудрость (Внимательность)», «Спасбросок: Ловкость»: as the checks of every book are named. */
export function trialName({ kind, of }: Trial): string {
  const skill = kind === 'skill' ? SKILLS[of] : undefined;
  if (skill) return `${ABILITY[skill.ability].name} (${skill.name})`;
  const name = ABILITIES.includes(of as Ability) ? ABILITY[of as Ability].name : of;
  return kind === 'save' ? `Спасбросок: ${name}` : name;
}
const asWay = ({ kind, of, dc }: Trial): NonNullable<Step['ways']>[number] => ({
  check: { kind, ...(kind === 'skill' ? { skill: of } : { ability: of }) },
  dc,
});

function rollWords(line: Line): string {
  const { trial, text, more, other } = line;
  return [
    text.trim() ? dot(text) : '',
    trial ? `${trialName(trial)}, Сл ${String(trial.dc)}.` : '',
    more?.trim() ? `Вышло: ${dot(more)}` : '',
    other?.trim() ? `Не вышло: ${dot(other)}` : '',
  ]
    .filter(Boolean)
    .join(' ');
}

/** Whether there is anything to read in a line. */
export function written(line: Line): boolean {
  if (line.kind === 'say') return Boolean(line.person);
  if (line.kind === 'fight') return Boolean(line.war?.field && line.war.foes.length);
  if (line.kind === 'roll') return Boolean(line.trial ?? line.text.trim());
  return Boolean(line.text.trim() || line.name?.trim());
}

function stepOf(own: OwnBook, line: Line, met: Set<string>): Step | null {
  if (!written(line)) return null;
  const text = line.text.trim();
  switch (line.kind) {
    case 'say': {
      const person = own.people.find((x) => x.key === line.person);
      if (!person) return null;
      const first = !met.has(person.key);
      met.add(person.key);
      const said = {
        person: person.key,
        ...(text ? { line: text } : {}),
        ...(line.more?.trim() ? { text: line.more.trim() } : {}),
      };
      // Whoever comes in is seen before they speak.
      return first && person.look
        ? { kind: 'enter', look: person.look, ...said }
        : { kind: 'talk', ...said };
    }
    case 'roll':
      return {
        kind: 'roll',
        text: rollWords(line),
        ...(line.trial ? { ways: [asWay(line.trial)] } : {}),
        ...(line.more?.trim() ? { won: dot(line.more) } : {}),
        ...(line.other?.trim() ? { lost: dot(line.other) } : {}),
      };
    case 'find':
      return { kind: 'clue', clue: line.key };
    case 'letter':
      return { kind: 'clue', handout: line.key };
    case 'fight': {
      const who = (line.war?.foes ?? []).map(
        ({ name, count }) => `${name}${count > 1 ? ` ×${String(count)}` : ''}`,
      );
      const name = line.name?.trim();
      return {
        kind: 'do',
        fight: line.key,
        text: `${name ? `Бой «${name}»: ${who.join(', ')}.` : `Бой: ${who.join(', ')}.`} ${text}`.trim(),
      };
    }
    default:
      return { kind: 'do', text };
  }
}

/** A page nobody has written on yet says so: the table can still be led over it. */
const UNWRITTEN = 'Эта сцена ещё не написана. Расскажите её своими словами.';
const keysOf = (scenes: readonly Scene[], kind: Line['kind']): string[] =>
  scenes.flatMap((s) => s.lines.filter((x) => x.kind === kind && written(x)).map((x) => x.key));

function pageOf(own: OwnBook, scene: Scene, n: number): Page {
  const met = new Set<string>();
  const steps = scene.lines.flatMap((line) => stepOf(own, line, met) ?? []);
  const end = scene.end.trim();
  const fights = keysOf([scene], 'fight');
  if (!steps.length && !end && !scene.aloud.trim()) steps.push({ kind: 'do', text: UNWRITTEN });
  return {
    ...{ key: scene.key, title: scene.title.trim() || `Сцена ${String(n + 1)}` },
    ...{ readAloud: scene.aloud.trim(), text: '', place: scene.place },
    steps: [...steps, ...(end ? [{ kind: 'end' as const, text: end }] : [])],
    people: [...met].map((person) => ({ person, words: [] })),
    ...(fights.length ? { encounters: fights } : {}),
  };
}

function chapterOf(own: OwnBook, night: Night, i: number): Chapter {
  const pages = night.scenes.map((scene, n) => pageOf(own, scene, n));
  return {
    ...{ key: night.key, number: i + 1, title: night.title.trim() || `Вечер ${String(i + 1)}` },
    place: night.place || (night.scenes.find((s) => s.place)?.place ?? ''),
    ...{ goal: night.goal.trim(), readAloud: night.aloud.trim(), dmNote: night.note.trim() },
    people: [...new Set(pages.flatMap((page) => (page.people ?? []).map((x) => x.person)))],
    clues: keysOf(night.scenes, 'find'),
    handouts: keysOf(night.scenes, 'letter'),
    encounters: keysOf(night.scenes, 'fight'),
    ...(night.aloud.trim()
      ? {}
      : {
          steps: [
            {
              kind: 'do' as const,
              text: 'Начните своими словами: где герои и что их сюда привело.',
            },
          ],
        }),
    ...(night.end.trim() ? { ending: night.end.trim() } : {}),
    pages,
  };
}

function encounterOf(own: OwnBook, scene: Scene, line: Line): Encounter[] {
  const { war } = line;
  if (!written(line) || !war?.field) return [];
  const { field } = war;
  const foes = oneByOne(war.foes);
  const at = ([x, y]: readonly [number, number]) => ({ x, y });
  const seats = field.party.length ? field.party : ([[1, 1]] as const);
  const party = own.company.heroes.slice(0, seats.length).map((hero, i) => ({
    entity: hero.key,
    side: 'party' as const,
    position: at(seats[i] ?? [1, 1]),
  }));
  const first = own.company.heroes[0];
  const { kind, rounds, loss } = STRENGTHS[war.strength];
  return [
    {
      ...{ key: line.key, title: line.name?.trim() || field.name, location: scene.place },
      ...{ trigger: line.text.trim(), battlefield: field.battlefield, map: field.map },
      combatants: [
        ...party,
        ...stationed(
          foes,
          field.foes.map(at),
          party.map((c) => c.position),
          field.map.grid,
        ),
      ],
      foes: Object.fromEntries(foes.map((foe) => [foe.key, foe])),
      gauge: {
        ...{ kind, level: first ? level(first.sheet) : 1, heroes: party.length },
        ...{ rounds, loss: Math.round(loss * 100), aim: { rounds, loss } },
      },
    },
  ];
}

/** What lies on the table before the first word: the first place of the story, else its binding's painting. */
export function coverOfStory(own: OwnBook): Campaign['cover'] {
  const first = own.nights
    .flatMap((night) => [night.place, ...night.scenes.map((scene) => scene.place)])
    .find(Boolean);
  return own.places.find((place) => place.key === first)?.img ?? own.binding.cover;
}

export function asCampaign(own: OwnBook): Campaign {
  const { binding, company } = own;
  const scenes = own.nights.flatMap((night) => night.scenes);
  const lines = scenes.flatMap((scene) => scene.lines.map((line) => ({ scene, line })));
  const encounters = lines.flatMap(({ scene, line }) => encounterOf(own, scene, line));
  const heroes = company.heroes;
  const pitch = own.pitch.trim();
  return {
    ...{ id: own.id, title: own.title, mine: { wears: binding.book, from: company.book } },
    ...{ accent: binding.accent, lettering: binding.lettering },
    ...{ materials: binding.materials, ui: binding.ui, cover: coverOfStory(own) },
    brief: pitch ? { intent: pitch } : {},
    world: {},
    ...(company.gentle ? { noDeathSaves: true } : {}),
    worldMap: null,
    places: Object.fromEntries(own.places.map((place) => [place.key, place])),
    people: own.people,
    heroes,
    items: {},
    encounters,
    parties: heroes.map((_, i) => ({
      size: i + 1,
      party: heroes.slice(0, i + 1).map((hero) => hero.key),
      encounters,
    })),
    defaultSize: Math.min(4, heroes.length),
    chapters: own.nights.map((night, i) => chapterOf(own, night, i)),
    clues: lines.flatMap(({ scene, line }): Clue[] =>
      line.kind === 'find' && written(line)
        ? [
            {
              ...{ key: line.key, name: line.name?.trim() || 'Находка' },
              ...(scene.place ? { place: scene.place } : {}),
              ...(line.text.trim() ? { appearance: line.text.trim() } : {}),
              ...(line.more?.trim() ? { statement: line.more.trim() } : {}),
            },
          ]
        : [],
    ),
    handouts: lines.flatMap(({ line }): Handout[] =>
      line.kind === 'letter' && written(line)
        ? [{ key: line.key, title: line.name?.trim() ?? '', text: line.text.trim() }]
        : [],
    ),
  };
}
