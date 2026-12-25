import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { describe, expect, it } from 'vitest';

/** The daily copy on the VPS (`deploy/backup/backup.py`), run as it is there, over a folder of the test's own. */
const SCRIPT = join(import.meta.dirname, '../deploy/backup/backup.py');
const DAY = 86_400_000;
const stamp = (at: number) =>
  new Date(at)
    .toISOString()
    .replace(/\.\d+Z$/, 'Z')
    .replace(/[-:]/g, '');

function server() {
  const root = mkdtempSync(join(tmpdir(), 'ltw-backup-'));
  const put = (path: string, data: string | Uint8Array) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), data);
  };
  // A stand-in for docker: it writes down what it was told, and both containers work.
  put(
    'bin/docker',
    `#!/bin/sh\necho "$@" >> "${root}/docker.log"\n[ "$1" = ps ] && echo 1a2b\nexit 0\n`,
  );
  chmodSync(join(root, 'bin/docker'), 0o755);
  put('opt/ltw-studio/.env', 'OPENAI_API_KEY=not-for-a-copy');
  put('opt/ltw-studio/data/codes.json', '[{"id":"a"}]');
  put('opt/ltw-studio/data/ledger.jsonl', '{"at":1}\n');
  put('opt/ltw-studio/data/heroes/h1.json', '{"id":"h1","name":"Ивар"}');
  put('opt/ltw-studio/data/pictures/h1/p1.webp', new Uint8Array([0, 255, 13, 10, 0]));
  put('opt/ltw-relay/tables/0a.json', '{"v":1}');
  const run = (...words: string[]) => {
    const { status, stdout, stderr } = spawnSync('python3', ['-IB', SCRIPT, ...words], {
      encoding: 'utf8',
      env: { LTW_BACKUP_ROOT: root, PATH: `${root}/bin:${process.env['PATH'] ?? ''}` },
    });
    return { status, said: stdout + stderr };
  };
  const shelf = (name: string) => {
    const at = join(root, 'var/backups', `ltw-${name}`);
    return existsSync(at) ? readdirSync(at).sort() : [];
  };
  const read = (path: string) => readFileSync(join(root, path), 'utf8');
  return { root, put, run, shelf, read };
}
const inside = (archive: string) =>
  spawnSync('tar', ['-tzf', archive], { encoding: 'utf8' }).stdout.trim().split('\n').sort();

describe('the daily copy of the heroes and the tables', () => {
  it('keeps both folders, for root alone, without the keys and what is half written', () => {
    const { root, put, run, shelf } = server();
    put('opt/ltw-studio/data/heroes/h1.json.7.1.tmp', '{"id":');
    mkdirSync(join(root, 'opt/ltw-studio/data/codes.json.lock'));
    expect(run('make')).toMatchObject({ status: 0 });
    const [studio = ''] = shelf('studio');
    expect(shelf('studio')).toHaveLength(1);
    expect(shelf('relay')).toHaveLength(1);
    const archive = join(root, 'var/backups/ltw-studio', studio);
    expect(statSync(archive).mode & 0o777).toBe(0o600);
    expect(statSync(dirname(archive)).mode & 0o777).toBe(0o700);
    expect(inside(archive)).toEqual([
      'SHA256SUMS',
      'data/codes.json',
      'data/heroes/h1.json',
      'data/ledger.jsonl',
      'data/pictures/h1/p1.webp',
    ]);
    expect(run('check', archive)).toMatchObject({ status: 0 });
  });

  it('keeps fourteen days, and touches nothing it did not make', () => {
    const { put, run, shelf } = server();
    const copy = (days: number) => `ltw-studio-${stamp(Date.now() - days * DAY)}.tar.gz`;
    const [last, gone] = [copy(13), copy(15)];
    for (const name of [last, gone, 'by-hand.tar.gz', 'ltw-studio-old.txt'])
      put(`var/backups/ltw-studio/${name}`, 'x');
    expect(run('make').status).toBe(0);
    const left = shelf('studio');
    expect(left).toHaveLength(4);
    expect(left).toEqual(expect.arrayContaining([last, 'by-hand.tar.gz', 'ltw-studio-old.txt']));
    expect(left).not.toContain(gone);
  });

  it('never lets lost data push the good copies off the shelf', () => {
    const { put, run, shelf } = server();
    const good = `ltw-studio-${stamp(Date.now() - 20 * DAY)}.tar.gz`;
    put(`var/backups/ltw-studio/${good}`, 'x'.repeat(50_000));
    const shrunk = run('make');
    expect(shrunk.status).toBe(1);
    expect(shrunk.said).toContain('no old one is deleted');
    expect(shelf('studio')).toContain(good);
    // The other folder has its copy all the same.
    expect(shelf('relay')).toHaveLength(1);
  });

  it('makes no copy of an empty folder, nor of a link that leads out of it', () => {
    const { root, run, shelf } = server();
    symlinkSync(join(root, 'opt/ltw-studio/.env'), join(root, 'opt/ltw-studio/data/heroes/x.json'));
    expect(run('make')).toMatchObject({ status: 1 });
    expect(shelf('studio')).toEqual([]);
    const bare = server();
    spawnSync('rm', ['-r', join(bare.root, 'opt/ltw-relay/tables/0a.json')]);
    expect(bare.run('make').said).toContain('has no files');
    expect(bare.shelf('relay')).toEqual([]);
    expect(bare.shelf('studio')).toHaveLength(1);
  });

  it('puts the newest copy in the live folder’s place and keeps the former one', () => {
    const { root, put, run, read } = server();
    expect(run('make').status).toBe(0);
    put('opt/ltw-studio/data/codes.json', 'spoiled');
    put('opt/ltw-studio/data/heroes/h2.json', '{}');
    expect(run('restore', 'studio')).toMatchObject({ status: 0 });
    expect(read('opt/ltw-studio/data/codes.json')).toBe('[{"id":"a"}]');
    expect(read('opt/ltw-studio/data/heroes/h1.json')).toContain('Ивар');
    expect(existsSync(join(root, 'opt/ltw-studio/data/heroes/h2.json'))).toBe(false);
    const former = readdirSync(join(root, 'opt/ltw-studio')).filter((x) => x.startsWith('data.'));
    expect(former).toHaveLength(1);
    expect(read(`opt/ltw-studio/${former[0] ?? ''}/codes.json`)).toBe('spoiled');
    expect(read('docker.log').trim().split('\n').slice(1)).toEqual([
      'stop ltw-studio-studio-1',
      'start ltw-studio-studio-1',
    ]);
  });

  it('leaves the live folder and the container alone when the copy is damaged', () => {
    const { root, put, run, read, shelf } = server();
    expect(run('make').status).toBe(0);
    const at = `var/backups/ltw-studio/${shelf('studio')[0] ?? ''}`;
    const bytes = readFileSync(join(root, at));
    put(at, bytes.subarray(0, bytes.length - 40));
    expect(run('check', join(root, at)).status).toBe(1);
    expect(run('restore', 'studio').status).toBe(1);
    expect(read('opt/ltw-studio/data/codes.json')).toBe('[{"id":"a"}]');
    expect(readdirSync(join(root, 'opt/ltw-studio')).sort()).toEqual(['.env', 'data']);
    expect(existsSync(join(root, 'docker.log'))).toBe(false);
  });
});
