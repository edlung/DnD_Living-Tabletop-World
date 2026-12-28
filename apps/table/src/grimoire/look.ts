import type { Campaign, Hero, Person } from '../data.ts';
import { bookOf } from '../groups.ts';
import { wornBy } from '../story/worn.ts';
import { dressOf } from './dress.ts';
import type { DressData } from './looks/types.ts';
import HOLES from './looks/holes.json' with { type: 'json' };
import { THORN_ABBEY } from './looks/thorn-abbey.ts';

/**
 * What a book's grimoire, altarpiece and table are made of, and the pictures drawn for it in that
 * dress. The construction is one for every book; the material is each book's own (the owner,
 * 2026-12-23). Until step 7 of `docs/GRIMOIRE_PLAN.md` only the gothic dress exists, and a book
 * without pictures of its own stands on it with the pictures of its pack.
 */
export interface LookData {
  /** The folder of the book's own pictures under `grimoire/books/`. */
  readonly book: string;
  readonly cover?: string;
  /** The table at rest. */
  readonly camp?: string;
  /** Pictures of places, and the place of a scene whose words name another one first. */
  readonly places?: Readonly<Record<string, string>>;
  readonly pagePlaces?: Readonly<Record<string, string>>;
  /** Portrait `p-`, figure `m-` and round face `f-` of a person or a hero, by their short name. */
  readonly faces?: Readonly<Record<string, string>>;
  /** Figures of a fight's foes, by the fight. */
  readonly foes?: Readonly<Record<string, readonly string[]>>;
  /** The figure's height on the table; 2.4 when it is not said. */
  readonly tall?: Readonly<Record<string, number>>;
  /** A painting for one step of a scene: `<page>#<step>`, `#read` for the opening words. */
  readonly plates?: Readonly<Record<string, string>>;
  /** A small ink drawing beside a step, by the same names. */
  readonly inks?: Readonly<Record<string, string>>;
}

const LOOKS: Readonly<Record<string, LookData>> = { 'thorn-abbey': THORN_ABBEY };
const root = new URL('./grimoire/', document.baseURI);

/** A picture of the dress itself: leather, seals, the altarpiece. */
export const art = (name: string): string => new URL(`art/${name}.webp`, root).href;

export type Hole = readonly [number, number, number, number];
type Holes = readonly [Hole, Hole, Hole];
const MEASURED = HOLES as unknown as Readonly<
  Record<
    string,
    {
      readonly trip?: Holes;
      readonly arch?: Hole;
      readonly camp?: true;
      readonly pale?: true;
      readonly ribbon?: number;
      readonly band?: true;
    }
  >
>;
/** The closed grimoire of a book, or null while it has no cover of its own. */
export function coverOf(id: string): string | null {
  const book = wornBy(id);
  if (!dressOf({ id: book })) return LOOKS[book] ? art('cv-thorn') : null;
  return MEASURED[book]?.trip ? new URL(`books/${book}/cover.webp`, root).href : null;
}

/** Whether the cover's panel is of pale cloth, where gold would not be read. */
export const paleCover = (id: string): boolean => MEASURED[wornBy(id)]?.pale === true;

/** The openings of the altarpiece as shares of its picture: left, top, right, bottom. */
export const TRIPTYCH: { readonly shape: number; readonly holes: Holes } = {
  shape: 1.5,
  holes: [
    [0.055, 0.252, 0.1832, 0.8031],
    [0.2618, 0.2717, 0.7382, 0.7992],
    [0.8194, 0.248, 0.945, 0.8031],
  ],
};

/** What stands on the gothic table where another book has six things of its own (`t-0`…`t-5`). */
const GOTHIC = ['l-tree', 'l-three', 'l-ruin', 'l-gargoyle', 'l-skull', 'l-goblet'] as const;
/** The monks' jokes in the margins; a book that is not gothic shows its own painted things. */
const MARGINS: Readonly<Record<string, string>> = {
  'g-reader': 'part-story',
  'g-monk': 'part-journal',
  'g-demon': 'part-table',
  'g-hare': 'part-scene',
  'g-raven': 'part-world',
  'g-hand': 'part-rules',
  'g-scribe': 'part-journal',
};

export class Look {
  readonly #campaign: Campaign;
  readonly #data: LookData;
  /** The campaign's own dress, or null for the gothic one. */
  readonly dress: DressData | null;

  constructor(campaign: Campaign) {
    this.#campaign = campaign;
    this.#data = LOOKS[bookOf(campaign.id)] ?? { book: '' };
    this.dress = dressOf(campaign);
  }

  #dressed(name: string): string | null {
    const id = wornBy(this.#campaign.id);
    return this.dress && MEASURED[id]?.trip ? new URL(`books/${id}/${name}.webp`, root).href : null;
  }

  /** A part of the construction in the campaign's own material. */
  piece(name: 'trip' | 'arch' | 'table' | 'corner' | 'cover'): string {
    const own = this.#dressed(name);
    if (name === 'trip' && !this.#holes('trip')) return art('trip');
    if (name === 'arch' && !this.#holes('arch')) return art('arch');
    return own ?? art(name === 'cover' ? 'cv-thorn' : name);
  }

  #measured() {
    return this.dress ? MEASURED[wornBy(this.#campaign.id)] : undefined;
  }

  #holes(name: 'trip' | 'arch'): Holes | Hole | undefined {
    return this.#measured()?.[name];
  }

  /** The leaf of the chronicle an evening is told on, bordered with the things of its own world. */
  folio(): string {
    return this.#dressed('folio') ?? art('folio');
  }

  /** Where the paintings stand in the altarpiece. */
  openings(): Holes {
    return (this.#holes('trip') as Holes | undefined) ?? TRIPTYCH.holes;
  }

  /** Where the portrait stands in its frame. */
  arch(): Hole {
    return (this.#holes('arch') as Hole | undefined) ?? [0.11, 0.14, 0.89, 0.95];
  }

  /** A thing on the table: 0 a tall lamp, 1 a small one, 2 and 3 what stands far, 4 and 5 small. */
  thing(i: 0 | 1 | 2 | 3 | 4 | 5): string {
    return this.#dressed(`t-${String(i)}`) ?? art(GOTHIC[i]);
  }

  /** The closed wings of the altarpiece: two places of the campaign that are not in the middle. */
  wings(middle: string | null): readonly [string, string] {
    if (!this.dress) return [art('wing-l'), art('wing-r')];
    const { mine, places, materials } = this.#campaign;
    // The other places of a master's own story are still a secret: its wings are lined with the endpaper.
    const lining = mine ? materials['ornament'] : undefined;
    if (lining) {
      const cloth = new URL(lining, document.baseURI).href;
      return [cloth, cloth];
    }
    const others = Object.values(places)
      .map((place) => place.img?.src)
      .filter((src): src is string => Boolean(src) && src !== middle);
    return [others[0] ?? art('wing-l'), others[1] ?? others[0] ?? art('wing-r')];
  }

  /** A small drawing for an empty corner of a page. */
  margin(name: string): string {
    const own = this.dress ? this.#campaign.materials[MARGINS[name] ?? ''] : undefined;
    return own ? new URL(own, document.baseURI).href : art(name);
  }

  /** A die in the player's hand: the book's own set, or the gothic glass. */
  die(sides: number, own: Readonly<Record<string, string>>): string {
    const mine = this.dress ? own[`dice-d${String(sides)}`] : undefined;
    return mine ? new URL(mine, document.baseURI).href : art(`die-${String(sides)}`);
  }

  ribbon(): string {
    const own = this.dress ? this.#campaign.materials['ribbon'] : undefined;
    if (own) return new URL(own, document.baseURI).href;
    return (this.#measured()?.band && this.#dressed('ribbon')) || art('ribbon');
  }

  /** How wide its picture is laid, so that the painted band itself is as wide in every book. */
  ribbonWidth(): number {
    return Math.round(26 / (this.#measured()?.ribbon ?? 0.17));
  }

  #own(name: string | undefined): string | null {
    return name ? new URL(`books/${this.#data.book}/${name}.webp`, root).href : null;
  }

  /** The book's own painting by its name, when the book has it (a name can come over the relay). */
  plate(name: string | undefined): string | null {
    if (name === 'camp' && this.camp() === 'camp')
      return this.#dressed('camp') ?? this.#own('camp');
    const known = [...Object.values(this.#data.plates ?? {}), this.#data.camp];
    return name && known.includes(name) ? this.#own(name) : null;
  }

  /** What lies under an evening's name: the painting of its first words, or its place. */
  opening(chapter: { readonly key: string; readonly place: string } | undefined): string | null {
    if (!chapter) return this.cover();
    const painted = this.plateOf(`${chapter.key}:opening`, 'read');
    return this.plate(painted ?? undefined) ?? this.place(chapter.place);
  }

  /** The painting's name for a step, or null. */
  plateOf(page: string, step: number | 'read'): string | null {
    return this.#data.plates?.[`${page}#${String(step)}`] ?? null;
  }

  /** The name of the painting of a night's rest, when the book has one. */
  camp(): string | null {
    if (this.#data.camp) return this.#data.camp;
    return this.dress && this.#measured()?.camp ? 'camp' : null;
  }

  ink(page: string, step: number | 'read'): string | null {
    const name = this.#data.inks?.[`${page}#${String(step)}`];
    return this.#own(name ? `i-${name}` : undefined);
  }

  cover(): string | null {
    return this.#own(this.#data.cover) ?? this.#campaign.cover?.src ?? null;
  }

  place(key: string): string | null {
    return (
      this.#own(this.#data.places?.[key]) ?? this.#campaign.places[key]?.img?.src ?? this.cover()
    );
  }

  /** Where a scene is played. */
  placeOfPage(page: { readonly key: string; readonly place: string }): string {
    return this.#data.pagePlaces?.[page.key] ?? page.place;
  }

  #someone(key: string): Person | Hero | undefined {
    const c = this.#campaign;
    return c.people.find((x) => x.key === key) ?? (c.roster ?? c.heroes).find((x) => x.key === key);
  }

  /**
   * A face drawn for the dress of a book: this one's, or the book a hero of the table's own has the
   * face from (ADR 0122).
   */
  #painted(key: string, kind: 'p' | 'm' | 'f'): string | null {
    const who = this.#someone(key);
    const from = who && 'own' in who ? who.own.face : undefined;
    const data = from ? LOOKS[from.book] : this.#data;
    const name = data?.faces?.[from ? from.hero : key];
    return data && name ? new URL(`books/${data.book}/${kind}-${name}.webp`, root).href : null;
  }

  portrait(key: string): string | null {
    const who = this.#someone(key);
    return this.#painted(key, 'p') ?? who?.img?.src ?? who?.mini?.src ?? null;
  }

  /** The painted figure on its base. */
  figure(key: string): string | null {
    return this.#painted(key, 'm') ?? this.#someone(key)?.mini?.src ?? null;
  }

  face(key: string): string | null {
    const who = this.#someone(key);
    return this.#painted(key, 'f') ?? who?.img?.thumb ?? who?.img?.src ?? who?.mini?.src ?? null;
  }

  tall(key: string): number {
    return this.#data.tall?.[key] ?? 2.4;
  }

  /** The figure of a fighter who is neither a hero nor a person of the book. */
  foe(key: string): string | null {
    const found = /^(.*)-foe-(\d+)(?:#\d+)?$/.exec(key);
    const set = found ? this.#data.foes?.[found[1] ?? ''] : undefined;
    return this.#own(set?.[(Number(found?.[2] ?? 1) - 1) % set.length]);
  }
}

const looks = new WeakMap<Campaign, Look>();
export function lookOf(campaign: Campaign): Look {
  const had = looks.get(campaign);
  if (had) return had;
  const made = new Look(campaign);
  looks.set(campaign, made);
  return made;
}
