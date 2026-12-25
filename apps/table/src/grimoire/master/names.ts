import type { Campaign } from '../../data.ts';

/**
 * Which words are names in a book, told by the book itself: a word it writes with a capital inside a
 * sentence more often than with a small letter. So «Лев» and «Ключ» are names in one book and plain
 * words in another, and people the book speaks of without a card of their own are known too.
 */
interface Spelling {
  /** Capitals inside sentences less small letters, by the word as it stands and by its stem. */
  readonly words: Map<string, number>;
  readonly stems: Map<string, number>;
}
const read = new WeakMap<Campaign['chapters'], Spelling>();

const ENDING = /(?:[аяыи]ми|[ео]го|[ео]му|[аяоеёыи]м|[аяыие]х|[оеыи]й|[ое]в|[аеёиоуыэюяйь])$/;
/** «Ивона», «Ивоны», «Ивоной» have one stem; a stem is never shorter than two letters. */
function stemOf(word: string): string {
  const stem = word.replace(ENDING, '');
  return stem.length > 1 ? stem : word;
}

function count({ words, stems }: Spelling, text: string): void {
  for (const { 0: word, index } of text.matchAll(/[а-яё][а-яё-]*/gi)) {
    const small = word.toLowerCase();
    const capital = word[0] !== small[0];
    // A capital tells nothing at the head of a sentence, nor in «Сл 14», which has no vowel.
    const inside = /[а-яё,;]\s$/.test(text.slice(Math.max(0, index - 2), index));
    if (capital && !(inside && /[аеёиоуыэюя]/.test(small))) continue;
    const by = capital ? 1 : -1;
    words.set(small, (words.get(small) ?? 0) + by);
    stems.set(stemOf(small), (stems.get(stemOf(small)) ?? 0) + by);
  }
}

function spellingOf(campaign: Campaign): Spelling {
  const known = read.get(campaign.chapters);
  if (known) return known;
  const spelling: Spelling = { words: new Map(), stems: new Map() };
  const walk = (value: unknown): void => {
    if (typeof value === 'string') count(spelling, value);
    else if (value && typeof value === 'object') Object.values(value).forEach(walk);
  };
  const { people, heroes, places, chapters, clues, handouts, pocket } = campaign;
  walk([people, heroes, places, chapters, clues, handouts, pocket]);
  // A person or a place the text itself never names inside a sentence.
  for (const { name } of [...people, ...heroes, ...Object.values(places)])
    for (const word of name.match(/[А-ЯЁ][а-яё-]*/g) ?? []) {
      const stem = stemOf(word.toLowerCase());
      if (!spelling.stems.has(stem)) spelling.stems.set(stem, 1);
    }
  read.set(campaign.chapters, spelling);
  return spelling;
}

/**
 * A sentence as it goes on inside a line: its first letter small, unless the first word is a name in
 * this book or an abbreviation. Every other letter stays as the book wrote it.
 */
export function goingOn(campaign: Campaign, text: string): string {
  const word = /^[а-яё][а-яё-]*/i.exec(text)?.[0];
  if (!word || /^[А-ЯЁ]{2}/.test(word)) return text;
  const { words, stems } = spellingOf(campaign);
  const small = word.toLowerCase();
  const name = (words.get(small) ?? stems.get(stemOf(small)) ?? 0) > 0;
  return name ? text : text.charAt(0).toLowerCase() + text.slice(1);
}
