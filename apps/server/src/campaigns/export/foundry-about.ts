import type { ExportContent } from './content.ts';
import { page, type FoundryContext, type FoundryJournal } from './foundry-model.ts';
import {
  escapeHtml,
  field,
  heading,
  list,
  paragraphs,
  plainList,
  readAloud,
  uuidLink,
} from './html.ts';

/**
 * The journal the import opens first (docs/adr/0076-campaign-export.md §3): what the campaign is,
 * how to run it in Foundry, the turns of its story, its endings with their epilogues, the roads it
 * can take and the DM's pocket.
 */
const TRUTH: Readonly<Record<string, string>> = {
  true: 'правда',
  false: 'неправда',
  partial: 'отчасти правда',
};

export function howToRun(content: ExportContent): string[] {
  const { variant } = content.source;
  return [
    `Модуль создал папки «${content.source.campaign.title}» в журналах, актёрах, предметах и сценах. Всё закрыто от игроков: показывайте раздатки и сцены сами.`,
    'Журналы «Вечер 01…» — книга ведущего: у каждой сцены слова для чтения вслух, проверка, выборы и то, что будет после каждого из них.',
    'Раздатки — отдельные журналы в папке «Раздатки»: чтобы игроки их увидели, нажмите «Показать игрокам» в заголовке журнала.',
    `Герои отряда (${String(variant.players)}) — актёры-персонажи: отдайте каждого игроку в настройках владения. Класс и снаряжение записаны в биографии; предметы класса можно перетащить из компендиума системы dnd5e.`,
    'Атаки противников — особенности на их листах: в описании каждой написаны бонус к попаданию и урон.',
    'Сцены «Бой: …» — поля боя с сеткой и расставленными фишками; «Карта мира» — места с метками, по метке открывается страница места.',
  ];
}

export function aboutJournal(context: FoundryContext, folder: string): FoundryJournal {
  const { content } = context;
  const { campaign, variant, pkg, book } = content.source;
  const overview = [
    field('Жанр', `${campaign.genre} · ${campaign.audience}`),
    field('Отряд', `${String(variant.players)} — ${variant.label}`),
    paragraphs(campaign.pitch),
    field('Тон', campaign.tone),
    field('Длительность', campaign.duration),
    heading(3, 'Герои'),
    list(content.heroes.map((hero) => uuidLink(context.actorUuid(hero.key) ?? '', hero.name))),
    heading(3, 'Начало'),
    field('Мир', pkg.world.worldName),
    field(
      'Первое место',
      pkg.world.startLocation ? content.nameOf(pkg.world.startLocation) : undefined,
    ),
    readAloud(pkg.world.opening),
  ].join('');
  const twists = (book?.twists ?? [])
    .map(
      (twist) =>
        heading(3, twist.title) +
        field('Что кажется и что на деле', twist.turn) +
        plainList(
          twist.seeds.map((seed) => `Посеять в вечер ${String(seed.chapter)}: ${seed.text}`),
        ) +
        field(`Раскрытие (вечер ${String(twist.reveal.chapter)})`, twist.reveal.text) +
        field('Что меняется после', twist.after),
    )
    .join('');
  const endings = (book?.endings ?? [])
    .map(
      (ending) =>
        heading(3, ending.title) +
        field('Когда', ending.requires) +
        field('Что выходит', ending.outcome) +
        field('Цена', ending.cost) +
        (ending.epilogue ? heading(4, 'Эпилог — прочтите вслух') + readAloud(ending.epilogue) : ''),
    )
    .join('');
  const routes = book?.routes;
  const roads = routes
    ? [
        field('Решение', routes.decision),
        heading(3, 'Отказ'),
        field('Выбор', routes.refusal.choice),
        field('Чем кончается', routes.refusal.ending),
        heading(3, 'Разгадка'),
        field('Выбор', routes.discovery.choice),
        field('Вывод', routes.discovery.inference),
        field('Чем кончается', routes.discovery.ending),
        heading(3, 'Поражение'),
        field('Цена', routes.defeat.cost),
        field('Ставки', routes.defeat.stakes),
        field('Чем кончается', routes.defeat.ending),
      ].join('')
    : '';
  const pocket = book?.pocket;
  const pocketHtml = pocket
    ? heading(3, 'Слухи') +
      list(
        pocket.rumours.map(
          (r) =>
            `${escapeHtml(r.text)} — <em>${TRUTH[r.truth] ?? r.truth}</em>. ${escapeHtml(r.note)}`,
        ),
      ) +
      heading(3, 'Места вне дороги') +
      list(
        pocket.places.map((p) => `<strong>${escapeHtml(p.name)}.</strong> ${escapeHtml(p.text)}`),
      ) +
      heading(3, 'Прохожие') +
      list(
        pocket.people.map(
          (p) =>
            `<strong>${escapeHtml(p.name)}.</strong> ${escapeHtml(p.look)} «${escapeHtml(p.line.replace(/^«|»$/gu, ''))}» ${escapeHtml(p.knows)}`,
        ),
      )
    : '';
  const pages = [
    page(context, 'page:about:overview', 'Обзор', overview, 0),
    page(context, 'page:about:how', 'Как вести в Foundry', plainList(howToRun(content)), 1),
    ...(twists ? [page(context, 'page:about:twists', 'Повороты сюжета', twists, 2)] : []),
    ...(endings ? [page(context, 'page:about:endings', 'Финалы и эпилоги', endings, 3)] : []),
    ...(roads ? [page(context, 'page:about:routes', 'Развилки кампании', roads, 4)] : []),
    ...(pocketHtml ? [page(context, 'page:about:pocket', 'Карман ведущего', pocketHtml, 5)] : []),
  ];
  return {
    _id: context.id('journal:about'),
    name: `О кампании «${campaign.title}»`,
    folder,
    sort: 0,
    ownership: { default: 0 },
    pages,
  };
}
