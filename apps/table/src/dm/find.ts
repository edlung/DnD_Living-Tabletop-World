import { CONDITIONS, CONDITION_IDS } from '../fight/conditions.ts';
import { rulesSpread } from './rules-page.ts';
import { fold, stemsOf, wordAt } from '../stem.ts';
import type { Campaign } from '../data.ts';
import { extrasText } from './evening-extras.ts';
import { forkTexts } from './forks.ts';
import type { Leaf } from './leaves.ts';
import { sheetOf } from './master-sheet.ts';
import { evening as eveningName } from '../words.ts';

/**
 * Search in the DM's book (offline Stage 1370, ADR 0081): every scene, evening, person, place, hero,
 * fight, clue, handout and the DM's own notes, as entries that know the spread they open. Pure: the
 * index is built from the book and the notes, a query returns the best entries with a snippet.
 * Case, «ё» and extra spaces do not matter; a word that starts a title ranks first.
 */
export type FindKind =
  | 'rule'
  | 'evening'
  | 'scene'
  | 'person'
  | 'place'
  | 'hero'
  | 'fight'
  | 'clue'
  | 'handout'
  | 'note';

export const KIND_WORD: Readonly<Record<FindKind, string>> = {
  rule: 'Правило',
  evening: 'Вечер',
  scene: 'Сцена',
  person: 'Человек',
  place: 'Место',
  hero: 'Герой',
  fight: 'Бой',
  clue: 'Улика',
  handout: 'Раздатка',
  note: 'Заметка',
};

export interface FindEntry {
  readonly kind: FindKind;
  readonly title: string;
  /** Where in the book: «Вечер второй · сцена 3». */
  readonly where: string;
  readonly text: string;
  /** The spread it opens. */
  readonly leaf: number;
  /** A person's or a clue's key, for its card or its place on the page. */
  readonly key?: string;
}

export interface FindHit {
  readonly entry: FindEntry;
  /** The snippet around the first match, cut into what comes before, the match and after. */
  readonly before: string;
  readonly match: string;
  readonly after: string;
}

export { fold };

const join = (...parts: readonly (string | undefined | null | false)[]): string =>
  parts.filter((p): p is string => typeof p === 'string' && p.length > 0).join(' · ');

/** The DM's notes keyed by `leafKey`. */
export type Notes = Readonly<Record<string, string>>;

/** A spread's lasting name for its note: the same spread keeps it when the book grows. */
export function leafKey(leaf: Leaf): string {
  switch (leaf.kind) {
    case 'chapter':
    case 'ending':
      return `${leaf.kind}:${String(leaf.chapter)}`;
    case 'scene':
      return `scene:${String(leaf.chapter)}:${String(leaf.page)}`;
    case 'people':
    case 'heroes':
      return `${leaf.kind}:${String(leaf.index)}`;
    case 'growth':
      return `growth:${leaf.hero}`;
    case 'fight':
      return `fight:${leaf.encounter}`;
    default:
      return leaf.kind;
  }
}

export function buildIndex(campaign: Campaign, leaves: readonly Leaf[], notes: Notes): FindEntry[] {
  const at = (test: (leaf: Leaf) => boolean): number => Math.max(0, leaves.findIndex(test));
  const entries: FindEntry[] = [];
  const rules = leaves.findIndex((l) => l.kind === 'reference' && l.rules);
  if (rules >= 0) {
    const where = 'Справочник · Как вести игру';
    const page = rulesSpread(campaign.noDeathSaves === true);
    for (const html of [page.left, page.right]) {
      for (const section of html.text.matchAll(
        /<section class="rules"><h3>(.*?)<\/h3>([\s\S]*?)<\/section>/g,
      )) {
        const text = (section[2] ?? '')
          .replace(/<[^>]*>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        entries.push({ kind: 'rule', title: section[1] ?? where, text, where, leaf: rules });
      }
    }
    for (const id of CONDITION_IDS) {
      const c = CONDITIONS[id];
      entries.push({ kind: 'rule', title: c.name, where: 'Состояния', text: c.line, leaf: rules });
    }
  }
  const sheet = sheetOf(campaign);
  if (sheet)
    entries.push({
      kind: 'note',
      title: 'Лист мастера',
      where: 'Начало',
      text: sheet.text,
      leaf: at((l) => l.kind === 'title'),
    });
  for (const chapter of campaign.chapters) {
    const evening = eveningName(chapter.number);
    entries.push({
      kind: 'evening',
      title: `${evening}. ${chapter.title}`,
      where: evening,
      text: join(chapter.goal, chapter.readAloud, chapter.dmNote),
      leaf: at((l) => l.kind === 'chapter' && l.chapter === chapter.number),
    });
    chapter.pages.forEach((page, i) => {
      entries.push({
        kind: 'scene',
        title: page.title,
        where: `${evening} · сцена ${String(i + 1)}`,
        text: join(
          page.readAloud,
          page.text,
          ...(page.choices ?? []),
          page.check?.line,
          page.failForward,
          ...(page.people ?? []).flatMap((p) => p.words),
        ),
        leaf: at((l) => l.kind === 'scene' && l.chapter === chapter.number && l.page === i),
      });
    });
    if (chapter.ending || chapter.consequences?.length)
      entries.push({
        kind: 'evening',
        title: `${evening}: финал`,
        where: evening,
        text: join(chapter.ending, ...(chapter.consequences ?? []).map((c) => `${c.if} ${c.then}`)),
        leaf: at((l) => l.kind === 'ending' && l.chapter === chapter.number),
      });
    // The evening's puzzle, gains and rest (offline Stage 1520): the puzzle stands on the opening.
    if (extrasText(chapter))
      entries.push({
        kind: 'evening',
        title: `${evening}: загадка, награда, отдых`,
        where: evening,
        text: extrasText(chapter),
        leaf: at((l) => l.kind === 'chapter' && l.chapter === chapter.number),
      });
  }
  // The turns the book wrote beside its main road, each on its evening's opening or ending.
  for (const turn of forkTexts(campaign))
    entries.push({
      kind: 'evening',
      title: turn.title,
      where: eveningName(turn.chapter),
      text: turn.text,
      leaf: at(
        (l) => l.kind === (turn.ending ? 'ending' : 'chapter') && l.chapter === turn.chapter,
      ),
    });
  campaign.people.forEach((person, i) => {
    entries.push({
      kind: 'person',
      title: person.name,
      where: 'Люди',
      text: join(person.look, person.public, person.want, person.voice, person.description),
      leaf: at((l) => l.kind === 'people' && l.index === i - (i % 2)),
      key: person.key,
    });
  });
  const world = at((l) => l.kind === 'world');
  for (const place of Object.values(campaign.places))
    entries.push({
      kind: 'place',
      title: place.name,
      where: 'Мир',
      text: place.description,
      leaf: world,
    });
  campaign.heroes.forEach((hero, i) => {
    entries.push({
      kind: 'hero',
      title: hero.name,
      where: 'Герои',
      text: hero.description,
      leaf: at((l) => l.kind === 'heroes' && l.index === i - (i % 2)),
    });
    // The hero's two paths (ADR 0114), found by the path's name, the technique's or its words.
    for (const path of campaign.growth?.heroes[hero.key]?.paths ?? [])
      entries.push({
        kind: 'hero',
        title: `Путь «${path.title}»`,
        where: hero.name,
        text: join(path.deed, `Приём «${path.skill}».`, path.effect, path.gift, path.echo),
        leaf: at((l) => l.kind === 'growth' && l.hero === hero.key),
      });
  });
  for (const encounter of campaign.encounters)
    entries.push({
      kind: 'fight',
      title: encounter.title,
      where: 'Бои',
      text: join(encounter.trigger, ...Object.values(encounter.foes).map((f) => f.name)),
      leaf: at((l) => l.kind === 'fight' && l.encounter === encounter.key),
    });
  const clues = at((l) => l.kind === 'clues');
  for (const clue of campaign.clues)
    entries.push({
      kind: 'clue',
      title: clue.name,
      where: 'Улики',
      text: join(clue.appearance, clue.statement, clue.discovery),
      leaf: clues,
      key: clue.key,
    });
  for (const handout of campaign.handouts)
    entries.push({
      kind: 'handout',
      title: handout.title,
      where: 'Раздатки',
      text: handout.text,
      leaf: clues,
    });
  leaves.forEach((leaf, i) => {
    const note = notes[leafKey(leaf)];
    if (note?.trim())
      entries.push({
        kind: 'note',
        title: 'Ваша заметка',
        where: whereOf(campaign, leaf),
        text: note,
        leaf: i,
      });
  });
  return entries;
}

/** Where a spread is, for a note's line. */
export function whereOf(campaign: Campaign, leaf: Leaf): string {
  switch (leaf.kind) {
    case 'chapter':
      return eveningName(leaf.chapter);
    case 'scene': {
      const page = campaign.chapters.find((c) => c.number === leaf.chapter)?.pages[leaf.page];
      return `${eveningName(leaf.chapter)} · ${page?.title ?? `сцена ${String(leaf.page + 1)}`}`;
    }
    case 'ending':
      return `${eveningName(leaf.chapter)} · финал`;
    case 'fight':
      return campaign.encounters.find((e) => e.key === leaf.encounter)?.title ?? 'Бои';
    case 'people':
      return 'Люди';
    case 'heroes':
      return 'Герои';
    case 'growth':
      return `Путь героя · ${campaign.heroes.find((x) => x.key === leaf.hero)?.name ?? leaf.hero}`;
    case 'world':
      return 'Мир';
    case 'clues':
      return 'Улики и раздатки';
    case 'reference':
      return leaf.rules ? 'Как вести игру' : 'Справочник';
    case 'contents':
      return 'Оглавление';
    case 'title':
      return 'Начало';
  }
}

const SNIPPET = 70;

function snippet(text: string, at: number, length: number): Omit<FindHit, 'entry'> {
  const start = Math.max(0, at - SNIPPET);
  const end = Math.min(text.length, at + length + SNIPPET);
  return {
    before: `${start > 0 ? '…' : ''}${text.slice(start, at)}`,
    match: text.slice(at, at + length),
    after: `${text.slice(at + length, end)}${end < text.length ? '…' : ''}`,
  };
}

/**
 * The entries a query finds, best first: the title starts with it, a word of the title does, the
 * title has it, the text has it, then those that have its words in another form; then the book's
 * order. Under two letters nothing is searched.
 */
export function search(index: readonly FindEntry[], query: string, limit = 40): FindHit[] {
  const q = fold(query);
  if (q.length < 2) return [];
  const stems = stemsOf(q);
  const scored: { hit: FindHit; rank: number; order: number }[] = [];
  index.forEach((entry, order) => {
    const title = fold(entry.title);
    const text = entry.text.replace(/\s+/g, ' ').trim();
    const inTitle = title.indexOf(q);
    const folded = fold(text);
    const inText = folded.indexOf(q);
    if (inTitle < 0 && inText < 0) {
      // Not as written: by the words' stems, «засовы» finds «засов» (finding 20).
      const whole = `${title} ${folded}`;
      if (!stems.length || !stems.every((part) => wordAt(whole, part))) return;
      const word = stems.map((part) => wordAt(folded, part)).find((found) => found !== null);
      const shown = word
        ? snippet(text, word.at, word.length)
        : { before: '', match: '', after: '' };
      scored.push({ hit: { entry, ...shown }, rank: word ? 5 : 4, order });
      return;
    }
    const rank =
      inTitle === 0
        ? 0
        : inTitle > 0 && /\s/.test(title[inTitle - 1] ?? '')
          ? 1
          : inTitle > 0
            ? 2
            : 3;
    // `fold` keeps the length of the text it lowers (only «ё» and spaces change, one for one after
    // the spaces are made single), so a place in the folded text is the same place in `text`.
    const shown =
      inText >= 0 ? snippet(text, inText, q.length) : { before: '', match: '', after: '' };
    scored.push({ hit: { entry, ...shown }, rank, order });
  });
  return scored
    .sort((a, b) => a.rank - b.rank || a.order - b.order)
    .slice(0, limit)
    .map((s) => s.hit);
}
