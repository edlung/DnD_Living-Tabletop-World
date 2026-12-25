import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { Codes } from './codes.ts';
import { cleanCode, codeWords, newCode } from './secrets.ts';

const made = async () => {
  const path = join(await mkdtemp(join(tmpdir(), 'studio-codes-')), 'codes.json');
  return { path, codes: new Codes(path) };
};

describe('the owner’s codes', () => {
  it('are read however they are typed, and kept only as a hash', async () => {
    const { path, codes } = await made();
    const { code } = await codes.add('Стол по пятницам', 3);
    expect(await codes.enter(` ${codeWords(code).toLowerCase()} `)).not.toBeNull();
    const kept = await readFile(path, 'utf8');
    expect(kept).not.toContain(code);
    expect(cleanCode('short')).toBeNull();
    expect(cleanCode(newCode())).not.toBeNull();
  });

  it('give each device a token of its own, and nothing for a wrong code', async () => {
    const { codes } = await made();
    const { code, id } = await codes.add('Стол', 3);
    const [first, second] = [await codes.enter(code), await codes.enter(code)];
    expect(first?.token).not.toBe(second?.token);
    expect((await codes.byToken(first?.token ?? ''))?.id).toBe(id);
    expect(await codes.enter(newCode())).toBeNull();
    expect(await codes.byToken('A'.repeat(22))).toBeNull();
  });

  it('count a hero once and stop at their number, also when many begin at once', async () => {
    const { codes } = await made();
    const { id } = await codes.add('Стол', 2);
    expect(await codes.count(id, 'a')).toBe(true);
    expect(await codes.count(id, 'a')).toBe(true);
    const many = await Promise.all(['b', 'c', 'd'].map((hero) => codes.count(id, hero)));
    expect(many.filter(Boolean)).toHaveLength(1);
    await codes.allow(id, 4);
    expect(await codes.count(id, 'e')).toBe(true);
  });

  it('lose nothing when the server and the owner’s command line write at once', async () => {
    const { path, codes } = await made();
    const other = new Codes(path);
    await Promise.all([
      ...Array.from({ length: 6 }, (_, i) => codes.add(`Сервер ${String(i)}`, 1)),
      ...Array.from({ length: 6 }, (_, i) => other.add(`Владелец ${String(i)}`, 1)),
    ]);
    expect(await codes.all()).toHaveLength(12);
  });

  it('are refused with all their devices once the owner stops them', async () => {
    const { codes } = await made();
    const { code, id } = await codes.add('Стол', 2);
    const { token } = (await codes.enter(code)) ?? { token: '' };
    await codes.stop(id);
    expect(await codes.byToken(token)).toBeNull();
    expect(await codes.enter(code)).toBeNull();
    expect(await codes.count(id, 'a')).toBe(false);
  });
});
