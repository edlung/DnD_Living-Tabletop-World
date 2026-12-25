import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { libraryBooks } from './sources.ts';

/**
 * How many foes a party meets (ADR 0127). A bigger party never meets fewer foes; a party of three
 * and more never meets more foes than it has heroes; and a foe's key means one kind of creature at
 * every party size — its picture hangs on the key.
 */
interface Edition {
  party: string[];
  entities: { key: string; name: string }[];
  encounters: { key: string; combatants: { entity: string; side: string }[] }[];
}

const root = fileURLToPath(new URL('../../', import.meta.url));
const books = await libraryBooks(root);

/**
 * Fights with rules of their own (ADR 0127): the siege's last one, where the foes pull heroes off
 * the steps instead of striking them; a leader with four weak hands; the book for one hero.
 */
const MORE_FOES_THAN_HEROES = [
  'ember-crown/battle-for-the-gate',
  'broken-wheel/yard-stand',
  'ravenford/road-ambush',
  'ravenford/night-loading',
  'ravenford/white-kiln',
];

const kindOf = (name: string): string => name.replace(/ \d+$/, '');

describe('the number of foes', () => {
  it.each(books.map((book) => [book.id, book] as const))('%s', async (id, spec) => {
    const problems: string[] = [];
    const kinds = new Map<string, string>();
    const before = new Map<string, number>();
    for (const party of spec.parties ?? []) {
      const edition = JSON.parse(
        await readFile(join(root, spec.dir, party.edition), 'utf8'),
      ) as Edition;
      const names = new Map(edition.entities.map((entity) => [entity.key, entity.name]));
      for (const fight of edition.encounters) {
        const foes = fight.combatants.filter((one) => one.side !== 'party');
        const at = `${fight.key} for ${String(party.size)}`;
        if (foes.length < (before.get(fight.key) ?? 0)) problems.push(`${at}: fewer foes`);
        before.set(fight.key, foes.length);
        if (
          party.size >= 3 &&
          foes.length > party.size &&
          !MORE_FOES_THAN_HEROES.includes(`${id}/${fight.key}`)
        )
          problems.push(`${at}: ${String(foes.length)} foes`);
        for (const { entity } of foes) {
          const kind = kindOf(names.get(entity) ?? '');
          if (!kind) problems.push(`${at}: ${entity} is nobody`);
          else if ((kinds.get(entity) ?? kind) !== kind)
            problems.push(`${at}: ${entity} is ${kind}, elsewhere ${kinds.get(entity) ?? ''}`);
          kinds.set(entity, kind);
        }
      }
    }
    expect(problems).toEqual([]);
  });
});
