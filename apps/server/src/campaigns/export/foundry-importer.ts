/**
 * The script a campaign's Foundry VTT module runs (docs/adr/0076-campaign-export.md §3). On the
 * world's first load with the module on, it asks the GM whether to import the campaign. The module
 * settings keep a switch that imports it later, and `game.modules.get(id).api.importCampaign()`
 * does the same. It creates the module's folders, journals, items, actors and scenes with the ids
 * they carry, skipping any already in the world, and opens the campaign's first journal.
 * Written for Foundry 11–13: only the public document API and two dialog classes, whichever exists.
 */
export function importerScript(module: string, title: string): string {
  const id = JSON.stringify(module);
  const name = JSON.stringify(title);
  return `// ${title} — импорт кампании «Живого стола» в мир Foundry VTT (система dnd5e).
const MODULE_ID = ${id};
const TITLE = ${name};

async function ask(content) {
  const V2 = globalThis.foundry?.applications?.api?.DialogV2;
  if (V2) {
    return V2.confirm({
      window: { title: TITLE },
      content,
      yes: { label: 'Импортировать' },
      no: { label: 'Не сейчас' },
    });
  }
  return Dialog.confirm({ title: TITLE, content, defaultYes: true });
}

function fresh(collection, documents) {
  return documents.filter((document) => !collection?.has?.(document._id));
}

async function importCampaign({ ask: confirmFirst = false } = {}) {
  if (!game.user?.isGM) return false;
  const path = 'modules/' + MODULE_ID + '/data/campaign.json';
  const url = globalThis.foundry?.utils?.getRoute ? foundry.utils.getRoute(path) : path;
  const data = await (await fetch(url)).json();
  if (game.journal?.has?.(data.welcome)) {
    ui.notifications.info('Кампания «' + TITLE + '» уже есть в этом мире.');
    return false;
  }
  if (confirmFirst) {
    const yes = await ask(
      '<p>Импортировать кампанию «' + TITLE + '» в этот мир?</p>' +
        '<p>Появятся журналы книги ведущего, герои, персонажи и противники, предметы, карта мира и поля боя. Всё закрыто от игроков.</p>',
    );
    if (!yes) {
      await game.settings.set(MODULE_ID, 'declined', true);
      ui.notifications.info('Импорт отложен: включите его в настройках модуля, когда понадобится.');
      return false;
    }
  }
  const options = { keepId: true, keepEmbeddedIds: true };
  const depth = (folder) => {
    let n = 0;
    let parent = folder.folder;
    while (parent) {
      n += 1;
      parent = data.folders.find((f) => f._id === parent)?.folder ?? null;
    }
    return n;
  };
  const levels = [...new Set(data.folders.map(depth))].sort((a, b) => a - b);
  for (const level of levels) {
    await Folder.createDocuments(fresh(game.folders, data.folders.filter((f) => depth(f) === level)), options);
  }
  await JournalEntry.createDocuments(fresh(game.journal, data.journal), options);
  await Item.createDocuments(fresh(game.items, data.items), options);
  await Actor.createDocuments(fresh(game.actors, data.actors), options);
  const scenes = await Scene.createDocuments(fresh(game.scenes, data.scenes), options);
  for (const scene of scenes ?? []) {
    try {
      const thumb = await scene.createThumbnail();
      await scene.update({ thumb: thumb.thumb });
    } catch (error) {
      console.warn(MODULE_ID + ': no thumbnail for ' + scene.name, error);
    }
  }
  ui.notifications.info('Кампания «' + TITLE + '» импортирована.');
  game.journal?.get?.(data.welcome)?.sheet?.render(true);
  return true;
}

Hooks.once('init', () => {
  game.settings.register(MODULE_ID, 'declined', {
    scope: 'world',
    config: false,
    type: Boolean,
    default: false,
  });
  game.settings.register(MODULE_ID, 'importNow', {
    name: 'Импортировать кампанию «' + TITLE + '»',
    hint: 'Создаёт журналы, актёров, предметы и сцены кампании в этом мире. Повторный импорт пропускает то, что уже есть.',
    scope: 'world',
    config: true,
    type: Boolean,
    default: false,
    onChange: (value) => {
      if (!value) return;
      game.settings.set(MODULE_ID, 'importNow', false);
      importCampaign({ ask: false });
    },
  });
});

Hooks.once('ready', () => {
  const module = game.modules.get(MODULE_ID);
  if (module) module.api = { importCampaign };
  if (game.user?.isGM && !game.settings.get(MODULE_ID, 'declined')) {
    importCampaign({ ask: true }).catch((error) => {
      console.error(MODULE_ID, error);
      ui.notifications.error('Импорт кампании не удался: ' + (error?.message ?? error));
    });
  }
});
`;
}
