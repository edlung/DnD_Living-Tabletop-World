import { describe, expect, it } from 'vitest';

import { deviceWord, readDevice } from './status.ts';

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
