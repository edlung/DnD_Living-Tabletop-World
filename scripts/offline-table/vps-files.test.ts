import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { checkFiles, parseSite, publishedFiles } from './vps-files.ts';

const digest = createHash('sha256').update('expected').digest('hex');
const row = (name: string) => `${digest}  site/${name}\n`;

describe('Lighthouse release checks', () => {
  it('loads the separately published web edition including guests and accounts', async () => {
    const files = await publishedFiles();
    for (const name of [
      'index.html',
      'cast-panel.js',
      'cloud-io.js',
      'player.html',
      'tv.html',
      'join/data/player-heroes.generated.js',
      'account/index.html',
      'continue/index.html',
    ])
      expect(files.get(name)).toMatch(/^[a-f0-9]{64}$/);
    expect(files.has('join/data/dm-book.js')).toBe(false);
  });

  it.each([
    '',
    'bad  site/index.html\n',
    `${digest}  service/private.mjs\n`,
    row('../index.html'),
    row('https://example.org/'),
    row('join/%2e%2e/index.html'),
    row('index.html') + row('index.html'),
  ])('rejects an invalid inventory (%#)', (data) => {
    expect(() => parseSite(data)).toThrow();
  });

  it('checks every listed file without following redirects', async () => {
    const names = ['index.html', 'tv.html', 'join/hero.js', 'a.css', 'player.html', 'art/b.webp'];
    const urls: string[] = [];
    await checkFiles(parseSite(names.map(row).join('')), (url, init) => {
      expect(init.redirect).toBe('error');
      expect(init.signal).toBeInstanceOf(AbortSignal);
      urls.push(url.href);
      return Promise.resolve(new Response('expected'));
    });
    expect(urls.sort()).toEqual(
      names.map((name) => 'https://ltw.vardahei.tech/lighthouse/' + name).sort(),
    );
  });

  it.each([
    [404, 'expected'],
    [200, '<html>Shelf fallback</html>'],
    [200, 'unexpected'],
  ] as const)('fails on HTTP %i or different bytes', async (status, body) => {
    const files = parseSite(row('cast-panel.js'));
    await expect(
      checkFiles(files, () => Promise.resolve(new Response(body, { status }))),
    ).rejects.toThrow('cast-panel.js');
  });
});
