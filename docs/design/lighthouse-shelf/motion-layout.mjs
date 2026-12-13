// Deterministic geometry and motion checks on the distributed art and book.
import { render, L } from './motion-preview.mjs';
import assert from 'node:assert/strict';
import { inspectLayouts } from '../../../scripts/offline-table/verify-layout.mjs';
const { count, problems } = inspectLayouts({ L, ctx: render(1, 1).ctx });
assert.equal(count, 2400);
assert.deepEqual(problems, []);
const frame = (time, quiet, extra = {}) =>
  render(840, 600, { time, quiet, ...extra }).canvas.data();
assert.ok(frame(0, true).equals(frame(8, true)));
assert.ok(!frame(0, false).equals(frame(8, false)));
assert.ok(
  !frame(1, false, { previous: L.pages[0], page: L.pages[1], progress: 0.42 }).equals(
    frame(1, false, { page: L.pages[1], progress: 1 }),
  ),
);
assert.equal(render(390, 844).hits.find((v) => v.id === 'prev').disabled, true);
assert.equal(
  render(1440, 900, { page: L.pages.at(-1) }).hits.find((v) => v.id === 'next').disabled,
  true,
);
const grid = render(840, 600, { screen: 'chapters' });
const reveal = { frame: grid.canvas, rect: grid.hits.find((h) => h.id === 'chapter-5') };
const midTurn = { page: L.pages[15], progress: 0.22 };
assert.ok(!frame(0, false, { ...midTurn, reveal }).equals(frame(0, false, midTurn)));
assert.ok(frame(0, true, { ...midTurn, reveal }).equals(frame(0, true, midTurn)));
process.stdout.write(count + ' layouts passed, motion and still frames verified.\n');
