import { runInNewContext } from 'node:vm';

import { describe, expect, it, vi } from 'vitest';

import { exportContent } from './content.ts';
import { fixtureSource } from '../../testing/export-fixture.ts';
import { foundryFiles } from './foundry.ts';
import type { FoundryData } from './foundry-model.ts';

/**
 * The module's import script, run against a stand-in for Foundry's client API (Foundry itself
 * does not run here): hooks, settings, the five document classes and a dialog.
 */
function standIn(data: FoundryData, answer: boolean | null, existing: readonly string[] = []) {
  const hooks = new Map<string, () => unknown>();
  const settings = new Map<string, unknown>();
  const registered = new Map<string, { onChange?: (value: unknown) => void }>();
  const created: { kind: string; ids: string[]; options: unknown }[] = [];
  const collection = (kind: string) => {
    const ids = new Set(existing);
    return {
      has: (id: string) => ids.has(id),
      get: (id: string) => (ids.has(id) ? { sheet: { render: vi.fn() } } : undefined),
      add: (id: string) => ids.add(id),
      kind,
    };
  };
  const game = {
    user: { isGM: true },
    folders: collection('Folder'),
    journal: collection('JournalEntry'),
    items: collection('Item'),
    actors: collection('Actor'),
    scenes: collection('Scene'),
    modules: new Map<string, Record<string, unknown>>([[data.module, {}]]),
    settings: {
      register: (
        _module: string,
        key: string,
        config: { default: unknown; onChange?: (v: unknown) => void },
      ) => {
        settings.set(key, config.default);
        registered.set(key, config);
      },
      get: (_module: string, key: string) => settings.get(key),
      set: async (_module: string, key: string, value: unknown) => {
        settings.set(key, value);
        await Promise.resolve();
      },
    },
  };
  const documentClass = (kind: string, into: ReturnType<typeof collection>) => ({
    createDocuments: async (documents: { _id: string; name: string }[], options: unknown) => {
      created.push({ kind, ids: documents.map((d) => d._id), options });
      for (const d of documents) into.add(d._id);
      await Promise.resolve();
      return documents.map((d) => ({
        name: d.name,
        createThumbnail: () => Promise.resolve({ thumb: 'data:' }),
        update: () => Promise.resolve(undefined),
      }));
    },
  });
  const notifications = { info: vi.fn(), error: vi.fn() };
  const confirm = vi.fn(() => Promise.resolve(answer));
  const sandbox = {
    Hooks: { once: (name: string, fn: () => unknown) => hooks.set(name, fn) },
    game,
    ui: { notifications },
    console: { warn: vi.fn(), error: vi.fn() },
    fetch: () => Promise.resolve({ json: () => Promise.resolve(data) }),
    foundry: {
      applications: { api: { DialogV2: { confirm } } },
      utils: { getRoute: (p: string) => `/${p}` },
    },
    Folder: documentClass('Folder', game.folders),
    JournalEntry: documentClass('JournalEntry', game.journal),
    Item: documentClass('Item', game.items),
    Actor: documentClass('Actor', game.actors),
    Scene: documentClass('Scene', game.scenes),
    Promise,
    Set,
    JSON,
  };
  return { sandbox, hooks, settings, registered, created, notifications, confirm, game };
}

function moduleOf(campaign: string) {
  const files = foundryFiles(exportContent(fixtureSource(campaign)));
  const module = files[0]?.path.split('/')[0] ?? '';
  const find = (path: string) => String(files.find((f) => f.path === `${module}/${path}`)?.data);
  return {
    script: find('scripts/import.mjs'),
    data: JSON.parse(find('data/campaign.json')) as FoundryData,
  };
}

async function run(campaign: string, answer: boolean | null, existing: readonly string[] = []) {
  const { script, data } = moduleOf(campaign);
  const world = standIn(data, answer, existing);
  runInNewContext(script, world.sandbox);
  world.hooks.get('init')?.();
  world.hooks.get('ready')?.();
  await vi.waitFor(() => {
    expect(world.notifications.info).toHaveBeenCalled();
  });
  return { ...world, data };
}

describe('the Foundry module’s import script', () => {
  it('asks the GM once, then creates folders by depth, journals, items, actors and scenes with their ids', async () => {
    const { created, confirm, data, game, notifications } = await run('dragon-retirement', true);
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(created.map((c) => c.kind)).toEqual([
      'Folder',
      'Folder',
      'JournalEntry',
      'Item',
      'Actor',
      'Scene',
    ]);
    expect(created.every((c) => (c.options as { keepId: boolean }).keepId)).toBe(true);
    const parents = created[0]?.ids ?? [];
    expect(parents.every((id) => data.folders.find((f) => f._id === id)?.folder === null)).toBe(
      true,
    );
    expect(created.find((c) => c.kind === 'Actor')?.ids).toHaveLength(data.actors.length);
    expect(game.modules.get(data.module)?.['api']).toBeDefined();
    expect(notifications.info).toHaveBeenCalledWith(expect.stringContaining('импортирована'));
  });

  it('creates nothing when the GM says not now, and remembers that', async () => {
    const { created, settings } = await run('dragon-retirement', false);
    expect(created).toEqual([]);
    expect(settings.get('declined')).toBe(true);
  });

  it('does not import twice into a world that has the campaign', async () => {
    const { data } = moduleOf('dragon-retirement');
    const { created, confirm } = await run('dragon-retirement', true, [data.welcome]);
    expect(confirm).not.toHaveBeenCalled();
    expect(created).toEqual([]);
  });

  it('imports from the module settings switch without asking', async () => {
    const { script, data } = moduleOf('moon-pearl');
    const world = standIn(data, null);
    runInNewContext(script, world.sandbox);
    world.hooks.get('init')?.();
    world.registered.get('importNow')?.onChange?.(true);
    await vi.waitFor(() => {
      expect(world.created.map((c) => c.kind)).toContain('Scene');
    });
    expect(world.confirm).not.toHaveBeenCalled();
  });
});
