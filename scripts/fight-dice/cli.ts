import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { FightKind, HeroLike, Stats } from '../../apps/table/src/fight/balance.ts';
import { buildBook } from '../table-packs/book.ts';
import { libraryBooks } from '../table-packs/sources.ts';
import { rollFights } from './dice.ts';

/**
 * How many foes suit each party size (ADR 0127):
 *
 *     node scripts/fight-dice/cli.ts <book>[,<book>…] [fight] [runs]
 *
 * For every fight and party size: each number of foes from one to the party's own, the foes the
 * book has taken in their order; `*` marks the number the book gives. A cell reads
 * `number:fights where a hero fell/fights lost`, in percent. The foes are taken as the edition writes
 * them: a stat block the pack has already counted would be counted twice.
 */
const [wanted = '', only = '', runs = '800'] = process.argv.slice(2);
const root = fileURLToPath(new URL('../../', import.meta.url));

interface Fight {
  key: string;
  title: string;
  gauge: { level: number; kind: FightKind };
}
interface Edition {
  entities: { key: string; statBlock?: Stats }[];
  encounters: { key: string; combatants: { entity: string; side: string }[] }[];
}

/** Every fight's foes as this party size's edition writes them. */
async function written(file: string): Promise<Map<string, Stats[]>> {
  const edition = JSON.parse(await readFile(file, 'utf8')) as Edition;
  const blocks = new Map(edition.entities.map((one) => [one.key, one.statBlock]));
  return new Map(
    edition.encounters.map((fight) => [
      fight.key,
      fight.combatants
        .filter((one) => one.side !== 'party')
        .flatMap((one) => blocks.get(one.entity) ?? []),
    ]),
  );
}

for (const spec of (await libraryBooks(root)).filter((one) => wanted.split(',').includes(one.id))) {
  const { book } = await buildBook(root, spec, { encode: false });
  const { heroes, parties } = book as unknown as {
    heroes: (HeroLike & { key: string })[];
    parties: { size: number; party: string[]; encounters: Fight[] }[];
  };
  const foesOf = new Map<number, Map<string, Stats[]>>();
  for (const party of spec.parties ?? [])
    foesOf.set(party.size, await written(join(root, spec.dir, party.edition)));
  for (const key of new Set(parties.flatMap((party) => party.encounters.map((one) => one.key)))) {
    if (only && key !== only) continue;
    const fights = parties.flatMap((party) => {
      const fight = party.encounters.find((one) => one.key === key);
      return fight ? [{ party, fight }] : [];
    });
    const people = fights
      .map(({ party }) => foesOf.get(party.size)?.get(key) ?? [])
      .sort((a, b) => b.length - a.length)[0];
    if (!people) continue;
    console.log(`${spec.id} · ${key} · ${fights[0]?.fight.title ?? ''}`);
    for (const { party, fight } of fights) {
      const own = foesOf.get(party.size)?.get(key) ?? [];
      const seated = heroes.filter((hero) => party.party.includes(hero.key));
      const cells = Array.from({ length: Math.max(party.size, own.length) }, (_, i) => i + 1).map(
        (number) => {
          const foes =
            number === own.length
              ? own
              : Array.from({ length: number }, (_, i) => people[i % people.length]);
          const { falls, lost } = rollFights(
            seated,
            fight.gauge.level,
            Object.fromEntries(foes.flatMap((foe, i) => (foe ? [[String(i), foe]] : []))),
            fight.gauge.kind,
            Number(runs),
          );
          const share = `${(falls * 100).toFixed(0)}/${(lost * 100).toFixed(0)}`;
          return `${number === own.length ? '*' : ''}${String(number)}:${share}`;
        },
      );
      console.log(`  ${String(party.size)} heroes  ${cells.join('  ')}`);
    }
  }
}
