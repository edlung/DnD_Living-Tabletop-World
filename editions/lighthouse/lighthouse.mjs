// Start with Node from the unpacked master edition. No install or internet needed.
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createTable } from './lan-room.mjs';

const root = new URL('.', import.meta.url);
const read = (name) => readFile(new URL(name, root));
const files = JSON.parse(await read('lan-files.json'));
const common = ['lan-client.js', 'lan.css'];
const guests = new Set([
  ...files.player,
  ...common,
  'lan-guest.js',
  'lan-entry.js',
  'lan-entry.html',
]);
const book = new Set(
  [...files.player, ...files.master].filter(
    (s) => !s.endsWith('.mjs') && !s.startsWith('Start.') && s !== 'lan-files.json',
  ),
);
const types = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.wav': 'audio/wav',
};
const addresses = () =>
  Object.values(networkInterfaces())
    .flat()
    .filter(
      (i) =>
        i.family === 'IPv4' &&
        !i.internal &&
        /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address),
    )
    .map((i) => i.address);

function documentFor(bytes, role) {
  const scripts =
    role === 'book'
      ? ['runtime/lan-qr.generated', 'lan-client', 'lan-host']
      : ['lan-client', 'lan-guest'];
  const tag = (name) => `<script defer src="${name}.js"></script>`;
  const visual =
    role === 'player'
      ? ['projection', 'battle-display', 'interludes']
          .map((n) => `<link rel="stylesheet" href="${n}.css">`)
          .join('')
      : '';
  return String(bytes)
    .replace('<html lang="ru"', `<html lang="ru" data-lan="${role}"`)
    .replace("connect-src 'none'", "connect-src 'self'")
    .replace(
      '<script defer src="icons.js">',
      visual +
        '<link rel="stylesheet" href="lan.css">' +
        scripts.map(tag).join('') +
        '<script defer src="icons.js">',
    )
    .replace(
      '<script defer src="player.js">',
      tag('frames') + tag('map-focus') + '<script defer src="player.js">',
    );
}
async function json(req, limit) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error('size');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString());
}
async function serve(address, port, prefix, api, privateBook) {
  const allowed = privateBook ? book : guests;
  let host;
  const server = createServer(async (req, res) => {
    const end = (code, body = '', type = 'text/plain; charset=utf-8') => {
      res.writeHead(code, {
        'Content-Type': type,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'X-Frame-Options': 'DENY',
        'Content-Security-Policy': "frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
      });
      res.end(body);
    };
    try {
      const path = req.url;
      if (!host || req.headers.host !== host || !path.startsWith(prefix)) return end(404);
      const name = path.slice(prefix.length) || (privateBook ? 'index.html' : 'lan-entry.html');
      if (name === 'link' && req.method === 'POST') {
        if (
          req.headers.origin !== 'http://' + host ||
          req.headers['content-type'] !== 'application/json'
        )
          return end(403);
        // Only the book posts full snapshots including both the journal and contacts.
        const data = await json(req, privateBook ? 786432 : 65536);
        return end(
          200,
          JSON.stringify(api.request(privateBook, data, req.socket.remoteAddress)),
          'application/json',
        );
      }
      if (req.method !== 'GET') return end(404);
      const match = !privateBook && /^shown\/([a-f0-9]{32})\/(art\/[a-z0-9-]+\.webp)$/.exec(name);
      if (match && api.allows(match[1], match[2]))
        return end(200, await read(match[2]), types['.webp']);
      if (!allowed.has(name)) return end(404);
      let bytes = await read(name);
      if (privateBook && name === 'index.html') bytes = documentFor(bytes, 'book');
      if (!privateBook && ['player.html', 'tv.html'].includes(name))
        bytes = documentFor(bytes, name.split('.')[0]);
      return end(200, bytes, types[extname(name)]);
    } catch {
      end(400);
    }
  });
  server.requestTimeout = 8000;
  server.headersTimeout = 6000;
  await new Promise((resolve, reject) =>
    server.once('error', reject).listen(port, address, resolve),
  );
  host = address + ':' + server.address().port;
  return {
    url: 'http://' + host + prefix,
    close: () => {
      server.close();
      server.closeAllConnections();
    },
  };
}
export async function launch({ address = '127.0.0.1', port = 0 } = {}) {
  if (address !== '127.0.0.1' && !addresses().includes(address)) throw new Error('address');
  let room;
  const api = {
    request: (...args) => room.request(...args),
    allows: (...args) => room.allows(...args),
  };
  const dm = await serve('127.0.0.1', port, '/' + randomBytes(24).toString('hex') + '/', api, true);
  try {
    const guest = await serve(address, port ? port + 1 : 0, '/', api, false);
    room = createTable(guest.url);
    return {
      book: dm.url + 'index.html',
      guest: guest.url,
      close: () => {
        guest.close();
        dm.close();
      },
    };
  } catch (e) {
    dm.close();
    throw e;
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const options = addresses();
  const arg = process.argv.slice(2).find((s) => s.startsWith('--address='));
  const address = process.argv.includes('--local') ? '127.0.0.1' : (arg?.slice(10) ?? options[0]);
  if (!address) {
    console.error(
      'Нет адреса домашней сети. Подключитесь к Wi-Fi или запустите node lighthouse.mjs --local для проверки на этом компьютере.',
    );
    process.exitCode = 1;
  } else
    try {
      const game = await launch({ address, port: 8787 });
      console.log('Маяк Между Ветрами · Откройте книгу только на этом компьютере');
      console.log(game.book);
      console.log(
        'В книге нажмите «Стол мастера» → «Устройства». Гостям дайте адрес и код из книги.',
      );
      console.log('Адрес для игроков и ТВ', game.guest);
      if (options.length > 1)
        console.log(
          'Другую сеть можно выбрать командой node lighthouse.mjs --address=АДРЕС',
          options.join(' · '),
        );
      console.log(
        'Используйте доверенную домашнюю сеть. Не закрывайте это окно во время игры. Для остановки нажмите Ctrl+C.',
      );
    } catch (e) {
      console.error(
        e.code === 'EADDRINUSE'
          ? 'Этот стол уже запущен или занят порт 8787 либо 8788. Закройте прошлый запуск.'
          : 'Проверьте адрес домашней сети и распаковку папки мастера.',
      );
      process.exitCode = 1;
    }
}
