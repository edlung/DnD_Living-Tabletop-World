import { describe, expect, it } from 'vitest';

import { hits } from './hits-data.ts';
import { impact, voiceOf } from './audio.ts';

const rms = (samples: Float32Array, from: number, to: number) => {
  let sum = 0;
  for (let i = from; i < to; i += 1) sum += (samples[i] ?? 0) ** 2;
  return Math.sqrt(sum / Math.max(1, to - from));
};

describe('the synthesized dice impacts', () => {
  for (const kind of ['table', 'die'] as const) {
    it(`makes a ${kind} impact that starts softly, peaks below full scale and dies away`, () => {
      const rate = 48_000;
      const samples = impact(rate, kind, 101);
      expect(samples.every(Number.isFinite)).toBe(true);
      const peak = samples.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
      expect(peak).toBeCloseTo(0.9, 5);
      // No click at the very start: the first sample is silent.
      expect(Math.abs(samples[0] ?? 1)).toBeLessThan(0.01);
      // Loud in its first 10 ms, nearly silent in its last 10 ms.
      const head = rms(samples, 0, rate / 100);
      const tail = rms(samples, samples.length - rate / 100, samples.length);
      expect(tail).toBeLessThan(head / 30);
    });
  }

  it('sounds alike for the same seed and differs between seeds', () => {
    expect(impact(44_100, 'table', 7)).toEqual(impact(44_100, 'table', 7));
    expect(impact(44_100, 'table', 7)).not.toEqual(impact(44_100, 'table', 8));
  });
});

describe('the recorded dice impacts', () => {
  it('has hits of a die on the table and of dice among dice, each a real mp3', () => {
    expect(hits.table.length).toBeGreaterThanOrEqual(6);
    expect(hits.dice.length).toBeGreaterThanOrEqual(4);
    for (const item of [...hits.table, ...hits.dice]) {
      const head = Buffer.from(item.slice(0, 8), 'base64');
      // An MP3 frame sync (0xFFEx) or an ID3 tag.
      expect(head[0] === 0xff || head.subarray(0, 3).toString() === 'ID3').toBe(true);
    }
  });

  it('plays a large die lower and louder than the small dice of a handful', () => {
    const big = voiceOf(1);
    const small = voiceOf(0.15);
    expect(big.rate).toBeLessThan(small.rate);
    expect(big.level).toBeGreaterThan(small.level);
    expect(voiceOf(5)).toEqual(voiceOf(1));
    expect(voiceOf(-1)).toEqual(voiceOf(0));
  });
});
