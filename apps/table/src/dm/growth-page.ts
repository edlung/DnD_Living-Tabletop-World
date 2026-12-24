import type { Campaign, Hero } from '../data.ts';
import { h, icon, raw, type Html } from '../html.ts';
import { chosenPath, heroStage, pactStage } from '../growth/rows.ts';
import { rowsOf } from '../growth/store.ts';
import { pairKey, type Growth, type HeroRow } from '../growth/types.ts';
import { faceOf, PACT_LEAD, pactMarkup, pathMarkup, stepsMarkup } from '../growth/view.ts';
import { heroState, quoted, shortName } from '../growth/words.ts';
import { evening } from '../words.ts';
import { scenePlayed } from './script.ts';

/**
 * A hero's path in the DM's book (ADR 0114): a spread for each hero at the table. On the left what
 * the player has on the card, to be written down here as well; on the right what only the DM
 * reads — a small scene that goes on with the hero's own story, the scenes of the book where the
 * next step can be played, and the hero's word with each companion at the table. Every part that
 * a record changes carries its address in `data-growth-part`, so a card's word draws it anew
 * without turning the page (`growth-book.ts`).
 */
interface Scene {
  readonly chapter: number;
  readonly page: number;
  readonly title: string;
  readonly played: boolean;
}

/** Where a scene stands in the book, by its key. */
export function sceneOf(campaign: Campaign, key: string): Scene | null {
  for (const chapter of campaign.chapters) {
    const page = chapter.pages.findIndex((one) => one.key === key);
    const scene = chapter.pages[page];
    if (scene)
      return {
        chapter: chapter.number,
        page,
        title: scene.title,
        played: scenePlayed(campaign, scene.key, scene.steps ?? [], scene.readAloud),
      };
  }
  return null;
}

/** «Вечер третий · Вода ищет новый путь», for a memo's scene. */
export const whereWritten = (campaign: Campaign, key: string): string | null => {
  const scene = sceneOf(campaign, key);
  return scene ? `${evening(scene.chapter)} · ${scene.title}` : null;
};

/** A press that opens a scene, with what the book says to do there. */
export function toScene(campaign: Campaign, key: string, text: string, about = ''): Html {
  const scene = sceneOf(campaign, key);
  if (!scene) return raw('');
  return h`<button type="button" class="growth-where${scene.played ? ' is-past' : ''}" data-act="growth" data-g="scene" data-scene="${key}">
    <span><small>${evening(scene.chapter)}${about ? ` · ${about}` : ''}${scene.played ? ' · сыграна' : ''}</small><b>${scene.title}</b><span>${text}</span></span>${icon('right')}</button>`;
}

const GO_ON =
  'Если история подходит, вплетите её в остановку или сыграйте между главами. Сначала спросите героя, что произошло.';

/** The DM's own small scene for the hero, by how far the path has come. */
function seed(growth: Growth, campaign: Campaign, hero: Hero): Html {
  const row = rowsOf(campaign).heroes[hero.key];
  const path = chosenPath(growth, hero.key, row);
  const stage = heroStage(row);
  const text = path
    ? path.threads[stage === 'done' ? 2 : stage === 'gift' ? 1 : 0]
    : growth.heroes[hero.key]?.beginning;
  return h`<section class="growth-seed"><h3>${stage === 'done' ? 'Для последней страницы истории' : 'Сцена на выбор мастера'}</h3>
    <p>${text ?? ''}</p>${stage === 'done' ? '' : h`<p class="muted">${GO_ON}</p>`}</section>`;
}

/** For a hero no book knows: what kind of scene the next step wants (ADR 0123). */
export function anywhereFor(
  growth: Growth,
  row: HeroRow | undefined,
  hero: string,
): readonly { readonly title: string; readonly text: string }[] {
  const path = chosenPath(growth, hero, row);
  const stage = heroStage(row);
  if (path)
    return path.anywhere && stage === 'skill'
      ? [{ title: path.skill, text: path.anywhere.skill }]
      : [];
  return (growth.heroes[hero]?.paths ?? []).flatMap((one) =>
    one.anywhere && !row?.deeds?.[one.key] ? [{ title: one.title, text: one.anywhere.deed }] : [],
  );
}

/** The scenes where the hero's next step can be played: the ones still ahead first. */
function chances(growth: Growth, campaign: Campaign, hero: Hero): Html {
  const row = rowsOf(campaign).heroes[hero.key];
  const path = chosenPath(growth, hero.key, row);
  const stage = heroStage(row);
  if (stage === 'gift' || stage === 'done') return raw('');
  const anywhere = anywhereFor(growth, row, hero.key);
  if (anywhere.length)
    return h`<section><h3>${path ? `Где пригодится ${quoted(path.skill)}` : 'Где сыграть поступок'}</h3>
      <p class="growth-lead">Книга этого героя не знает, поэтому сцену выбираете вы. Подойдёт:</p>
      <ul class="growth-anywhere">${anywhere.map((one) => h`<li>${path ? '' : h`<b>${quoted(one.title)}:</b> `}${one.text}.</li>`)}</ul></section>`;
  const found = path
    ? Object.entries(path.skillAt).map(([key, text]) => ({ key, text, about: '' }))
    : (growth.heroes[hero.key]?.paths ?? [])
        .filter((one) => !row?.deeds?.[one.key])
        .flatMap((one) =>
          Object.entries(one.deedAt).map(([key, text]) => ({ key, text, about: one.title })),
        );
  const order = (key: string): number => {
    const scene = sceneOf(campaign, key);
    return scene ? (scene.played ? 1e6 : 0) + scene.chapter * 100 + scene.page : 1e9;
  };
  const sorted = [...found].sort((a, b) => order(a.key) - order(b.key));
  return h`<section><h3>${path ? `Где пригодится ${quoted(path.skill)}` : 'Где сыграть поступок'}</h3>
    <div class="growth-wheres">${sorted.map((one) => toScene(campaign, one.key, one.text, one.about))}</div></section>`;
}

const lookAt = (campaign: Campaign, growth: Growth, hero: string) => ({
  campaign,
  growth,
  rows: rowsOf(campaign),
  hero,
  where: (page: string) => whereWritten(campaign, page),
});

export function pathPage(campaign: Campaign, key: string): Html {
  const growth = campaign.growth;
  const hero = campaign.heroes.find((one) => one.key === key);
  if (!growth || !hero) return raw('');
  const look = lookAt(campaign, growth, key);
  const row = look.rows.heroes[key];
  return h`<header class="growth-head">${faceOf(campaign, key)}
      <div><span class="eyebrow">Путь героя</span><h2>${hero.name}</h2><p>${heroState(row)}</p></div>
      <button type="button" class="cast is-quiet" data-act="growth" data-g="hero" data-hero="${key}">${icon('people')}<span>Лист героя</span></button></header>
    ${stepsMarkup(row)}${pathMarkup(look)}
    <p class="growth-rule">Путь не меняет уровень, характеристики и броски. Приём — один раз за приключение и только с вашего согласия. Игрок видит то же на карточке; сцены и подсказки справа — только вы.</p>`;
}

export function pathSide(campaign: Campaign, key: string): Html {
  const growth = campaign.growth;
  const hero = campaign.heroes.find((one) => one.key === key);
  if (!growth || !hero) return raw('');
  const look = lookAt(campaign, growth, key);
  const others = campaign.heroes.map((one) => one.key).filter((other) => other !== key);
  return h`${seed(growth, campaign, hero)}${chances(growth, campaign, hero)}
    ${
      others.length
        ? h`<section class="growth-words"><h3>Уговоры</h3><p class="growth-lead">${PACT_LEAD}</p>
            ${others.map((other) => pactMarkup(look, other))}</section>`
        : ''
    }`;
}

/** On the hero's page: how the path stands, and the way to its spread. */
export function pathLine(campaign: Campaign, key: string): Html {
  if (!campaign.growth?.heroes[key]) return raw('');
  const rows = rowsOf(campaign);
  const row = rows.heroes[key];
  const path = chosenPath(campaign.growth, key, row);
  const moves = campaign.heroes.filter(
    (other) => other.key !== key && pactStage(rows.pacts[pairKey(key, other.key)]) === 'move',
  );
  const said = [
    path ? `${path.title}: ${heroState(row).toLowerCase()}` : heroState(row),
    ...moves.map((other) => `общий ход: ${shortName(campaign, other.key)}`),
  ];
  return h`<button type="button" class="line-button growth-line" data-act="growth" data-g="open" data-hero="${key}">${icon('flag')}<span><b>Путь героя</b> · ${said.join(' · ')}</span>${icon('right')}</button>`;
}
