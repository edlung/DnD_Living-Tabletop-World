import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { landingPassage, type DiceTake } from '../../apps/web/src/dice/recorded-dice.ts';

describe('the Lighthouse microphone takes', () => {
  it.each<DiceTake>([
    '1d4',
    '1d6',
    '1d8',
    '1d10',
    '1d12',
    '1d20',
    '2d6',
    '2d10',
    '2d20',
    '4d6',
    '8d6',
  ])('%s ships as a complete, unclipped PCM take with an audible settling contact', (take) => {
    const bytes = readFileSync(
      new URL('../../apps/web/src/dice/samples/' + take + '.wav', import.meta.url),
    );
    expect(bytes.toString('ascii', 0, 4)).toBe('RIFF');
    expect(bytes.toString('ascii', 8, 12)).toBe('WAVE');
    expect(bytes.toString('ascii', 36, 40)).toBe('data');
    expect(bytes.readUInt16LE(20)).toBe(1);
    expect(bytes.readUInt16LE(22)).toBe(1);
    expect(bytes.readUInt16LE(34)).toBe(16);
    const rate = bytes.readUInt32LE(24);
    const samples = bytes.readUInt32LE(40) / 2;
    expect(rate).toBe(44100);
    expect(44 + samples * 2).toBe(bytes.length);
    const tail = landingPassage(take, samples / rate);
    let peak = 0,
      ending = 0;
    for (let i = 0; i < samples; i++) {
      const value = Math.abs(bytes.readInt16LE(44 + i * 2)) / 32768;
      peak = Math.max(peak, value);
      if (i >= tail.offset * rate) ending = Math.max(ending, value);
    }
    expect(peak).toBeGreaterThan(0.29);
    expect(peak).toBeLessThan(0.39);
    expect(ending).toBeGreaterThan(0.012);
    expect(ending).toBeLessThan(peak);
    expect(bytes.readInt16LE(bytes.length - 2)).toBe(0);
  });
});
