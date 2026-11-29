import { createHash } from 'node:crypto';

import type { ExportContent, ExportPicture } from './content.ts';

/**
 * The shapes a Foundry VTT module's documents take in the export (docs/adr/0076-campaign-export.md
 * §3), and the ids they carry: derived from the module and a key, sixteen letters and digits, so
 * the importer can create them with `keepId` and every link between them holds.
 */
export interface FoundryFolder {
  readonly _id: string;
  readonly name: string;
  readonly type: 'JournalEntry' | 'Actor' | 'Item' | 'Scene';
  readonly folder: string | null;
  readonly sorting: 'm';
  readonly sort: number;
}

export interface FoundryPage {
  readonly _id: string;
  readonly name: string;
  readonly type: 'text';
  readonly title: { readonly show: boolean; readonly level: number };
  readonly text: { readonly content: string; readonly format: 1 };
  readonly sort: number;
}

export interface FoundryJournal {
  readonly _id: string;
  readonly name: string;
  readonly folder: string | null;
  readonly sort: number;
  readonly ownership: { readonly default: 0 };
  readonly pages: readonly FoundryPage[];
}

export type FoundryDocument = Readonly<Record<string, unknown>> & {
  readonly _id: string;
  readonly name: string;
};

export interface FoundryData {
  readonly module: string;
  readonly title: string;
  /** The journal opened after the import. */
  readonly welcome: string;
  readonly folders: readonly FoundryFolder[];
  readonly journal: readonly FoundryJournal[];
  readonly items: readonly FoundryDocument[];
  readonly actors: readonly FoundryDocument[];
  readonly scenes: readonly FoundryDocument[];
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

/** A Foundry id: sixteen letters and digits, the same for the same module and key. */
export function foundryId(module: string, key: string): string {
  const digest = createHash('sha256').update(`${module}\u0000${key}`).digest();
  let id = '';
  for (let i = 0; i < 16; i += 1) id += ALPHABET.charAt((digest[i] ?? 0) % ALPHABET.length);
  return id;
}

/** What every part of the Foundry export shares: the module, its ids, its pictures' paths. */
export interface FoundryContext {
  readonly content: ExportContent;
  readonly module: string;
  readonly id: (key: string) => string;
  /** The path a picture has in the module, as Foundry serves it. */
  readonly asset: (picture: ExportPicture) => string;
  /** Pictures the module carries, by file name. */
  readonly used: Map<string, ExportPicture>;
  /** Journal page uuids by a person's, place's, clue's, encounter's or handout's key. */
  readonly pageUuid: (kind: string, key: string) => string | undefined;
  /** Actor uuids by a hero's, person's or creature's key. */
  readonly actorUuid: (key: string) => string | undefined;
}

export function foundryContext(content: ExportContent): FoundryContext {
  const module = `ltw-${content.source.campaign.id}-${content.source.variant.id}`.slice(0, 64);
  const id = (key: string) => foundryId(module, key);
  const used = new Map<string, ExportPicture>();
  const asset = (picture: ExportPicture) => {
    used.set(picture.file, picture);
    return `modules/${module}/assets/${picture.file}`;
  };
  const journals: Record<string, string> = {
    person: 'journal:people',
    place: 'journal:places',
    clue: 'journal:clues',
    encounter: 'journal:encounters',
  };
  const book = content.source.book;
  const pages: Record<string, ReadonlySet<string>> = {
    person: new Set([
      ...content.people.map((p) => p.key),
      ...(book?.people ?? []).map((p) => p.key),
    ]),
    place: new Set(content.places.map((p) => p.key)),
    clue: new Set((book?.clues ?? []).map((c) => c.key)),
    encounter: new Set(content.encounters.map((e) => e.key)),
    handout: new Set((book?.handouts ?? []).map((h) => h.key)),
  };
  const pageUuid = (kind: string, key: string) => {
    if (!pages[kind]?.has(key)) return undefined;
    if (kind === 'handout') return `JournalEntry.${id(`journal:handout:${key}`)}`;
    const journal = journals[kind];
    if (journal === undefined) return undefined;
    return `JournalEntry.${id(journal)}.JournalEntryPage.${id(`page:${kind}:${key}`)}`;
  };
  const heroes = new Set(content.heroes.map((hero) => hero.key));
  const people = new Set(content.people.map((person) => person.key));
  const actorUuid = (key: string) => {
    if (heroes.has(key)) return `Actor.${id(`actor:hero:${key}`)}`;
    if (people.has(key)) return `Actor.${id(`actor:npc:${key}`)}`;
    const group =
      content.groupOf.get(key) ?? (content.groups.some((g) => g.key === key) ? key : undefined);
    return group === undefined ? undefined : `Actor.${id(`actor:creature:${group}`)}`;
  };
  return { content, module, id, asset, used, pageUuid, actorUuid };
}

export const page = (
  context: FoundryContext,
  key: string,
  name: string,
  content: string,
  sort: number,
): FoundryPage => ({
  _id: context.id(key),
  name,
  type: 'text',
  title: { show: true, level: 1 },
  text: { content, format: 1 },
  sort,
});
