import { CONDITIONS, CONDITION_IDS } from '../fight/conditions.ts';
import { goodsText } from '../goods.ts';
import { ADVICE, lawOf, ROUND, wordsOf } from './rules-words.ts';
import { fold, stemsOf, wordAt } from '../stem.ts';
import type { Campaign, Step } from '../data.ts';
import { gainsText, riddleText } from './evening-extras.ts';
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
  | 'rumour'
  | 'passer'
  | 'spot'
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
  rumour: 'Слух',
  passer: 'Человек',
  spot: 'Место',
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
  /** Its key among its kind, for its card or its place on the page. */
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

/** The first words of something that has no name of its own. */
const said = (text: string): string =>
  text.length > 48 ? `${text.slice(0, 48).replace(/\s+\S*$/, '')}…` : text;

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

/** The words a step has besides those the scene's text repeats: who says what, and what they answer. */
const stepWords = (steps: readonly Step[] | undefined): string =>
  (steps ?? [])
    .flatMap((step) => [
      ...[step.name, step.when, step.look, step.line, step.text, step.bridge, step.keep],
      ...(step.topics ?? []).flatMap(({ ask, say }) => [ask, say]),
    ])
    .filter(Boolean)
    .join(' ');

export function buildIndex(campaign: Campaign, leaves: readonly Leaf[], notes: Notes): FindEntry[] {
  const at = (test: (leaf: Leaf) => boolean): number => Math.max(0, leaves.findIndex(test));
  const entries: FindEntry[] = [];
  const rules = leaves.findIndex((l) => l.kind === 'reference' && l.rules);
  if (rules >= 0) {
    const gentle = campaign.noDeathSaves === true;
    for (const [title, text] of lawOf(gentle))
      entries.push({ kind: 'rule', title, where: 'Правила', text, leaf: rules });
    entries.push({
      kind: 'rule',
      title: 'Сколько стоит',
      where: 'Правила',
      text: goodsText(),
      leaf: rules,
    });
    for (const [title, text] of [...ROUND, ...ADVICE, ...wordsOf(gentle)])
      entries.push({
        kind: 'rule',
        title,
        where: 'Как вести игру',
        text,
        leaf: rules,
      });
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
      text: join(chapter.goal, chapter.readAloud, chapter.dmNote, stepWords(chapter.steps)),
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
          stepWords(page.steps),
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
    // The evening's puzzle stands on its opening, its gains and rest on its last page (Stage 1520).
    for (const [title, text, kind] of [
      ['загадка', riddleText(chapter), 'chapter'],
      ['награда и отдых', gainsText(chapter), 'ending'],
    ] as const)
      if (text)
        entries.push({
          kind: 'evening',
          title: `${evening}: ${title}`,
          where: evening,
          text,
          leaf: at((l) => l.kind === kind && l.chapter === chapter.number),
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
      key: place.key,
    });
  campaign.heroes.forEach((hero, i) => {
    entries.push({
      kind: 'hero',
      title: hero.name,
      where: 'Герои',
      text: hero.description,
      leaf: at((l) => l.kind === 'heroes' && l.index === i - (i % 2)),
      key: hero.key,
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
      key: handout.key,
    });
  // What the book keeps for an hour without a scene: rumours, people and places at hand.
  const spare = at((l) => l.kind === 'reference' && !l.rules);
  const { rumours = [], people = [], places = [] } = campaign.pocket ?? {};
  rumours.forEach((rumour, n) => {
    entries.push({
      kind: 'rumour',
      title: said(rumour.text),
      where: 'Справочник',
      text: join(rumour.text, rumour.note),
      leaf: spare,
      key: String(n),
    });
  });
  people.forEach((one, n) => {
    entries.push({
      kind: 'passer',
      title: one.name,
      where: 'Люди без сцены',
      text: join(one.look, one.line, one.knows),
      leaf: spare,
      key: String(n),
    });
  });
  places.forEach((one, n) => {
    entries.push({
      kind: 'spot',
      title: one.name,
      where: 'Места без сцены',
      text: one.text,
      leaf: spare,
      key: String(n),
    });
  });
  // A note on a person is kept by the person, two to a spread of the book's leaves.
  campaign.people.forEach((person, n) => {
    const note = notes[leafKey({ kind: 'people', index: n })];
    if (note?.trim())
      entries.push({
        kind: 'note',
        title: `Ваша заметка: ${person.name}`,
        where: 'Люди',
        text: note,
        leaf: at((l) => l.kind === 'people' && l.index === n - (n % 2)),
        key: person.key,
      });
  });
  leaves.forEach((leaf, i) => {
    const note = leaf.kind === 'people' ? undefined : notes[leafKey(leaf)];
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
      return `${eveningName(leaf.chapter)} · конец вечера`;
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
        : { before: text.length > 90 ? `${text.slice(0, 90)}…` : text, match: '', after: '' };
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
      inText >= 0
        ? snippet(text, inText, q.length)
        : { before: text.length > 90 ? `${text.slice(0, 90)}…` : text, match: '', after: '' };
    scored.push({ hit: { entry, ...shown }, rank, order });
  });
  return scored
    .sort((a, b) => a.rank - b.rank || a.order - b.order)
    .slice(0, limit)
    .map((s) => s.hit);
}
