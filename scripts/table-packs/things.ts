import { join } from 'node:path';

import { gearOf, type BuildChoice } from '../../apps/table/src/builds/builds.ts';
import { OWN_ARMOR, OWN_SHIELD } from './kit-art.ts';
import type { Picture, Pictures } from './pictures.ts';

/**
 * The things of a book: what the heroes carry, with their gear among it, and what the table finds.
 * Each keeps the name and the words the book gives it; the picture is the book's own, or the kit's.
 */

/* The repository's JSON read as it is: these records are datasets, checked by their own audits. */
/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment,
   @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-return */
type J = any;

type Add = (
  key: string,
  source: string | undefined,
  kind: Parameters<Pictures['add']>[2],
) => Promise<Picture | null>;

export const thingsOf = (add: Add, kit: string) => ({
  /** Every thing the editions name, by its key. */
  async items(
    entities: ReadonlyMap<string, J>,
    runtime: ReadonlyMap<string, string>,
    possessions: readonly J[],
  ): Promise<Record<string, J>> {
    const items: Record<string, J> = {};
    const catalogOf = new Map<string, string | undefined>(
      possessions.map((p) => [p.item, p.catalog]),
    );
    for (const [key, e] of entities) {
      if (e.kind !== 'item') continue;
      let img: Picture | null = null;
      const catalog = catalogOf.get(key);
      if (runtime.has(key)) img = await add(key, runtime.get(key), 'item');
      else if (catalog)
        img = await add(`kit-${catalog}`, join(kit, `items/${catalog}.webp`), 'item');
      items[key] = { key, name: e.name, description: e.description, img };
    }
    return items;
  },

  /** The finds of the book, each with its painting from `assets/finds/` where there is one (ADR 0129). */
  async finds(clues: readonly J[], base: string): Promise<J[]> {
    const finds: J[] = [];
    for (const clue of clues) {
      const img = await add(
        `find-${String(clue.key)}`,
        join(base, 'assets/finds', `${String(clue.key)}.webp`),
        'portrait',
      );
      finds.push(img ? { ...clue, img } : clue);
    }
    return finds;
  },

  /**
   * A hero's things with the build's armour and shield among them (offline Stage 1631): said on
   * the hero's own jacket or shield where the book gives one, added as a thing where it does not.
   */
  async withGear(
    own: readonly J[],
    key: string,
    choice: BuildChoice | undefined,
    plain: boolean,
  ): Promise<J[]> {
    const things = [...own];
    const added: J[] = [];
    const worn = gearOf(choice, true);
    for (const thing of gearOf(choice, plain)) {
      const mine = things.findIndex(
        (item) =>
          (thing.key === 'gear-shield' ? OWN_SHIELD : OWN_ARMOR).test(String(item.name)) &&
          !String(item.description ?? '').includes('КД'),
      );
      const says = worn.find((w) => w.key === thing.key)?.description ?? thing.description;
      if (mine >= 0) {
        const item = things[mine];
        things[mine] = {
          ...item,
          // Many a thing is described by its own name only.
          description: [item.description === item.name ? '' : item.description, says]
            .filter(Boolean)
            .join(' '),
        };
      } else
        added.push({
          key: `${key}-${thing.key}`,
          name: thing.name,
          description: thing.description,
          img: await add(
            `kit-${thing.art.replace('/', '-')}`,
            join(kit, `${thing.art}.webp`),
            'item',
          ),
        });
    }
    return [...added, ...things];
  },
});
