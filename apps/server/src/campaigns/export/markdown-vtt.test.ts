import { describe, expect, it } from 'vitest';

import { exportContent } from './content.ts';
import { fixtureSource } from '../../testing/export-fixture.ts';
import { markdownFiles } from './markdown.ts';
import { mapGrids, vttFiles } from './vtt.ts';

const text = (data: Uint8Array | string | undefined) => (typeof data === 'string' ? data : '');

describe('a library campaign as a Markdown pack', () => {
  const content = exportContent(fixtureSource('dragon-retirement', '4-players'));
  const files = markdownFiles(content);
  const byPath = new Map(files.map((f) => [f.path, f.data]));
  const root = files[0]?.path.split('/')[0] ?? '';

  it('has its README, the campaign file and an evening a file with choices and what follows', () => {
    expect(byPath.has(`${root}/README.md`)).toBe(true);
    expect(text(byPath.get(`${root}/00-О-кампании.md`))).toContain('## Финалы и эпилоги');
    const evenings = files.filter((f) => f.path.startsWith(`${root}/Вечера/`));
    expect(evenings).toHaveLength(8);
    expect(text(evenings[0]?.data)).toContain('### Выборы — и что будет дальше');
  });

  it('links only to files of the pack and shows only pictures it carries', () => {
    for (const file of files.filter((f) => f.path.endsWith('.md'))) {
      const dir = file.path.split('/').slice(0, -1);
      for (const [, target] of text(file.data).matchAll(/\]\(([^)]+)\)/gu)) {
        const parts = [...dir];
        for (const piece of decodeURIComponent(target ?? '').split('/')) {
          if (piece === '..') parts.pop();
          else parts.push(piece);
        }
        expect(byPath.has(parts.join('/')), `${file.path} → ${target ?? ''}`).toBe(true);
      }
    }
  });

  it('keeps the secrets out of the players’ folder', () => {
    const players = files.filter((f) => f.path.startsWith(`${root}/Для-игроков/`));
    expect(players.length).toBeGreaterThan(0);
    const secrets = (content.source.book?.people ?? []).flatMap((p) =>
      p.secret ? [p.secret] : [],
    );
    for (const file of players)
      for (const secret of secrets) expect(text(file.data)).not.toContain(secret);
  });
});

describe('a library campaign’s maps for any VTT', () => {
  const content = exportContent(fixtureSource('dragon-retirement', '4-players'));

  it('gives each battle map its grid from its place’s encounter', () => {
    const grids = mapGrids(content);
    expect(grids.length).toBe(3);
    for (const grid of grids) expect(grid.pixels * grid.across).toBeCloseTo(1400, -2);
  });

  it('writes Universal VTT files with the map inside and the figures beside them', () => {
    const files = vttFiles(content);
    const maps = files.filter((f) => f.path.endsWith('.dd2vtt'));
    expect(maps).toHaveLength(3);
    const first = JSON.parse(text(maps[0]?.data)) as {
      format: number;
      resolution: { map_size: { x: number }; pixels_per_grid: number };
      image: string;
    };
    expect(first.format).toBe(0.3);
    expect(first.resolution.pixels_per_grid).toBe(100);
    expect(Buffer.from(first.image, 'base64').toString()).toMatch(/^png:/u);
    expect(files.filter((f) => f.path.includes('/Фишки/')).length).toBeGreaterThan(5);
    expect(text(files[0]?.data)).toContain('| Пикселей на клетку |');
  });
});
