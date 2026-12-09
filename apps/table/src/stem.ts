/**
 * A word's stem for the searches (playtest 2026-12-09, finding 20): «колесо» found nothing on the
 * shelf while the book is «Ночь в «Сломанном колесе»», «засовы» nothing in a book that writes
 * «засов». Not a dictionary: the word loses one case or number ending, and a text's word that
 * begins with what is left is a match.
 */
const ENDINGS = [
  ...['ами', 'ями', 'ого', 'его', 'ому', 'ему', 'ыми', 'ими'],
  ...['ой', 'ей', 'ий', 'ый', 'ая', 'яя', 'ое', 'ее', 'ые', 'ие', 'ую', 'юю'],
  ...['ом', 'ем', 'ам', 'ям', 'ах', 'ях', 'ов', 'ев', 'ым', 'им', 'ых', 'их'],
  ...['а', 'я', 'о', 'е', 'ы', 'и', 'у', 'ю', 'ь', 'й'],
];
/** What is left of a word must still say something. */
const LEAST = 3;

export const fold = (text: string): string =>
  text.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();

export function stem(word: string): string {
  const w = fold(word);
  for (const ending of ENDINGS)
    if (w.endsWith(ending) && w.length - ending.length >= LEAST) return w.slice(0, -ending.length);
  return w;
}

const WORD = /[a-zа-я0-9]+/g;

const NUMBER = /^\d+$/;

/**
 * The stems of a query's words of `least` letters and more; a word of one letter is not searched,
 * a number always is («книга 3»).
 */
export const stemsOf = (query: string, least = 2): string[] =>
  (fold(query).match(WORD) ?? []).filter((w) => w.length >= least || NUMBER.test(w)).map(stem);

/**
 * Where in `text` (already folded) a word begins with `part`, and how long that word is; null when
 * none does.
 */
export function wordAt(text: string, part: string): { at: number; length: number } | null {
  // A number is found whole: «3» is not in «30».
  const whole = NUMBER.test(part);
  for (const found of text.matchAll(WORD))
    if (whole ? found[0] === part : found[0].startsWith(part))
      return { at: found.index, length: found[0].length };
  return null;
}

/**
 * Whether every word of the query has, by its stem, a word in the text (folded). With `least` the
 * query's short words — «на», «под» — are not asked for.
 */
export function hasStems(text: string, query: string, least = 2): boolean {
  const stems = stemsOf(query, least);
  return stems.length > 0 && stems.every((part) => wordAt(text, part) !== null);
}
