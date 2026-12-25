import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * What the master reads beside a fight. The editions carry the beginning, the aim, the peaceful way
 * and the tactics in one line; what lies on the field and what changes with the number of heroes
 * stood only in the book's source, where nobody at a table sees it.
 */
export interface FightWords {
  readonly key: string;
  readonly terrain?: string;
  readonly scaling?: string;
}

const LABEL = /(?<=[.!?…»)])\s+(?=(?:Цель|Мирный путь|Тактика): )/g;

export function fightCard(trigger: string, source?: FightWords): string {
  const more = (name: string, text?: string): string[] => {
    const said = text?.trim() ?? '';
    return said && !trigger.includes(said) ? [`${name}: ${said}`] : [];
  };
  return [
    trigger.replace(LABEL, '\n'),
    ...more('Поле', source?.terrain),
    ...more('Сколько вас', source?.scaling),
  ].join('\n');
}

/** The words of every fight of a book by its key; an older book without a source has none. */
export async function fightWords(base: string): Promise<Map<string, FightWords>> {
  let raw: string;
  try {
    raw = await readFile(join(base, 'source/encounters.json'), 'utf8');
  } catch {
    return new Map();
  }
  const read = JSON.parse(raw) as readonly FightWords[] | { encounters: readonly FightWords[] };
  const fights = 'encounters' in read ? read.encounters : read;
  return new Map(fights.map((fight) => [fight.key, fight]));
}
