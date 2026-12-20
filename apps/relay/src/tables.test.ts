import { mkdtemp, readdir, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { readSealed, TableStore } from './tables.ts';

let dir = '';
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'ltw-tables-'));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

const id = 'a'.repeat(32);
const sealed = JSON.stringify({ v: 1, iv: 'AAAA', data: 'BBBB' });

describe('tables kept by a code', () => {
  it('keeps only the sealed shape', () => {
    expect(readSealed(sealed)).toBe(sealed);
    expect(readSealed(JSON.stringify({ v: 1, iv: 'AAAA', data: 'BB', more: 'x' }))).toBe(
      JSON.stringify({ v: 1, iv: 'AAAA', data: 'BB' }),
    );
    expect(readSealed('{')).toBeNull();
    expect(readSealed(JSON.stringify({ v: 2, iv: 'A', data: 'B' }))).toBeNull();
    expect(readSealed(JSON.stringify({ v: 1, iv: 'A A', data: 'B' }))).toBeNull();
    expect(readSealed(JSON.stringify({ v: 1, iv: 'A'.repeat(40), data: 'B' }))).toBeNull();
  });

  it('puts a table, replaces it, and gives it back', async () => {
    const store = new TableStore(dir);
    await store.ready();
    expect(await store.get(id)).toBeNull();
    expect(await store.put(id, sealed, '1.2.3.4')).toBe('ok');
    expect(await store.get(id)).toBe(sealed);
    const next = JSON.stringify({ v: 1, iv: 'CCCC', data: 'DDDD' });
    expect(await store.put(id, next, '1.2.3.4')).toBe('ok');
    expect(await store.get(id)).toBe(next);
    expect(await readdir(dir)).toEqual([`${id}.json`]);
    expect(await store.get('../etc')).toBeNull();
  });

  it('refuses an address that puts too often, and a new table when full', async () => {
    const store = new TableStore(dir, { perHour: 2, most: 1 });
    await store.ready();
    expect(await store.put(id, sealed, 'a', 0)).toBe('ok');
    expect(await store.put(id, sealed, 'a', 1)).toBe('ok');
    expect(await store.put(id, sealed, 'a', 2)).toBe('busy');
    // An hour later the address may again; the known table may be replaced, a new one not.
    expect(await store.put(id, sealed, 'a', 60 * 60 * 1000 + 3)).toBe('ok');
    expect(await store.put('b'.repeat(32), sealed, 'c', 10)).toBe('full');
  });

  it('drops tables nobody put again for the keeping time, and leftovers', async () => {
    const store = new TableStore(dir, { keepDays: 1 });
    await store.ready();
    await store.put(id, sealed, 'a');
    await writeFile(join(dir, 'x.json.1.2.tmp'), '');
    const old = 'c'.repeat(32);
    await store.put(old, sealed, 'a');
    const twoDays = (Date.now() - 2 * 24 * 60 * 60 * 1000) / 1000;
    await utimes(join(dir, `${old}.json`), twoDays, twoDays);
    expect(await store.sweep()).toBe(1);
    expect(await readdir(dir)).toEqual([`${id}.json`]);
  });
});
