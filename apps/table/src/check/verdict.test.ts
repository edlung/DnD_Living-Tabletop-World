import { describe, expect, it } from 'vitest';

import { browserOf, checkLine, floorMark, megabytes, verdictOf, type Probe } from './verdict.ts';

const probe = (id: string, mark: Probe['mark'], roles: Probe['roles']): Probe => ({
  id,
  title: id,
  mark,
  said: '',
  roles,
});

describe('the check of a device', () => {
  it('knows the browser and its version from its own words', () => {
    expect(
      browserOf(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 15_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.4 Mobile/15E148 Safari/604.1',
      ),
    ).toEqual({ name: 'Safari', version: 15.4 });
    // Chrome on an iPhone is Safari's engine of the system's version.
    expect(
      browserOf(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 14_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/118.0 Mobile/15E148 Safari/604.1',
      ),
    ).toEqual({ name: 'Safari', version: 14.8 });
    expect(
      browserOf(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15',
      ),
    ).toEqual({ name: 'Safari', version: 17.2 });
    expect(
      browserOf(
        'Mozilla/5.0 (Linux; Android 10; BRAVIA 4K VH2) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/94.0.4606.71 Safari/537.36',
      ),
    ).toEqual({ name: 'Chrome', version: 94 });
    expect(
      browserOf(
        'Mozilla/5.0 (Linux; Android 12; SM-A525F) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/16.0 Chrome/92.0.4515.166 Mobile Safari/537.36',
      ),
    ).toEqual({ name: 'Samsung', version: 16 });
    expect(
      browserOf('Mozilla/5.0 (X11; Linux x86_64; rv:128.0) Gecko/20100101 Firefox/128.0'),
    ).toEqual({ name: 'Firefox', version: 128 });
    expect(browserOf('SmartTV/1.0')).toBeNull();
  });

  it('holds the browser to the floor the table is built for', () => {
    expect(floorMark({ name: 'Safari', version: 15.4 })).toBe('ok');
    expect(floorMark({ name: 'Safari', version: 15.2 })).toBe('no');
    expect(floorMark({ name: 'Chrome', version: 94 })).toBe('ok');
    expect(floorMark({ name: 'Chrome', version: 87 })).toBe('no');
    expect(floorMark({ name: 'Samsung', version: 16 })).toBe('no');
    expect(floorMark(null)).toBe('weak');
  });

  it('judges each screen by the probes it needs', () => {
    const probes = [
      probe('storage', 'ok', ['dm', 'tv', 'player']),
      probe('fullscreen', 'weak', ['tv']),
      probe('database', 'no', ['dm']),
      probe('screen', 'info', []),
    ];
    expect(verdictOf(probes, 'dm')).toBe('no');
    expect(verdictOf(probes, 'tv')).toBe('weak');
    expect(verdictOf(probes, 'player')).toBe('ok');
    expect(checkLine(probes)).toBe('dm:no tv:weak player:ok; fullscreen:weak database:no');
    expect(checkLine([probe('storage', 'ok', ['dm'])])).toBe('dm:ok tv:ok player:ok');
  });

  it('says sizes in megabytes and gigabytes with a comma', () => {
    expect(megabytes(512 * 1024 ** 2)).toBe('512\u00a0МБ');
    expect(megabytes(2.5 * 1024 ** 3)).toBe('2,5\u00a0ГБ');
  });
});
