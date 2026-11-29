import type {
  CampaignBook,
  CampaignEntity,
  CampaignPackage,
  CharacterSheet,
  StatBlock,
} from '@ltw/contracts';

/**
 * One library campaign and party size as the exports read it (docs/adr/0076-campaign-export.md):
 * the DM's book, the package and the library's pictures for that party size, gathered into the
 * people, places, encounters and maps every format writes in its own way.
 */
export const EXPORT_FORMATS = ['foundry', 'markdown', 'maps'] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export interface ExportPicture {
  /** The library's file name, unique in the campaign (`rukhmir.webp`, `white-scree--map.webp`). */
  readonly file: string;
  readonly purpose: 'image' | 'figure' | 'battle-map';
  /** The package keys it shows in this party size. */
  readonly subjects: readonly string[];
  /** WebP. */
  readonly bytes: Uint8Array;
  readonly width: number;
  readonly height: number;
  /** A battle map as PNG, for the Universal VTT files. */
  readonly png?: Uint8Array;
}

export interface ExportSource {
  readonly campaign: {
    readonly id: string;
    readonly title: string;
    readonly genre: string;
    readonly audience: string;
    readonly pitch: string;
    readonly tone: string;
    readonly duration: string;
  };
  readonly variant: { readonly id: string; readonly players: number; readonly label: string };
  readonly pkg: CampaignPackage;
  readonly book: CampaignBook | null;
  readonly pictures: readonly ExportPicture[];
}

export type BookPerson = CampaignBook['people'][number];

export interface ExportPerson {
  readonly key: string;
  readonly name: string;
  readonly kind: 'character' | 'npc';
  readonly description: string;
  readonly book?: BookPerson;
  readonly statBlock?: StatBlock;
  readonly sheet?: CharacterSheet;
  readonly image?: ExportPicture;
  readonly figure?: ExportPicture;
}

/** Creatures of one stat block and one name: one actor, several tokens. */
export interface CreatureGroup {
  readonly key: string;
  readonly name: string;
  readonly members: readonly string[];
  readonly description: string;
  readonly statBlock?: StatBlock;
  readonly image?: ExportPicture;
  readonly figure?: ExportPicture;
}

export interface ExportPlace {
  readonly key: string;
  readonly name: string;
  readonly description: string;
  readonly image?: ExportPicture;
  readonly battleMap?: ExportPicture;
  /** Where it lies on the world map, 0–1 across and down. */
  readonly pin?: { readonly x: number; readonly y: number };
}

export interface ExportItem {
  readonly key: string;
  readonly name: string;
  readonly description: string;
  readonly holder?: string;
  readonly quantity: number;
  readonly image?: ExportPicture;
}

export type ExportEncounter = CampaignPackage['encounters'][number] & {
  readonly map?: ExportPicture;
};

export interface ExportContent {
  readonly source: ExportSource;
  readonly heroes: readonly ExportPerson[];
  readonly people: readonly ExportPerson[];
  readonly groups: readonly CreatureGroup[];
  /** A creature's key → its group's key. */
  readonly groupOf: ReadonlyMap<string, string>;
  readonly places: readonly ExportPlace[];
  readonly items: readonly ExportItem[];
  readonly encounters: readonly ExportEncounter[];
  readonly worldMap?: ExportPicture;
  readonly cover?: ExportPicture;
  /** A key's name: an entity's, a book person's, else the key. */
  readonly nameOf: (key: string) => string;
}

const baseName = (name: string) => name.replace(/\s+\d+$/u, '');
const baseKey = (key: string) => key.replace(/-\d+$/u, '');

export function exportContent(source: ExportSource): ExportContent {
  const { pkg, book } = source;
  const entities = new Map(pkg.entities.map((entity) => [entity.key, entity]));
  const pictureOf = (purpose: ExportPicture['purpose'], key: string) =>
    source.pictures.find((p) => p.purpose === purpose && p.subjects.includes(key));
  const bookPeople = new Map((book?.people ?? []).map((person) => [person.key, person]));

  const person = (entity: CampaignEntity, kind: 'character' | 'npc'): ExportPerson => {
    const found = bookPeople.get(entity.key);
    const image = pictureOf('image', entity.key);
    const figure = pictureOf('figure', entity.key);
    return {
      key: entity.key,
      name: entity.name,
      kind,
      description: entity.description,
      ...(found ? { book: found } : {}),
      ...(entity.statBlock ? { statBlock: entity.statBlock } : {}),
      ...(entity.sheet ? { sheet: entity.sheet } : {}),
      ...(image ? { image } : {}),
      ...(figure ? { figure } : {}),
    };
  };

  const heroes = pkg.party
    .map((key) => entities.get(key))
    .filter((entity): entity is CampaignEntity => entity !== undefined)
    .map((entity) => person(entity, 'character'));
  const people = pkg.entities
    .filter((entity) => entity.kind === 'npc')
    .map((entity) => person(entity, 'npc'));

  const groups: (CreatureGroup & { members: string[] })[] = [];
  const groupOf = new Map<string, string>();
  for (const entity of pkg.entities.filter((e) => e.kind === 'creature')) {
    const same = groups.find(
      (group) =>
        group.name === baseName(entity.name) &&
        JSON.stringify(group.statBlock ?? null) === JSON.stringify(entity.statBlock ?? null),
    );
    if (same) {
      same.members.push(entity.key);
      groupOf.set(entity.key, same.key);
      continue;
    }
    let key = baseKey(entity.key);
    while (groups.some((group) => group.key === key)) key = `${key}-x`;
    const image = pictureOf('image', entity.key);
    const figure = pictureOf('figure', entity.key);
    groups.push({
      key,
      name: baseName(entity.name),
      members: [entity.key],
      description: entity.description,
      ...(entity.statBlock ? { statBlock: entity.statBlock } : {}),
      ...(image ? { image } : {}),
      ...(figure ? { figure } : {}),
    });
    groupOf.set(entity.key, key);
  }

  const world = (pkg.maps ?? [])[0];
  const pins = new Map((world?.pins ?? []).map((pin) => [pin.place, pin]));
  const places = pkg.entities
    .filter((entity) => entity.kind === 'location' && entity.key !== world?.region)
    .map((entity): ExportPlace => {
      const image = pictureOf('image', entity.key);
      const battleMap = pictureOf('battle-map', entity.key);
      const pin = pins.get(entity.key);
      return {
        key: entity.key,
        name: entity.name,
        description: entity.description,
        ...(image ? { image } : {}),
        ...(battleMap ? { battleMap } : {}),
        ...(pin ? { pin: { x: pin.x, y: pin.y } } : {}),
      };
    });

  const holders = new Map((pkg.possessions ?? []).map((p) => [p.item, p]));
  const items = pkg.entities
    .filter((entity) => entity.kind === 'item')
    .map((entity): ExportItem => {
      const held = holders.get(entity.key);
      const image = pictureOf('image', entity.key);
      return {
        key: entity.key,
        name: entity.name,
        description: entity.description,
        ...(held ? { holder: held.holder } : {}),
        quantity: held?.quantity ?? 1,
        ...(image ? { image } : {}),
      };
    });

  const encounters = pkg.encounters.map((encounter): ExportEncounter => {
    const map = pictureOf('battle-map', encounter.location);
    return { ...encounter, ...(map ? { map } : {}) };
  });

  const worldMap = world ? pictureOf('image', world.region) : undefined;
  const cover = source.pictures.find((p) => p.file === 'cover.webp');
  const names = new Map<string, string>([
    ...pkg.encounters.map((e): [string, string] => [e.key, e.title]),
    ...(book?.handouts ?? []).map((h): [string, string] => [h.key, h.title]),
    ...(book?.clues ?? []).map((c): [string, string] => [c.key, c.name]),
  ]);
  const nameOf = (key: string) =>
    entities.get(key)?.name ?? bookPeople.get(key)?.name ?? names.get(key) ?? key;
  return {
    source,
    heroes,
    people,
    groups,
    groupOf,
    places,
    items,
    encounters,
    ...(worldMap ? { worldMap } : {}),
    ...(cover ? { cover } : {}),
    nameOf,
  };
}

/** A file name the platforms all accept, from any title: letters and digits, dashes between. */
export function slugFile(text: string, fallback: string): string {
  const slug = text
    .normalize('NFC')
    .replace(/[«»"'“”„`]/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .slice(0, 80)
    .replace(/-+$/u, '');
  return slug === '' ? fallback : slug;
}
