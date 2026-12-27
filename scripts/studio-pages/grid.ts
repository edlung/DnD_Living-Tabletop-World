import type { Encounter } from '../../apps/table/src/data.ts';
import { squares } from './fights.ts';
import { words } from './html.ts';

/**
 * The battlefield as a drawing for print, from the geometry the game plays on. `figures` puts the
 * party and its opponents on their first squares; without them the master sets the counters.
 */
const CELL = 40;
const letter = (x: number): string => String.fromCharCode(65 + x);
const has = (list: readonly { x: number; y: number }[], x: number, y: number): boolean =>
  list.some((c) => c.x === x && c.y === y);

export function figuresGrid({ battlefield, combatants }: Encounter): string {
  const { width, height, difficult = [], cover = [] } = battlefield;
  const margin = 24;
  const labels = [
    ...Array.from(
      { length: width },
      (_, x) =>
        `<text x="${String(margin + x * CELL + 20)}" y="16" text-anchor="middle">${letter(x)}</text>`,
    ),
    ...Array.from(
      { length: height },
      (_, y) =>
        `<text x="12" y="${String(margin + y * CELL + 24)}" text-anchor="middle">${String(y + 1)}</text>`,
    ),
  ].join('');
  const cells: string[] = [];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const fill = has(cover, x, y) ? '#768993' : has(difficult, x, y) ? '#cbb68e' : '#faf8f1';
      cells.push(
        `<rect x="${String(x * CELL)}" y="${String(y * CELL)}" width="40" height="40" fill="${fill}" stroke="#989d9a" stroke-width=".7"/>`,
      );
    }
  combatants.forEach((c, i) => {
    const x = c.position.x * CELL + 20;
    const y = c.position.y * CELL + 20;
    cells.push(
      `<circle cx="${String(x)}" cy="${String(y)}" r="15" fill="${c.side === 'party' ? '#164c62' : '#843b28'}"/><text x="${String(x)}" y="${String(y + 5)}" text-anchor="middle" fill="white">${String(i + 1)}</text>`,
    );
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" class="map" role="img" aria-label="Тактическая сетка A–${letter(width - 1)}, 1–${String(height)}: герои синие, противники красные" viewBox="0 0 ${String(width * CELL + margin)} ${String(height * CELL + margin)}"><title>Тактическая сетка ${String(width)} на ${String(height)} клеток</title><g font-family="system-ui,sans-serif" font-size="12" fill="#354852">${labels}</g><g transform="translate(${String(margin)} ${String(margin)})">${cells.join('')}</g></svg>`;
}

export function plainGrid({ title, battlefield }: Encounter): string {
  const { width, height, difficult = [], cover = [] } = battlefield;
  const cells: string[] = [];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const [left, top] = [CELL + x * CELL, CELL + y * CELL];
      const rough = has(difficult, x, y);
      cells.push(
        `<rect x="${String(left)}" y="${String(top)}" width="40" height="40" fill="${rough ? '#dbc9a0' : '#fffaf0'}" stroke="#879491"/>`,
      );
      if (rough)
        cells.push(
          `<path d="M${String(left + 4)} ${String(top + 4)}l32 32m0-32l-32 32" stroke="#75603a" stroke-width="2"/>`,
        );
      const level = cover.find((c) => c.x === x && c.y === y)?.level;
      if (level) {
        // Half cover is a small block, a fuller one a large block.
        const inset = level === 'half' ? 9 : 4;
        cells.push(
          `<rect x="${String(left + inset)}" y="${String(top + inset)}" width="${String(CELL - 2 * inset)}" height="${String(CELL - 2 * inset)}" fill="#34677a"/>`,
        );
      }
    }
  const said = (list: readonly { x: number; y: number }[], what: string) =>
    list.length ? ` ${squares(list)} — ${what}.` : '';
  const half = cover.filter((c) => c.level === 'half');
  const full = cover.filter((c) => c.level !== 'half');
  const desc =
    `${String(width)} на ${String(height)} клеток. Одна клетка 5 футов.` +
    said(difficult, 'трудная местность') +
    said(half, 'укрытие наполовину') +
    said(full, 'укрытие на три четверти или полное') +
    ' Фигуры выставляет мастер.';
  const [w, h] = [width * CELL + 64, height * CELL + 72];
  const text = (x: number, y: number, value: string) =>
    `<text x="${String(x)}" y="${String(y)}" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#202f3b">${value}</text>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${String(w)} ${String(h)}" role="img" aria-labelledby="title desc"><title id="title">Тактическое поле: ${words(title)}</title><desc id="desc">${desc}</desc><rect width="${String(w)}" height="${String(h)}" fill="#f4f0e8"/>` +
    cells.join('') +
    Array.from({ length: width }, (_, x) => text(60 + x * CELL, 26, letter(x))).join('') +
    Array.from({ length: height }, (_, y) => text(20, 65 + y * CELL, String(y + 1))).join('') +
    '</svg>'
  );
}
