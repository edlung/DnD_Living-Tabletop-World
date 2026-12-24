import { BUILDS } from '../builds/builds.ts';
import type { Hero } from '../data.ts';
import { hearClass, readClassWord } from '../hero-class.ts';
import { cleanName, giveName, givenName } from '../hero-names.ts';
import type { Kept } from './hero-state.ts';
import { CLASSES } from '../words.ts';
import { h, store } from '../html.ts';
import { sayNext } from './card-keep.ts';
import { drawAnew } from '../redraw.ts';

/**
 * The table's word on the card (offline Stage 1490, ADR 0091): the level the DM's table has
 * reached and the name the DM gave this hero, heard from the book over the relay. The card follows
 * both, says once what changed, and from then on shows the level as the DM's — its own «−» and «+»
 * are for a table whose book it cannot hear.
 */
const ledKey = (campaign: string) => `leveltold:${campaign}`;

/** Whether the DM's book has told this phone the table's level. */
export const levelLed = (campaign: string): boolean => store.get<boolean>(ledKey(campaign), false);

/** In the place of the player's own «−» and «+» once the master leads the level. */
export const LED = h`<p class="soft level-led">Уровень ведёт мастер.</p>`;

interface Hooks {
  readonly root: HTMLElement;
  readonly campaign: string;
  readonly hero: string;
  /** The hero's name in its book, and the lowest level it is written at. */
  readonly bookName: string;
  readonly lowest: number;
  /** The level the card stands at, and where it is kept. */
  readonly level: number;
  readonly levelKey: string;
  readonly stateKey: string;
  readonly kept: () => Kept;
  readonly save: (next: Kept) => void;
}

/** Renames the hero on this phone; the book hears it with the hero's next copy and gives it to all. */
export function callHero(
  o: Pick<Hooks, 'campaign' | 'hero' | 'bookName' | 'stateKey' | 'kept' | 'save'>,
  name: string,
): void {
  const wanted = cleanName(name) || o.bookName;
  giveName(o.campaign, o.hero, wanted, o.bookName);
  o.save({ ...o.kept(), called: wanted });
  sayNext(o.stateKey, `Теперь героя зовут ${wanted}.`);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export function tableHeard(
  o: Hooks,
  heard: { readonly level: number; readonly name: string | null },
): void {
  const said: string[] = [];
  const first = !levelLed(o.campaign);
  if (first) store.set(ledKey(o.campaign), true);
  if (heard.level !== o.level && heard.level >= o.lowest) {
    store.set(o.levelKey, heard.level);
    said.push(`Мастер ведёт уровень стола: теперь ${String(heard.level)}.`);
  }
  const before = givenName(o.campaign, o.hero);
  // A name the player gave waits until the book has taken it; then the master may change it again.
  const { called } = o.kept();
  if (called !== undefined && called !== (heard.name ?? o.bookName))
    heard = { ...heard, name: called };
  else if (called !== undefined) {
    const next = { ...o.kept() };
    delete next.called;
    o.save(next);
  }
  giveName(o.campaign, o.hero, heard.name ?? '', o.bookName);
  const after = givenName(o.campaign, o.hero);
  if (after !== before) said.push(`Имя героя за этим столом: ${after ?? o.bookName}.`);
  if (said.length === 0) {
    // Nothing changed but who leads the level: said in place, without drawing the card again (a
    // throw or an open sheet is not cut short).
    if (first) {
      const own = o.root.querySelector<HTMLElement>('.player-level .p-level');
      if (own) own.outerHTML = LED.text;
    }
    return;
  }
  sayNext(o.stateKey, said.join(' '));
  // The card is drawn again with the level and the name, as after its own level's change.
  drawAnew();
}

/**
 * The class the DM gave this hero, heard over the relay (offline Stage 1730, ADR 0107): kept, and
 * when it is another class than the card shows, said once and the card drawn again with it.
 */
export function classHeard(
  campaign: string,
  hero: Hero,
  body: Readonly<Record<string, unknown>>,
  stateKey: string,
): void {
  // One word for the table: this hero's part of it, if the DM chose anything for it.
  const classes = body['classes'];
  if (typeof classes !== 'object' || classes === null || !(hero.key in classes)) return;
  const word = readClassWord({
    build: (classes as Record<string, unknown>)[hero.key],
    magic: body['magic'],
  });
  if (!word) return;
  const shown = hero.sheet.classes[0]?.classId ?? '';
  const comes = word.build ? (BUILDS[word.build]?.classId ?? shown) : (hero.bookClass ?? shown);
  hearClass(campaign, hero.key, word);
  if (comes === shown) return;
  sayNext(stateKey, `Мастер дал герою класс: ${CLASSES[comes] ?? comes}.`);
  drawAnew();
}

/** The book's words to the card with the class taken first (offline Stage 1730). */
export const withClassWord =
  (
    campaign: string,
    hero: Hero,
    stateKey: string,
    others: (word: {
      readonly kind: string;
      readonly body: Readonly<Record<string, unknown>>;
    }) => void,
  ) =>
  (word: { readonly kind: string; readonly body: Readonly<Record<string, unknown>> }): void => {
    if (word.kind === 'class') classHeard(campaign, hero, word.body, stateKey);
    else others(word);
  };
