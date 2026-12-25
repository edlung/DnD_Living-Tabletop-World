import { appendFile, mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { Ledger } from './ledger.ts';

const file = async () => join(await mkdtemp(join(tmpdir(), 'studio-ledger-')), 'ledger.jsonl');
const charge = (id: string, micros: number) => ({
  id,
  what: 'portrait',
  hero: 'h',
  code: 'c',
  micros,
});
const JAN = Date.UTC(2027, 0, 10);

describe('the ledger', () => {
  it('holds the most a call may cost, then writes down what it did cost', async () => {
    const ledger = new Ledger(await file(), 1000, () => JAN);
    expect(await ledger.reserve(charge('a', 600))).toBe(true);
    expect(await ledger.spent()).toBe(600);
    await ledger.settle('a', 50, 'image');
    expect(await ledger.spent()).toBe(50);
  });

  it('sends nothing past the month’s limit, however many ask at once', async () => {
    const ledger = new Ledger(await file(), 1000, () => JAN);
    const asked = await Promise.all(
      Array.from({ length: 10 }, (_, i) => ledger.reserve(charge(String(i), 300))),
    );
    expect(asked.filter(Boolean)).toHaveLength(3);
    expect(await ledger.spent()).toBe(900);
  });

  it('counts a call nobody settled, or of an unknown price, whole', async () => {
    const path = await file();
    const ledger = new Ledger(path, 1000, () => JAN);
    await ledger.reserve(charge('lost', 400));
    await ledger.reserve(charge('dear', 300));
    await ledger.settle('dear', null, 'failed');
    // The studio was started anew: the file is all it knows.
    expect(await new Ledger(path, 1000, () => JAN).spent()).toBe(700);
  });

  it('begins every month from nothing, and keeps a call in the month it was sent', async () => {
    const path = await file();
    let now = Date.UTC(2027, 0, 31, 23, 59);
    const ledger = new Ledger(path, 1000, () => now);
    await ledger.reserve(charge('late', 900));
    now = Date.UTC(2027, 1, 1, 0, 1);
    await ledger.settle('late', 100, 'image');
    expect(await ledger.spent()).toBe(0);
    expect(await ledger.spent(JAN)).toBe(100);
    expect(await ledger.reserve(charge('next', 1000))).toBe(true);
  });

  it('counts money spent elsewhere, and says what the month went for', async () => {
    const ledger = new Ledger(await file(), 1000, () => JAN);
    await ledger.note(250, 'trials');
    await ledger.reserve(charge('a', 300));
    await ledger.settle('a', 40, 'image');
    expect(await ledger.spent()).toBe(290);
    expect([...(await ledger.report())]).toEqual([
      ['trials', { n: 1, micros: 250 }],
      ['portrait', { n: 1, micros: 40 }],
    ]);
  });

  it('never takes a file it cannot read for an empty one', async () => {
    const path = await file();
    const ledger = new Ledger(path, 1000, () => JAN);
    await ledger.reserve(charge('a', 300));
    await appendFile(path, '{"at":1,"kind":"res');
    await expect(ledger.spent()).rejects.toThrow('cut short');
    await expect(ledger.reserve(charge('b', 1))).rejects.toThrow('cut short');
    expect(await readFile(path, 'utf8')).not.toContain('"b"');
  });
});
