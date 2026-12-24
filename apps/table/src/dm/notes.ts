/**
 * How a clue is found, in words: the library's clues name a method (`inspect` for all 804 of them in
 * 2026-12), which the book says in Russian; a sentence the campaign wrote stays as written, and a
 * method the book does not know is not shown in English (offline Stage 1420).
 */
const METHODS: Readonly<Record<string, string>> = {
  inspect: 'Осмотреть место.',
  talk: 'Расспросить людей.',
  search: 'Обыскать место.',
};
export function discoveryOf(value: string | undefined): string {
  if (!value) return '';
  if (/^[a-z-]+$/.test(value)) return METHODS[value] ?? '';
  return value;
}
