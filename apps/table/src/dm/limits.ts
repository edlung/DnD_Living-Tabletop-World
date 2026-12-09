import { plural } from '../words.ts';

/**
 * The title page's two lists (playtest 2026-12-09, finding 27). A book's «Чего не будет» holds
 * both what the game leaves out and what the table agrees on — «Пауза, пропуск и смена описания
 * доступны без объяснений» stood under a cross, as if there were no pause. The agreements go to
 * a list of their own.
 */
const AGREED = /пауз|пропус|без объяснен|согласу|согласов|нежелательн|комфорт/i;

export function splitLimits(exclude: readonly string[] | undefined): {
  never: string[];
  agreed: string[];
} {
  const lines = exclude ?? [];
  return {
    never: lines.filter((line) => !AGREED.test(line)),
    agreed: lines.filter((line) => AGREED.test(line)),
  };
}

/**
 * «5 игрока + мастер», as the studio wrote it, in the table's own words: «5 игроков и мастер».
 * A book laid on the shelf before the library's rename still says «ведущий».
 */
export function includeLine(line: string): string {
  const party = /^(\d+) игрок\S*( и взрослый| \+) (?:мастер|ведущий)$/.exec(line.trim());
  if (!party?.[1]) return line;
  const n = Number(party[1]);
  return `${String(n)} ${plural(n, 'игрок', 'игрока', 'игроков')} и ${party[2] === ' и взрослый' ? 'взрослый ' : ''}мастер`;
}
