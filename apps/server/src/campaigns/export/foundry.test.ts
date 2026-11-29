import { describe, expect, it } from 'vitest';

import { exportContent } from './content.ts';
import { fixtureSource } from '../../testing/export-fixture.ts';
import { foundryFiles } from './foundry.ts';
import type { FoundryData } from './foundry-model.ts';

const ID = /^[A-Za-z0-9]{16}$/u;

function build(campaign: string, variant?: string) {
  const files = foundryFiles(exportContent(fixtureSource(campaign, variant)));
  const byPath = new Map(files.map((f) => [f.path, f.data]));
  const module = files[0]?.path.split('/')[0] ?? '';
  const data = JSON.parse(String(byPath.get(`${module}/data/campaign.json`))) as FoundryData;
  return { files, byPath, module, data };
}

describe('a library campaign as a Foundry VTT module', () => {
  const { byPath, module, data } = build('dragon-retirement', '4-players');

  it('is a module of the dnd5e system that runs its import script', () => {
    expect(module).toBe('ltw-dragon-retirement-4-players');
    const manifest = JSON.parse(String(byPath.get(`${module}/module.json`))) as Record<
      string,
      unknown
    >;
    expect(manifest).toMatchObject({
      id: module,
      version: '1.0.0',
      compatibility: { minimum: '11', verified: '13' },
      esmodules: ['scripts/import.mjs'],
      relationships: { systems: [{ id: 'dnd5e', type: 'system' }] },
    });
    expect(String(byPath.get(`${module}/scripts/import.mjs`))).toContain(
      `const MODULE_ID = "${module}";`,
    );
    expect(String(byPath.get(`${module}/README.md`))).toContain(`Data/modules/`);
  });

  it('carries the book: an evening a journal, a scene a page with its choices and forks', () => {
    const evenings = data.journal.filter((j) => j.name.startsWith('Вечер '));
    expect(evenings).toHaveLength(8);
    const first = evenings[0];
    expect(first?.pages.length).toBeGreaterThan(3);
    const scene = first?.pages[1]?.text.content ?? '';
    expect(scene).toContain('Выборы — и что будет дальше');
    expect(scene).toContain('ltw-read-aloud');
    expect(data.journal.map((j) => j.name)).toEqual(
      expect.arrayContaining(['Персонажи', 'Места', 'Улики', 'Встречи']),
    );
    expect(data.journal.map((j) => j.ownership)).toEqual(data.journal.map(() => ({ default: 0 })));
  });

  it('makes heroes, people and creatures actors, one actor for creatures of one stat block', () => {
    const types = data.actors.map((a) => a['type']);
    expect(types.filter((t) => t === 'character')).toHaveLength(4);
    expect(types.filter((t) => t === 'npc').length).toBeGreaterThan(5);
    const grabbers = data.actors.find((a) => a.name === 'Репейный воришка') as
      | {
          system: { attributes: { ac: { flat: number }; hp: { max: number } } };
          items: { type: string }[];
        }
      | undefined;
    expect(grabbers?.system.attributes.ac.flat).toBe(12);
    expect(grabbers?.system.attributes.hp.max).toBe(14);
    expect(grabbers?.items[0]?.type).toBe('feat');
    expect(data.actors.filter((a) => a.name.startsWith('Репейный воришка'))).toHaveLength(1);
  });

  it('holds together: every id unique and well formed, every link to a document that exists', () => {
    const ids = [
      ...data.folders.map((f) => f._id),
      ...data.journal.map((j) => j._id),
      ...data.items.map((i) => i._id),
      ...data.actors.map((a) => a._id),
      ...data.scenes.map((s) => s._id),
    ];
    expect(ids.every((id) => ID.test(id))).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
    const actors = new Set(data.actors.map((a) => a._id));
    const tokens = data.scenes.flatMap(
      (s) => (s['tokens'] as { actorId: string }[] | undefined) ?? [],
    );
    expect(tokens.length).toBeGreaterThan(0);
    expect(tokens.every((t) => actors.has(t.actorId))).toBe(true);
    const pages = new Map(data.journal.map((j) => [j._id, new Set(j.pages.map((p) => p._id))]));
    const notes = data.scenes.flatMap(
      (s) => (s['notes'] as { entryId: string; pageId: string }[] | undefined) ?? [],
    );
    expect(notes.length).toBeGreaterThan(0);
    expect(notes.every((n) => pages.get(n.entryId)?.has(n.pageId))).toBe(true);
    const folders = new Set(data.folders.map((f) => f._id));
    expect(data.folders.every((f) => f.folder === null || folders.has(f.folder))).toBe(true);
    const text = JSON.stringify(data);
    for (const [, uuid] of text.matchAll(/@UUID\[([^\]]+)\]/gu)) {
      const [kind, id, , page] = (uuid ?? '').split('.');
      if (kind === 'Actor') expect(actors.has(id ?? '')).toBe(true);
      else if (page) expect(pages.get(id ?? '')?.has(page)).toBe(true);
      else expect(pages.has(id ?? '')).toBe(true);
    }
  });

  it('ships every picture its documents show, and only those', () => {
    const paths = new Set([...byPath.keys()]);
    const shown = [...JSON.stringify(data).matchAll(/modules\/[^/"]+\/assets\/([^"\\]+)/gu)].map(
      (m) => m[1],
    );
    expect(shown.length).toBeGreaterThan(10);
    for (const file of shown) expect(paths.has(`${module}/assets/${file ?? ''}`)).toBe(true);
    const shipped = [...paths].filter((p) => p.includes('/assets/'));
    expect(new Set(shown).size).toBe(shipped.length);
  });

  it('lays each battle on a grid at least 50 pixels wide, its fighters on their squares', () => {
    const battles = data.scenes.filter((s) => s.name.startsWith('Бой: '));
    expect(battles.length).toBeGreaterThan(0);
    for (const scene of battles) {
      const grid = (scene['grid'] as { size: number }).size;
      expect(grid).toBeGreaterThanOrEqual(50);
      for (const token of scene['tokens'] as { x: number; y: number }[]) {
        expect(token.x % grid).toBe(0);
        expect(token.y % grid).toBe(0);
        expect(token.x).toBeLessThan(scene['width'] as number);
      }
    }
  });
});

describe('every library campaign as a Foundry module', () => {
  it('builds for the family, noir and collection series alike', () => {
    for (const campaign of ['moon-pearl', 'rain-check', 'salt-meridian', 'ember-crown']) {
      const { data } = build(campaign);
      expect(data.journal.length).toBeGreaterThan(5);
      expect(data.actors.length).toBeGreaterThan(3);
    }
  });
});
