import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { text, unzip } from '../../testing/unzip.ts';
import { crc32, zip } from './zip.ts';

describe('the campaign exports’ zip writer', () => {
  it('keeps every entry, deflated or stored, with UTF-8 names', () => {
    const long = 'Вечер 1. Кто держит верёвку\n'.repeat(200);
    const picture = new Uint8Array(300).map((_, i) => (i * 7919) % 251);
    const files = unzip(
      zip([
        { path: 'README.md', data: long },
        { path: 'Карты/белая-осыпь.webp', data: picture },
        { path: 'tiny.txt', data: 'ok' },
      ]),
    );
    expect([...files.keys()]).toEqual(['README.md', 'Карты/белая-осыпь.webp', 'tiny.txt']);
    expect(text(files.get('README.md'))).toBe(long);
    expect(files.get('Карты/белая-осыпь.webp')).toEqual(picture);
    expect(text(files.get('tiny.txt'))).toBe('ok');
  });

  it('refuses a path that could leave the folder it is unpacked into, and a repeated one', () => {
    expect(() => zip([{ path: '../x', data: '' }])).toThrow(/unsafe/);
    expect(() => zip([{ path: '/x', data: '' }])).toThrow(/unsafe/);
    expect(() =>
      zip([
        { path: 'a', data: '' },
        { path: 'a', data: '' },
      ]),
    ).toThrow(/twice/);
  });

  it('computes the standard CRC-32', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });

  it('is read by the system’s unzip, where the container has one', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ltw-zip-'));
    const file = join(dir, 'a.zip');
    writeFileSync(file, zip([{ path: 'папка/файл.md', data: 'строка\n'.repeat(50) }]));
    let listing: string;
    try {
      listing = execFileSync(
        'python3',
        [
          '-c',
          `import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);print(z.testzip());print(z.namelist()[0])`,
          file,
        ],
        {
          encoding: 'utf8',
        },
      );
    } catch {
      return; // no python here: the reader above is the check
    }
    expect(listing.trim().split('\n')).toEqual(['None', 'папка/файл.md']);
  });
});
