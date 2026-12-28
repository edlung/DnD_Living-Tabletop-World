import type { Campaign } from '../data.ts';
import { art, coverOf, type Look } from './look.ts';

/**
 * A page comes whole. Its pictures are decoded and its letters are there before it takes the place of
 * the one on the glass, or after the longest a hand will wait; and what a book can show next is
 * fetched while nothing is asked of it, so a picture is never a dark box first.
 */
const LONGEST_MS = 900;
/** With nothing on the glass yet a page is shown sooner, and its pictures come to it. */
const FIRST_MS = 350;
const longest = (): number =>
  document.querySelector('#app')?.childElementCount ? LONGEST_MS : FIRST_MS;
const within = (work: Promise<unknown>, ms: number): Promise<unknown> =>
  Promise.race([
    work,
    new Promise((done) => {
      window.setTimeout(done, ms);
    }),
  ]);

export async function pictures(
  urls: readonly (string | null | undefined)[],
  ms = longest(),
): Promise<void> {
  const wanted = [...new Set(urls.filter((url): url is string => Boolean(url)))];
  await within(
    Promise.all(
      wanted.map((url) => {
        const image = new Image();
        image.src = url;
        return image.decode().catch(() => undefined);
      }),
    ),
    ms,
  );
}

/** The letters a page is set in: `face` is the book's own, for its names and headings. */
export async function letters(face: string): Promise<void> {
  const text = "'Old Standard TT'";
  await within(
    Promise.all(
      [
        `400 30px ${face}`,
        `400 20px ${text}`,
        `italic 400 20px ${text}`,
        `700 20px ${text}`,
        "400 20px 'Marck Script'",
      ].map((font) => document.fonts.load(font, 'Яя1').catch(() => undefined)),
    ),
    longest(),
  );
}

/** How many of the book's letters are here: a page is measured anew when more have come. */
export const lettersHere = (): number =>
  [...document.fonts].filter((face) => face.status === 'loaded').length;
const LOOKS_MS = 500;
const LOOKS = 40;
/**
 * Told when letters come. WebKit says nothing of those that come after its first «loadingdone» (a slow
 * tablet, 2026-12-28), and the pages stayed laid out for a stranger's: so for the first seconds the book looks itself.
 */
export function whenLettersCome(told: () => void): () => void {
  let here = lettersHere();
  let looks = 0;
  const look = () => {
    looks += 1;
    if (looks >= LOOKS) window.clearInterval(watch);
    const now = lettersHere();
    if (now === here) return;
    here = now;
    told();
  };
  const watch = window.setInterval(look, LOOKS_MS);
  document.fonts.addEventListener('loadingdone', told);
  return () => {
    window.clearInterval(watch);
    document.fonts.removeEventListener('loadingdone', told);
  };
}

/** The engraved signs and the seals: small, and on every page. */
export const signs = (): string[] =>
  [
    ...['bag', 'camp', 'candle', 'crown', 'die', 'eye', 'heart', 'key', 'letter', 'party'],
    ...['quill', 'shield', 'skull', 'steps', 'swords', 'table', 'turn', 'wheel'],
  ]
    .map((name) => art(`gl-${name}`))
    .concat(
      ['camp', 'candle', 'die', 'eye', 'letter', 'skull', 'swords', 'wheel'].map((name) =>
        art(`seal-${name}`),
      ),
    );

/** What the bookcase, the drawer and the table under an open book are made of. */
export const wood = (): string[] =>
  [
    ...['case-wall', 'case-post', 'case-shelf', 'case-top-l', 'case-top-m', 'case-top-r'],
    ...['case-drawer', 'drawer-in', 'table', 'page', 'velvet', 'l-blank'],
  ].map((name) => art(name));

/** What the pages of a book show, nearest first; at the end the shelf it is put back on. */
export function picturesOf(campaign: Campaign, look: Look): string[] {
  const camp = look.camp();
  const all = [
    look.ribbon(),
    ...[1, 2, 3, 4, 5, 6].map((n) => art(`n-${String(n)}`)),
    look.cover(),
    campaign.worldMap?.src,
    camp ? look.plate(camp) : null,
    ...Object.keys(campaign.places).map((key) => look.place(key)),
    ...campaign.heroes.flatMap((hero) => [look.portrait(hero.key), look.face(hero.key)]),
    ...campaign.people.flatMap((who) => [look.portrait(who.key), look.face(who.key)]),
    ...campaign.encounters.flatMap((fight) => [
      fight.map?.src,
      ...Object.values(fight.foes).map((foe) => foe.token?.src),
    ]),
    ...Object.values(campaign.items).map((item) => item.img?.src),
    ...campaign.clues.map((clue) => clue.img?.src),
    coverOf(campaign.id),
    ...wood(),
  ];
  return [...new Set(all.filter((url): url is string => Boolean(url)))];
}

const AT_ONCE = 4;
/** Fetches them a few at a time and holds them until the book is closed. */
export function ahead(urls: readonly string[], after = 500): () => void {
  const sparing = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  if (sparing) return () => undefined;
  const queue = [...urls];
  const held: HTMLImageElement[] = [];
  const next = () => {
    const src = queue.shift();
    if (!src) return;
    const image = new Image();
    image.onload = next;
    image.onerror = next;
    image.src = src;
    held.push(image);
  };
  const timer = window.setTimeout(() => {
    for (let i = 0; i < AT_ONCE; i += 1) next();
  }, after);
  return () => {
    window.clearTimeout(timer);
    queue.length = 0;
    held.length = 0;
  };
}
