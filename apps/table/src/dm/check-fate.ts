/**
 * What came of a check in the step's own words: «Успех: дошли, пока свет силён. Провал: догорело на
 * середине» (704 of the library's 1569 checks are written so). The page says the half that came in
 * large letters; before that a success stood under the words of the failure (a tester, 2026-12-28).
 * No lookbehind: Safari before 16.4 refuses a script that has one (ADR 0100).
 */
const MARK =
  /(^|[.!?…»)\n]\s*)(не вышло|не удалось|не получилось|неудача|провал|вышло|удалось|получилось|успех|удача)\s*[:—]\s*/giu;
const LOST = /^(?:не|провал)/i;
/** The book sends to its card for it: the card's words stand on the page already. */
const ELSEWHERE = /^(?:смотрите\s|см\.\s)?на карточке/i;

export interface Fate {
  readonly won?: string;
  readonly lost?: string;
}

export function fateOf(text: string | undefined): Fate {
  if (!text) return {};
  const marks = [...text.matchAll(MARK)].map((m) => ({
    from: m.index + (m[1]?.length ?? 0),
    to: m.index + m[0].length,
    tone: LOST.test(m[2] ?? '') ? ('lost' as const) : ('won' as const),
  }));
  const out: { won?: string; lost?: string } = {};
  marks.forEach(({ to, tone }, i) => {
    const words = text.slice(to, marks[i + 1]?.from ?? text.length).trim();
    if (!words || ELSEWHERE.test(words) || out[tone]) return;
    out[tone] = words.charAt(0).toUpperCase() + words.slice(1);
  });
  return out;
}
