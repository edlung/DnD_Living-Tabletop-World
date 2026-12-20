/**
 * The library's filter (offline Stage 1330): the campaigns' genres are written freely (52 ways for
 * 53 books), so the shelf groups them into five families by their words, darkest first — but a
 * book that calls itself a family or a cosy one is a light one whatever else it is (a family
 * investigation is not noir; offline Stage 1450).
 */
const COSY = /семейн|уютн/i;

export const FAMILIES = [
  { id: 'noir', name: 'Детективы и нуар', test: /нуар|детектив|триллер|шпион|расследован/i },
  { id: 'dark', name: 'Тёмное и готика', test: /тёмн|темн|дарк|готич|хоррор|мёртв/i },
  {
    id: 'scifi',
    name: 'Фантастика',
    test: /научн|космич|соларпанк|планетар|времени|фантастик/i,
  },
  {
    id: 'light',
    name: 'Лёгкие и добрые',
    test: /семейн|сказоч|уютн|комед|комическ|романтич|ремесл|гостеприим|созидат|спортивн/i,
  },
  { id: 'fantasy', name: 'Фэнтези и приключения', test: /./ },
] as const;

export type Family = (typeof FAMILIES)[number]['id'];

export function familyOf(genre: string): Family {
  if (COSY.test(genre)) return 'light';
  return (FAMILIES.find((family) => family.test.test(genre)) ?? FAMILIES[4]).id;
}

/** The age a book is written for, from «12+»; null when the book does not say. */
export function ageOf(audience: string | undefined): number | null {
  const found = /^\s*(\d{1,2})\s*\+/.exec(audience ?? '');
  return found ? Number(found[1]) : null;
}

/** The ages the shelf offers: «игрокам от 12 лет» keeps the books for 12 and younger. */
export const AGES = [8, 12, 14, 16] as const;

/** Whether a book suits players of `age` and older; a book that does not say is not offered. */
export function suitsAge(audience: string | undefined, age: number): boolean {
  const from = ageOf(audience);
  return from !== null && from <= age;
}
