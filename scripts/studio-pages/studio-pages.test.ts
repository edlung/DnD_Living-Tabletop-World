import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import type { Encounter } from '../../apps/table/src/data.ts';
import { buildBook } from '../table-packs/book.ts';
import { libraryBooks } from '../table-packs/sources.ts';
import { Edition } from './edition.ts';
import { opponents, squares } from './fights.ts';
import { plainGrid } from './grid.ts';
import { playersPage } from './heroes.ts';
import { behindEdition, behindPages } from './sync.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
const AGAIN = 'run node scripts/studio-pages/cli.ts';

const foe = (name: string, max: number) => ({
  key: name,
  name,
  description: '',
  token: null,
  statBlock: {
    armorClass: 12,
    hitPoints: { max },
    speedFt: 30,
    abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    initiativeBonus: 0,
    attacksPerAction: 2,
    attacks: [
      { name: 'Копьё', bonus: 4, damage: { count: 1, sides: 6, bonus: 2, type: 'piercing' } },
      { name: 'Копьё', bonus: 4, damage: { count: 1, sides: 6, bonus: 2, type: 'piercing' } },
    ],
  },
});
const fight: Encounter = {
  key: 'gate',
  title: 'Ворота',
  location: 'gate',
  trigger: '',
  battlefield: {
    width: 3,
    height: 2,
    difficult: [
      { x: 1, y: 1 },
      { x: 2, y: 0 },
    ],
    cover: [{ x: 0, y: 0, level: 'half' }],
  },
  combatants: [
    { entity: 'hero', side: 'party', position: { x: 0, y: 1 } },
    { entity: 'a', side: 'hostile', position: { x: 2, y: 0 } },
    { entity: 'b', side: 'hostile', position: { x: 2, y: 1 } },
    { entity: 'c', side: 'hostile', position: { x: 1, y: 0 } },
  ],
  map: null,
  foes: { a: foe('Сторож 1', 20), b: foe('Сторож 2', 20), c: foe('Сторож 3', 31) },
};

describe("the studio's kept pages", () => {
  it('say the numbers of the packs', async () => {
    expect(await behindPages(root), AGAIN).toEqual([]);
  });

  it('put opponents with the same numbers together and name an attack once', () => {
    expect(opponents(fight)).toBe(
      'Сторож × 2: хиты 20, КД 12, скорость 30 футов, атак за ход 2 (Копьё +4, 1к6+2); ' +
        'Сторож: хиты 31, КД 12, скорость 30 футов, атак за ход 2 (Копьё +4, 1к6+2)',
    );
  });

  it('name squares row by row and draw every one of them', () => {
    expect(squares(fight.battlefield.difficult ?? [])).toBe('C1, B2');
    const drawn = plainGrid(fight);
    expect(drawn.match(/stroke="#879491"/g)).toHaveLength(6);
    expect(drawn.match(/fill="#dbc9a0"/g)).toHaveLength(2);
    expect(drawn).toContain('A1 — укрытие наполовину.');
  });

  it('refuse a page whose heroes are not the book’s', async () => {
    const spec = (await libraryBooks(root)).find((b) => b.id === 'false-verdict');
    expect(spec).toBeDefined();
    if (!spec) return;
    const { book } = await buildBook(root, spec, { encode: false });
    const heroes = [...book.heroes] as unknown as Parameters<typeof playersPage>[1];
    const page = readFileSync(`${root}${spec.dir}/players.html`, 'utf8');
    expect(playersPage(page, heroes, spec.id)).toBe(page);
    expect(() => playersPage(page, heroes.slice(1), spec.id)).toThrow(/heroes on the page/);
    expect(() => playersPage(page, [...heroes].reverse(), spec.id)).toThrow(/another hero/);
  });
});

describe('the illustrated edition', () => {
  // It walks the seven thousand files of the edition: on a busy machine that takes its time.
  it('is what the kept pages and its own pictures make', { timeout: 60_000 }, async () => {
    expect(await behindEdition(root), AGAIN).toEqual([]);
  });

  it('shows every goblin of the two old adventures by its own picture', () => {
    for (const [book, creatures] of [
      ['hollowmere', 20],
      ['ravenford', 7],
    ] as const) {
      const page = readFileSync(
        `${root}editions/illustrated/campaigns/interface/${book}.html`,
        'utf8',
      );
      expect(page.match(/<img [^>]*src="[^"]*-\d\.webp"/g), book).toHaveLength(creatures);
    }
  });

  it('offers no package of the workshop that left the product', () => {
    const page =
      '<nav><a href="maps.html">Карты</a><a href="package.json" download>Пакет на 4 игроков</a></nav>' +
      '<div class="actions"><a href="variants/3-players.json" download>3 игрока</a></div>' +
      '<ul><li><a href="variants/6-players.json" download>Пакет на 6 игроков</a>. Две тройки.</li></ul>';
    expect(Edition.withoutPackages(page)).toBe(
      '<nav><a href="maps.html">Карты</a></nav><ul><li><strong>6 игроков</strong>. Две тройки.</li></ul>',
    );
  });
});
