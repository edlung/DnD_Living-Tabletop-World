// Offline behavior test. Happy DOM simulates the controls, not browser layout or rendering.
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInContext, createContext } from 'node:vm';
import assert from 'node:assert/strict';
import { MessageChannel } from 'node:worker_threads';
const { Window } = await import(createRequire(import.meta.url).resolve('happy-dom'));
const { createCanvas, Path2D, Image, GlobalFonts } = createRequire(import.meta.url)(
  '@napi-rs/canvas',
);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const base = process.argv[2]
  ? process.argv[2] + '/'
  : fileURLToPath(new URL('motion-first/dist/', import.meta.url));
const file = (n) => readFileSync(base + n, 'utf8');
GlobalFonts.registerFromPath(base + 'fonts/cormorant-garamond-cyrillic-700-normal.woff2', 'Folio');
GlobalFonts.registerFromPath(base + 'fonts/alegreya-cyrillic-400-normal.woff2', 'Reader');
const errors = [];
const titles = {};
async function create(name, width = 1440, height = 900) {
  const html = file(name + '.html');
  const window = new Window({
    width,
    height,
    settings: {
      disableJavaScriptFileLoading: true,
      disableJavaScriptEvaluation: true,
      disableCSSFileLoading: true,
      disableIframePageLoading: true,
      disableComputedStyleRendering: false,
      disableErrorCapturing: true,
    },
  });
  const d = window.document;
  d.write(
    html
      .replace(/<script.+?<\/script>/gs, '')
      .replace(
        /<link rel="stylesheet" href="(.*?)"[^>]*>/g,
        (_, css) => '<style>' + file(css) + '</style>',
      ),
  );
  const styles = [...d.querySelectorAll('style')];
  assert.ok(styles.every((s) => s.textContent.length > 80));
  const g = (id) => d.getElementById(id);
  const ctx = createCanvas(width, height).getContext('2d');
  if (g('stage')) {
    Object.defineProperty(g('stage'), 'clientWidth', { value: width });
    Object.defineProperty(g('stage'), 'clientHeight', { value: height });
    g('view').getContext = () => ctx;
  }
  const handles = {
    window,
    document: d,
    console,
    crypto,
    location: window.location,
    sessionStorage: window.sessionStorage,
    localStorage: window.localStorage,
    MutationObserver: window.MutationObserver,
    matchMedia: window.matchMedia.bind(window),
    requestAnimationFrame: () => 1,
    devicePixelRatio: 1,
    URLSearchParams,
    performance,
    setTimeout: window.setTimeout.bind(window),
    clearTimeout: window.clearTimeout.bind(window),
    setInterval: window.setInterval.bind(window),
    clearInterval: window.clearInterval.bind(window),
    MessageChannel,
    Event: window.Event,
    Path2D,
    Image: class extends Image {
      set src(v) {
        super.src = readFileSync(base + v);
      }
    },
    getComputedStyle: window.getComputedStyle.bind(window),
    innerWidth: width,
    innerHeight: height,
    Node: window.Node,
    HTMLElement: window.HTMLElement,
    CSS: window.CSS,
    NodeFilter: window.NodeFilter,
  };
  const scope = createContext(handles);
  const scripts = [...html.matchAll(/<script defer src="([^"]+)/g)].map((m) => m[1]);
  if (name !== 'index')
    assert(
      !scripts.find((s) =>
        /dm-book|storyboard|cast.generated|scene-cues|reading|materials|reader|projector|desk|book/.test(
          s,
        ),
      ),
    );
  if (name === 'tv') assert(!scripts.find((s) => /player-heroes/.test(s)));
  window.addEventListener('error', (e) => errors.push(e.message));
  for (const script of scripts) runInContext(file(script), scope, { filename: script });
  for (let retry = 0; name === 'index' && !g('heading').textContent && retry < 100; retry++)
    await wait(30);
  titles[name] = d.title;
  const one = (q) => {
    const target = d.querySelector(q);
    assert(target, 'missing: ' + q);
    return target;
  };
  const click = (q) => {
    const b = one(q);
    assert(!b.hidden && !b.disabled, 'unavailable ' + q);
    b.click();
  };
  const act = (k) => click('[data-action="' + k + '"]');
  const close = () => click('[data-dismiss]');
  return { window, d, g, scope, scripts, click, close, act, one };
}
const master = await create('index');
const { g, window, d, click, act, one, close } = master;
assert.equal(window.Lantern.pages.length, 36);
assert.equal(g('heading').textContent, 'Ваш стол на празднике');
assert(one('[data-action="prev"]').disabled);
act('motion');
assert(window.Lantern.quiet());
act('story');
assert(g('panel').open);
assert.match(g('page-body').textContent, /Над медными крышами/);
click('[data-tab="guide"]');
assert(g('page-body').querySelector('textarea'));
click('[data-tab="materials"]');
assert(g('page-body').querySelector('.person'));
click('[data-flip="1"]');
assert.equal(g('heading').textContent, 'Три одинаковых звона');
click('[data-tab="guide"]');
click('[data-dice]');
assert.equal(g('panel-title').textContent, 'Проверка сцены');
assert.equal(g('roll-form').querySelector('output').textContent, 'd20 +3 · Сл 10');
close();
act('mark');
act('next');
act('journal');
const value = 'На причале <img src=x> осталось решение';
g('note').value = value;
g('note').dispatchEvent(new window.Event('input'));
click('.journal button[type="submit"]');
close();
act('chapters');
act('resume');
assert.equal(g('heading').textContent, 'Три одинаковых звона');
act('journal');
assert.match(one('.journal').textContent, /осталось решение/);
assert(!one('.journal').querySelector('img'));
close();
act('atlas');
act('place-orchard');
act('chapter-2');
assert.equal(g('heading').textContent, 'Пикник среди недозрелых яблок');
act('cast');
click('[data-kind="battle"]');
assert(one('.battle-field'));
click('[data-kind="map"]');
assert(one('.frame-map'));
close();
act('dice');
assert(g('roll-form').querySelector('[name="audience"]:checked').value === 'self');
close();
act('chapters');
act('chapter-0');
for (const [i, f] of window.Lantern.pages.entries()) {
  assert.equal(g('heading').textContent, f.page.title);
  for (const id of ['person', 'card', 'guide']) {
    act(id);
    assert(g('panel').open);
    if (id === 'guide') {
      assert(g('page-body').textContent.includes(f.page.text.slice(0, 25)));
      click('[data-tab="materials"]');
      if (i === 35) assert.match(g('page-body').textContent, /осталось решение/);
    }
    if (id === 'person') assert.equal(g('panel-title').textContent, f.person.name);
    if (id === 'card' && f.card) assert.equal(g('panel-title').textContent, f.card.title);
    close();
  }
  if (i !== 35) d.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight' }));
}
assert(one('[data-action="next"]').disabled);
assert.equal(window.localStorage.getItem('ltw:offline:lighthouse:1:last'), null);
assert.equal(window.localStorage.getItem('ltw:motion-first:v1:lighthouse:1:last'), '35');
process.stdout.write(
  '36 scenes x 3 panels, bookmarks, notes, escaping, keyboard, dictionary, map, TV preview, private default OK.\n',
);
const player = await create('player', 390, 844);

assert(player.g('hero-hp').textContent.includes('24'));
player.click('[data-hp="-1"]');
await wait(5);
assert.equal(player.one('.health-thread').style.getPropertyValue('--fraction'), String(23 / 24));
assert(player.g('hero-hp').textContent.includes('23'));
player.click('#choose-hero');
player.click('[data-hero="tess"]');
await wait(12);
assert.match(player.one('h1').textContent, /Тэс/);
assert.equal(player.d.querySelectorAll('[data-skill]').length, 18);
assert.equal(player.d.querySelectorAll('[data-ability]').length, 6);
player.click('#dice-open');
assert.equal(player.g('roll-form').querySelector('[name="audience"]:checked').value, 'self');
player.close();
const tv = await create('tv');
assert(tv.one('.frame-idle'));
assert.equal(tv.window.DMBook, undefined);
assert.equal(player.window.DMBook, undefined);
assert.equal(tv.window.LighthouseHeroes, undefined);
// Substitute an empty popup and inspect the *actual* frame selected by projector.js.
// No window handshake or physical second display is implied by this check.
const projected = () => JSON.parse(window.sessionStorage.getItem('ltw:motion-first:v1:projected'));
window.open = () => ({ closed: false });
act('cast');
assert.equal(projected(), null);
click('[data-project]');
assert.deepEqual(projected(), { kind: 'place', art: 'harbor', title: 'Фонарная Гавань' });
const frame = tv.g('frame');
frame.innerHTML = tv.window.PublicFrames.markup(projected());
await wait(4);
assert(frame.querySelector('.frame-place .drift'));
click('[data-kind="battle"]');
assert.equal(projected().kind, 'place');
click('[data-project]');
assert.equal(projected().turn, 0);
click('[data-turn]');
assert.equal(projected().turn, 1);
const firstBattle = projected();
click('[data-kind="map"]');
click('[data-project]');
assert.equal(projected().kind, 'map');
click('[data-kind="battle"]');
click('[data-project]');
assert.deepEqual(projected(), firstBattle);
click('[data-idle]');
assert.deepEqual(projected(), { kind: 'idle' });
frame.innerHTML = tv.window.PublicFrames.markup(projected());
assert(!frame.querySelector('.drift'));
assert(frame.querySelector('.frame-idle'));
close();

assert(!tv.d.body.textContent.includes('решение'));
assert(!tv.window.PublicFrames.valid({ kind: 'place', art: 'other', title: 'bad' }));
assert(!tv.window.TableRolls.valid({ actor: 'test' }));
assert.deepEqual(errors, []);
assert.equal(master.window.Lantern.sound(), false);
assert.equal(master.window.Lantern.quiet(), true);
assert.equal(master.window.Lantern.pages[35].index, 35);
act('motion');
assert(!window.Lantern.quiet());
act('chapters');
act('chapter-0');
for (const [type, x] of [
  ['pointerdown', 300],
  ['pointerup', 84],
]) {
  const ev = new window.PointerEvent(type, {
    pointerType: 'touch',
    isPrimary: true,
    bubbles: true,
    pointerId: 1,
    clientX: x,
    clientY: 200,
  });
  g('view').dispatchEvent(ev);
}
assert.equal(g('heading').textContent, 'Три одинаковых звона');
for (const n of ['index', 'player', 'tv']) {
  assert(file(n + '.html').includes("connect-src 'none'"));
}

assert.equal(new Set(Object.values(titles)).size, 3);
process.stdout.write(
  'Player stats and privacy, TV idle, bundle isolation, frame validation, titles and swipe OK.\n',
);
for (const obj of [master, player, tv]) await obj.window.happyDOM.close();
