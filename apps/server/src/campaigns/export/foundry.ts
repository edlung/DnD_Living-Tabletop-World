import type { ExportContent } from './content.ts';
import { aboutJournal, howToRun } from './foundry-about.ts';
import { creatureActor, heroActor, itemDocument, personActor } from './foundry-actors.ts';
import { importerScript } from './foundry-importer.ts';
import { bookJournals } from './foundry-journal.ts';
import {
  foundryContext,
  type FoundryContext,
  type FoundryData,
  type FoundryDocument,
  type FoundryFolder,
} from './foundry-model.ts';
import { battleScenes, worldScene } from './foundry-scenes.ts';
import type { ZipEntry } from './zip.ts';

/**
 * A library campaign as a Foundry VTT module for the dnd5e system (docs/adr/0076-campaign-export.md
 * §3): `<module>/module.json`, the import script, the campaign's documents as one JSON file and the
 * pictures they show, under one folder named as the module, so the archive unpacks straight into
 * Foundry's `Data/modules`.
 */
function folder(
  context: FoundryContext,
  key: string,
  name: string,
  type: FoundryFolder['type'],
  parent: string | null,
  sort: number,
): FoundryFolder {
  return { _id: context.id(`folder:${key}`), name, type, folder: parent, sorting: 'm', sort };
}

export function foundryData(context: FoundryContext): FoundryData {
  const { content } = context;
  const title = content.source.campaign.title;
  const journalRoot = folder(context, 'journal', title, 'JournalEntry', null, 0);
  const evenings = folder(
    context,
    'journal:evenings',
    'Вечера',
    'JournalEntry',
    journalRoot._id,
    10,
  );
  const handouts = folder(
    context,
    'journal:handouts',
    'Раздатки',
    'JournalEntry',
    journalRoot._id,
    60,
  );
  const actorRoot = folder(context, 'actor', title, 'Actor', null, 0);
  const heroesFolder = folder(context, 'actor:heroes', 'Герои', 'Actor', actorRoot._id, 0);
  const peopleFolder = folder(context, 'actor:people', 'Персонажи', 'Actor', actorRoot._id, 10);
  const creaturesFolder = folder(
    context,
    'actor:creatures',
    'Противники',
    'Actor',
    actorRoot._id,
    20,
  );
  const itemRoot = folder(context, 'item', title, 'Item', null, 0);
  const sceneRoot = folder(context, 'scene', title, 'Scene', null, 0);

  const journal = [
    aboutJournal(context, journalRoot._id),
    ...bookJournals(context, {
      root: journalRoot._id,
      evenings: evenings._id,
      handouts: handouts._id,
    }),
  ];
  const items = content.items.map((item) =>
    itemDocument(context, item, `item:${item.key}`, itemRoot._id),
  );
  const carried = (holder: string): FoundryDocument[] =>
    content.items
      .filter((item) => item.holder === holder)
      .map((item) => itemDocument(context, item, `item:${holder}:${item.key}`, null));
  const actors = [
    ...content.heroes.map((hero) => heroActor(context, hero, heroesFolder._id, carried(hero.key))),
    ...content.people.map((person) => personActor(context, person, peopleFolder._id)),
    ...content.groups.map((group) => creatureActor(context, group, creaturesFolder._id)),
  ];
  const world = worldScene(context, sceneRoot._id);
  const scenes = [...(world ? [world] : []), ...battleScenes(context, sceneRoot._id)];
  return {
    module: context.module,
    title,
    welcome: journal[0]?._id ?? '',
    folders: [
      journalRoot,
      evenings,
      handouts,
      actorRoot,
      heroesFolder,
      peopleFolder,
      creaturesFolder,
      itemRoot,
      sceneRoot,
    ],
    journal,
    items,
    actors,
    scenes,
  };
}

function readme(context: FoundryContext): string {
  const { content, module } = context;
  const { campaign, variant } = content.source;
  return [
    `# ${campaign.title} — модуль Foundry VTT`,
    '',
    `Кампания «Живого стола» для ${String(variant.players)} игроков (${variant.label}) и ведущего,`,
    'система dnd5e (правила SRD 5.2.1), Foundry VTT 11–13. Тексты на русском.',
    '',
    '## Как установить',
    '',
    `1. Распакуйте архив в папку данных Foundry, в \`Data/modules/\`: должна появиться папка \`${module}\`.`,
    '2. Перезапустите Foundry или обновите список модулей.',
    '3. Создайте мир с системой dnd5e (или откройте свой), войдите ведущим.',
    `4. «Настройки» → «Управление модулями» → включите «${campaign.title}».`,
    '5. После перезагрузки мира модуль спросит, импортировать ли кампанию. Ответьте «Импортировать».',
    '',
    'Если вы ответили «Не сейчас», импорт можно запустить позже: «Настройки» → «Настройки модулей» →',
    `«Импортировать кампанию «${campaign.title}»». Или в консоли: \`game.modules.get('${module}').api.importCampaign()\`.`,
    '',
    '## Что появится',
    '',
    ...howToRun(content).map((line) => `- ${line}`),
    '',
    '## Что учесть',
    '',
    '- Модуль проверен на подставном API, не в самом Foundry: если ваша версия что-то не примет, напишите, что именно.',
    '- Атаки и действия противников — описания особенностей: броски делаются по тексту или по добавленным вами действиям.',
    '- Механика — из SRD 5.2.1 (CC-BY-4.0, Wizards of the Coast). Тексты, карты и рисунки — материалы «Живого стола».',
    '',
  ].join('\n');
}

export function foundryFiles(content: ExportContent): ZipEntry[] {
  const context = foundryContext(content);
  const data = foundryData(context);
  const { campaign } = content.source;
  const manifest = {
    id: context.module,
    title: `${campaign.title} (${content.source.variant.label})`,
    description: campaign.pitch,
    version: '1.0.0',
    authors: [{ name: 'Живой стол' }],
    compatibility: { minimum: '11', verified: '13' },
    relationships: {
      systems: [{ id: 'dnd5e', type: 'system', compatibility: { minimum: '3.0.0' } }],
    },
    esmodules: ['scripts/import.mjs'],
  };
  const base = context.module;
  return [
    { path: `${base}/module.json`, data: `${JSON.stringify(manifest, null, 2)}\n` },
    { path: `${base}/README.md`, data: readme(context) },
    { path: `${base}/scripts/import.mjs`, data: importerScript(context.module, campaign.title) },
    { path: `${base}/data/campaign.json`, data: JSON.stringify(data) },
    ...[...context.used.values()].map((picture) => ({
      path: `${base}/assets/${picture.file}`,
      data: picture.bytes,
    })),
  ];
}
