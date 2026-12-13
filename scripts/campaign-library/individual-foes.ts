import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type { LibraryPicture, LibraryVariant } from './catalog.ts';

type Binding = {
  role: string;
  ordinal: number;
  encounter?: string;
  sheet?: string;
  cell?: number;
  subjects: LibraryPicture['subjects'];
  reuse?: { portrait: string; figure: string };
  file?: string;
  sha256?: string;
  originalSha256?: string;
  generated?: string;
  prompt?: string;
  references?: string[];
};

const repository = new URL('../../', import.meta.url);

async function images(
  root: URL,
  row: Binding,
  originals: ReadonlyMap<string, LibraryPicture>,
): Promise<readonly [LibraryPicture, LibraryPicture]> {
  if (row.reuse) {
    const portrait = originals.get(row.reuse.portrait);
    const figure = originals.get(row.reuse.figure);
    if (!portrait || !figure || portrait.variant !== 'reference' || figure.purpose !== 'figure')
      throw new Error('Missing original pair for ' + row.role);
    return [portrait, figure];
  }
  if (
    !row.file ||
    !/^[a-z0-9-]+\.webp$/.test(row.file) ||
    !row.originalSha256 ||
    !row.generated ||
    !row.prompt
  )
    throw new Error('Incomplete image record for ' + row.role);
  const path = new URL('assets/encounter-art/' + row.file, root);
  const bytes = await readFile(path);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  if (sha256 !== row.sha256) throw new Error('Modified encounter art ' + path.href);
  const portrait: LibraryPicture = {
    source: path.href.slice(repository.href.length),
    bytes,
    file: row.file,
    sha256,
    originalSha256: row.originalSha256,
    generated: row.generated,
    prompt: row.prompt,
    references: row.references ?? [],
    variant: 'reference',
    label: null,
    purpose: 'image',
    derivedFrom: null,
    subjects: row.subjects,
  };
  // A single painted cutout serves both sizes. The two records have separate
  // subject grants and the board's record always refers to its own portrait.
  return [portrait, { ...portrait, purpose: 'figure', label: 'figure', variant: 'derived' }];
}

/** Party size can move a different person into the same encounter slot. Match
 * the edition and entity key first, then check the role and position in line.
 * A reused NPC image never adds a second subject to that NPC's disclosure. */
export async function individualFoes(
  root: URL,
  variants: readonly LibraryVariant[],
  originals: readonly LibraryPicture[],
): Promise<LibraryPicture[]> {
  const manifest = new URL('assets/encounter-art/manifest.json', root);
  const { actors, sheets } = JSON.parse(await readFile(manifest, 'utf8')) as {
    actors: Binding[];
    sheets: Record<string, Pick<Binding, 'originalSha256' | 'prompt' | 'generated' | 'references'>>;
  };
  const source = new Map(originals.map((p) => [p.file, p]));
  const byEdition = new Map<string, Set<string>>();
  type Slot = { role: string; ordinal: number; encounter: string };
  const expected = new Map<string, Map<string, Slot>>();
  for (const { id, content } of variants) {
    const names = new Map(content.entities.map((e) => [e.key, e.name]));
    const keys = new Map<string, Slot>();
    for (const fight of content.encounters) {
      const counts = new Map<string, number>();
      for (const actor of fight.combatants) {
        if (actor.side !== 'hostile') continue;
        const role = names.get(actor.entity)?.replace(/ +[0-9]+$/u, '');
        if (!role) throw new Error('Missing opponent ' + actor.entity);
        const ordinal = (counts.get(role) ?? 0) + 1;
        counts.set(role, ordinal);
        keys.set(actor.entity, { role, ordinal, encounter: fight.key });
      }
    }
    expected.set(id, keys);
    byEdition.set(id, new Set(keys.keys()));
  }
  const retained = originals.flatMap((p) => {
    const subjects = Object.fromEntries(
      Object.entries(p.subjects).map(([id, keys]) => [
        id,
        keys.filter((key) => !byEdition.get(id)?.has(key)),
      ]),
    );
    return Object.values(subjects).some((keys) => keys.length) ? [{ ...p, subjects }] : [];
  });
  const faces = new Set<string>();
  const pieces = new Set<string>();
  const additions: LibraryPicture[] = [];
  for (const [index, actor] of actors.entries()) {
    let used = false;
    for (const [id, keys] of Object.entries(actor.subjects)) {
      const pending = expected.get(id);
      if (!pending) throw new Error('Unknown party edition ' + id);
      for (const key of keys) {
        const target = pending.get(key);
        if (
          target?.role !== actor.role ||
          target.ordinal !== actor.ordinal ||
          (actor.encounter && target.encounter !== actor.encounter)
        )
          throw new Error([manifest.href, id, key, actor.role, actor.ordinal].join(' '));
        pending.delete(key);
        used = true;
      }
    }
    if (!used) throw new Error('Unbound individual ' + actor.role);
    const sheet = actor.sheet && sheets[actor.sheet];
    if (actor.sheet && !sheet) throw new Error('Missing sheet ' + actor.sheet);
    const row = sheet
      ? {
          ...actor,
          ...sheet,
          prompt:
            'Sheet ' + String(actor.sheet) + ', cell ' + String(actor.cell) + '. ' + actor.role,
        }
      : actor;
    const [portrait, figure] = await images(root, row, source);
    if (faces.has(portrait.sha256) || pieces.has(figure.sha256))
      throw new Error('Repeated opponent art for ' + actor.role);
    faces.add(portrait.sha256);
    pieces.add(figure.sha256);
    const stem = 'encounter-actor-' + String(index + 1);
    const file = stem + '.webp';
    additions.push(
      { ...portrait, subjects: actor.subjects, file },
      { ...figure, subjects: actor.subjects, file: stem + '--figure.webp', derivedFrom: file },
    );
  }
  for (const [id, missing] of expected)
    if (missing.size) throw new Error([manifest.href, id, ...missing.keys()].join(' '));
  return [...retained, ...additions];
}
