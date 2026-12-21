import { describe, expect, it } from 'vitest';

import { deviceWord, readDevice, readRemoteStatus } from './status.ts';

describe('the device a hero’s status comes from', () => {
  it('is read only when well-formed', () => {
    expect(readDevice({ device: 'a1b2c3d4e5' })).toBe('a1b2c3d4e5');
    expect(readDevice({ device: 'A1' })).toBeNull();
    expect(readDevice({})).toBeNull();
    expect(readDevice('a1b2c3d4e5')).toBeNull();
    expect(readDevice(null)).toBeNull();
  });

  it('is made once on a device and kept', () => {
    const kept = new Map<string, string>();
    const get = (key: string) => kept.get(key) ?? null;
    const set = (key: string, value: string) => {
      kept.set(key, value);
    };
    const first = deviceWord(get, set);
    expect(first).toMatch(/^[a-z0-9]{10}$/);
    expect(deviceWord(get, set)).toBe(first);
    // A word that is not one is made anew.
    kept.set('device', 'NOT A WORD');
    expect(deviceWord(get, set)).not.toBe('NOT A WORD');
  });
});

it('reads optional no-dice results without discarding HP on an older or malformed status', () => {
  const base = { v: 1, campaign: 'c', hero: 'finn', hp: 0, max: 31, saves: { ok: 0, fail: 0 } };
  const read = (extra: object) => readRemoteStatus({ ...base, ...extra }, 'c', ['finn'], 5);
  const marks = { skipped: ['abcdef123456'], autoFailed: ['aaaa1234'] };
  expect(read(marks)).toEqual({ ...read({}), ...marks });
  expect(read({ skipped: ['x!'], autoFailed: Array<string>(33).fill('abcdef') })).toEqual(read({}));
  expect(read({ hero: 'other', ...marks })).toBeNull();
});
