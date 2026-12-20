import { constants, deflateRawSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { InflateError, inflateRaw } from './inflate.ts';

const text = (bytes: Uint8Array): string => new TextDecoder().decode(bytes);
const sheet = JSON.stringify({
  v: 1,
  book: { id: 'lighthouse', title: 'Маяк Между Ветрами' },
  hero: {
    key: 'finn',
    name: 'Финн Меднолист',
    description: 'Юный механик с «Чайника». '.repeat(20),
    sheet: { abilities: { str: 10, dex: 16, con: 12, int: 14, wis: 10, cha: 13 }, level: 3 },
    weapons: ['dagger', 'shortbow'],
  },
});
const noise = (length: number): Uint8Array => {
  // The same bytes every run: a small generator, not the machine's randomness.
  let seed = 42;
  return Uint8Array.from({ length }, () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed & 0xff;
  });
};

describe('raw DEFLATE read in the page (offline Stage 1620)', () => {
  it('reads what zlib wrote, however it was packed', () => {
    for (const level of [0, 1, 6, 9])
      expect(text(inflateRaw(deflateRawSync(sheet, { level })))).toBe(sheet);
    // Fixed codes, and a stream of several blocks.
    expect(text(inflateRaw(deflateRawSync(sheet, { strategy: constants.Z_FIXED })))).toBe(sheet);
    expect(text(inflateRaw(deflateRawSync('к20', { strategy: constants.Z_FIXED })))).toBe('к20');
    const long = sheet.repeat(40);
    expect(text(inflateRaw(deflateRawSync(long, { level: 9, memLevel: 1 })))).toBe(long);
    expect(inflateRaw(deflateRawSync(''))).toEqual(new Uint8Array(0));
  });

  it('reads bytes that do not pack, and long runs', () => {
    const rough = noise(70_000);
    expect(inflateRaw(deflateRawSync(rough))).toEqual(rough);
    const run = new Uint8Array(50_000).fill(7);
    expect(inflateRaw(deflateRawSync(run))).toEqual(run);
  });

  it('refuses a damaged stream and one that is too long', () => {
    const packed = deflateRawSync(sheet);
    expect(() => inflateRaw(packed.subarray(0, packed.length - 6))).toThrow(InflateError);
    expect(() => inflateRaw(Uint8Array.from([0x07]))).toThrow(InflateError);
    expect(() => inflateRaw(Uint8Array.from([0x01, 0x05, 0x00, 0x00, 0x00]))).toThrow(InflateError);
    expect(() => inflateRaw(new Uint8Array(0))).toThrow(InflateError);
    expect(() => inflateRaw(deflateRawSync(sheet.repeat(40)), 1000)).toThrow(InflateError);
  });
});
