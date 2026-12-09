import type { Ability, Campaign, Hero, Sheet } from '../data.ts';
import { inflateRaw } from './inflate.ts';

/**
 * A hero in a QR code (offline Stage 1260, plan §5.3): the DM's book shows a code that carries the
 * hero's whole sheet, so a player's phone opens the card with no network and without the book.
 * The builder writes each hero's code into the pack (`hero.code`: JSON → raw deflate → base64url,
 * at most ~1.7 KB for the library's 227 heroes); the phone opens `#hero-<code>`. What a code holds
 * is checked field by field before the card trusts it: a QR code is input from outside.
 */
export interface HeroCode {
  readonly v: 1;
  readonly book: {
    readonly id: string;
    readonly title: string;
    readonly accent: string;
    readonly lettering: string;
    /** The book rolls no death saving throws (`Campaign.noDeathSaves`); absent otherwise. */
    readonly noDeathSaves?: true;
  };
  readonly hero: {
    readonly key: string;
    readonly name: string;
    readonly description: string;
    readonly sheet: Sheet;
    readonly weapons: readonly string[];
    readonly spells: readonly string[];
    readonly items: readonly { readonly name: string; readonly description: string }[];
  };
}

interface HeroLike {
  readonly key: string;
  readonly name: string;
  readonly description: string;
  readonly sheet: Sheet;
  readonly weapons: readonly { readonly id: string }[];
  readonly spells: readonly { readonly id: string }[];
  readonly items: readonly { readonly name: string; readonly description: string }[];
}

/** What a hero's code carries (the builder's side): words and numbers, no pictures. */
export function heroPayload(
  book: { id: string; title: string; accent: string; lettering: string; noDeathSaves?: boolean },
  hero: HeroLike,
): HeroCode {
  return {
    v: 1,
    book: {
      id: book.id,
      title: book.title,
      accent: book.accent,
      lettering: book.lettering,
      ...(book.noDeathSaves ? { noDeathSaves: true as const } : {}),
    },
    hero: {
      key: hero.key,
      name: hero.name,
      description: hero.description,
      sheet: hero.sheet,
      weapons: hero.weapons.map((w) => w.id),
      spells: hero.spells.map((s) => s.id),
      items: hero.items.map((i) => ({ name: i.name, description: i.description })),
    },
  };
}

export class HeroCodeError extends Error {}

const ABILITIES: readonly Ability[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const COLOUR = /^#[0-9a-fA-F]{3,8}$/;
const text = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.length <= max;
const whole = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
const list = (value: unknown, max: number): value is unknown[] =>
  Array.isArray(value) && value.length <= max;

function asSheet(value: unknown): Sheet | null {
  const s = value as Partial<Record<keyof Sheet, unknown>> | null;
  if (!s || typeof s !== 'object') return null;
  const abilities = s.abilities as Record<string, unknown> | undefined;
  const hp = s.hitPoints as { max?: unknown; current?: unknown } | undefined;
  const skills = s.skills as { proficient?: unknown; expertise?: unknown } | undefined;
  const slots = s.spellSlots as { max?: unknown } | undefined;
  const ok =
    list(s.classes, 4) &&
    s.classes.every(
      (c) =>
        typeof c === 'object' &&
        c !== null &&
        text((c as { classId?: unknown }).classId, 32) &&
        whole((c as { level?: unknown }).level, 1, 20),
    ) &&
    typeof abilities === 'object' &&
    ABILITIES.every((a) => whole(abilities[a], 1, 30)) &&
    whole(hp?.max, 1, 999) &&
    whole(hp.current, 0, 999) &&
    whole(s.armorClass, 1, 40) &&
    whole(s.speedFt, 0, 200) &&
    list(s.savingThrows, 6) &&
    s.savingThrows.every((a) => ABILITIES.includes(a as Ability)) &&
    list(skills?.proficient, 18) &&
    skills.proficient.every((k) => text(k, 32)) &&
    list(skills.expertise, 18) &&
    skills.expertise.every((k) => text(k, 32)) &&
    list(slots?.max, 9) &&
    slots.max.every((n) => whole(n, 0, 9)) &&
    list(s.spellcasting, 3) &&
    s.spellcasting.every(
      (b) =>
        typeof b === 'object' &&
        b !== null &&
        ABILITIES.includes((b as { ability?: unknown }).ability as Ability) &&
        list((b as { spells?: unknown }).spells, 40) &&
        (b as { spells: unknown[] }).spells.every((x) => text(x, 48)),
    );
  return ok ? (s as unknown as Sheet) : null;
}

/** A decoded code checked field by field, or null. */
export function asHeroCode(value: unknown): HeroCode | null {
  const c = value as Partial<HeroCode> | null;
  if (!c || typeof c !== 'object' || c.v !== 1) return null;
  const b = c.book;
  const h = c.hero;
  if (!b || !h || typeof b !== 'object' || typeof h !== 'object') return null;
  const ok =
    typeof b.id === 'string' &&
    ID.test(b.id) &&
    text(b.title, 200) &&
    typeof b.accent === 'string' &&
    COLOUR.test(b.accent) &&
    text(b.lettering, 32) &&
    [undefined, true].includes((b as { noDeathSaves?: unknown }).noDeathSaves as undefined) &&
    typeof h.key === 'string' &&
    ID.test(h.key) &&
    text(h.name, 120) &&
    text(h.description, 4000) &&
    list(h.weapons, 12) &&
    h.weapons.every((w) => text(w, 48)) &&
    list(h.spells, 40) &&
    h.spells.every((s) => text(s, 48)) &&
    list(h.items, 30) &&
    (h.items as unknown[]).every((i) => {
      const item = i as { name?: unknown; description?: unknown } | null;
      return (
        typeof item === 'object' &&
        item !== null &&
        text(item.name, 120) &&
        text(item.description, 1000)
      );
    }) &&
    asSheet(h.sheet) !== null;
  return ok ? (c as HeroCode) : null;
}

export function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(code: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9_-]{1,8000}$/.test(code)) throw new HeroCodeError('Код героя повреждён.');
  const binary = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

/**
 * The code's JSON: the browser's own stream where it has one for raw DEFLATE, the page's decoder
 * where it has not (Safari before 16.4, Chromium before 103 — offline Stage 1620).
 */
async function inflated(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  let unpack: DecompressionStream;
  try {
    unpack = new DecompressionStream('deflate-raw');
  } catch {
    return new TextDecoder().decode(inflateRaw(bytes, 256_000));
  }
  return new Response(new Blob([bytes]).stream().pipeThrough(unpack)).text();
}

/** Reads a hero's code on the phone. */
export async function decodeHeroCode(code: string): Promise<HeroCode> {
  let parsed: unknown;
  try {
    const json = await inflated(fromBase64Url(code));
    if (json.length > 64_000) throw new HeroCodeError('Код героя слишком длинный.');
    parsed = JSON.parse(json);
  } catch (error) {
    if (error instanceof HeroCodeError) throw error;
    throw new HeroCodeError('Код героя не читается.');
  }
  const checked = asHeroCode(parsed);
  if (!checked) throw new HeroCodeError('Код героя не от этого приложения.');
  return checked;
}

/**
 * The card's book and hero from a code: the phone's own copy of the book when it has one (its
 * portrait, painted dice and skill icons), otherwise the code's words alone.
 */
export function heroFromCode(
  code: HeroCode,
  book: Campaign | null,
): { campaign: Campaign; hero: Hero } {
  const known = book?.heroes.find((h) => h.key === code.hero.key);
  const hero: Hero = {
    key: code.hero.key,
    name: code.hero.name,
    description: code.hero.description,
    sheet: code.hero.sheet,
    img: known?.img ?? null,
    mini: known?.mini ?? null,
    weapons: code.hero.weapons.map(
      (id) => known?.weapons.find((w) => w.id === id) ?? { id, art: null },
    ),
    spells: code.hero.spells.map(
      (id) => known?.spells.find((s) => s.id === id) ?? { id, art: null },
    ),
    items: code.hero.items.map(
      (item, index) =>
        known?.items.find((i) => i.name === item.name) ?? {
          key: `item-${String(index)}`,
          name: item.name,
          description: item.description,
          img: null,
        },
    ),
  };
  const campaign: Campaign =
    book ??
    ({
      id: code.book.id,
      title: code.book.title,
      accent: code.book.accent,
      lettering: code.book.lettering,
      ...(code.book.noDeathSaves ? { noDeathSaves: true } : {}),
      brief: {},
      world: {},
      materials: {},
      ui: {},
      cover: null,
      worldMap: null,
      places: {},
      people: [],
      heroes: [hero],
      items: {},
      encounters: [],
      chapters: [],
      clues: [],
      handouts: [],
    } satisfies Campaign);
  return { campaign, hero };
}
