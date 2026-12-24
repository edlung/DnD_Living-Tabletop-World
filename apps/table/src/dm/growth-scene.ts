import type { Campaign, Chapter } from '../data.ts';
import { h, icon, raw, type Html } from '../html.ts';
import { chosenPath, heroStage, moveOf, pactStage } from '../growth/rows.ts';
import { rowsOf } from '../growth/store.ts';
import { pairKey, pairOf, type Growth, type GrowthRows } from '../growth/types.ts';
import { faceOf, memoMarkup, press } from '../growth/view.ts';
import { heroState, pairNames, pactState, quoted, shortName } from '../growth/words.ts';
import { anywhereFor, whereWritten } from './growth-page.ts';

/**
 * The heroes' paths where the DM runs the evening (ADR 0114): on a scene's right page what can be
 * played there now — a deed for a hero without a path, a technique or a joint move that fits; on
 * an evening's opening whom to offer something tonight; on its ending how every hero's story
 * stands, and on the last one its closing words. A visit proves nothing and spends nothing: only
 * what the table writes down does.
 */
interface Chance {
  readonly faces: readonly string[];
  /** Whose it is and what: «Ася · приём «Корни помнят»». */
  readonly head: string;
  readonly text: string;
  /** What the rule gives, folded: the player has it on the card. */
  readonly rule?: string;
  readonly press: Html;
  readonly scene: string;
}

/** The pairs of the heroes at the table, in the table's order. */
export const pairsAt = (campaign: Campaign): string[] =>
  campaign.heroes.flatMap((a, i) => campaign.heroes.slice(i + 1).map((b) => pairKey(a.key, b.key)));

const MENDED = 'Вспомните, как герои изменили уговор: здесь может пригодиться их новый ход.';

/** Everything the table could play now, at any scene of the book. */
function chancesOf(campaign: Campaign, growth: Growth, rows: GrowthRows): Chance[] {
  const out: Chance[] = [];
  for (const { key } of campaign.heroes) {
    const row = rows.heroes[key];
    const stage = heroStage(row);
    const name = shortName(campaign, key);
    const path = chosenPath(growth, key, row);
    if (!path)
      for (const one of growth.heroes[key]?.paths ?? []) {
        if (row?.deeds?.[one.key]) continue;
        for (const [scene, text] of Object.entries(one.deedAt))
          out.push({
            faces: [key],
            head: `${name} · поступок для пути ${quoted(one.title)}`,
            text,
            rule: one.deed,
            press: press('deed', 'Записать поступок', { hero: key, path: one.key }),
            scene,
          });
      }
    else if (stage === 'skill')
      for (const [scene, text] of Object.entries(path.skillAt))
        out.push({
          faces: [key],
          head: `${name} · приём ${quoted(path.skill)}`,
          text,
          rule: path.effect,
          press: press('use', 'Отметить приём', { hero: key }),
          scene,
        });
    else if (stage === 'done')
      for (const scene of Object.keys(path.skillAt))
        out.push({
          faces: [key],
          head: `${name} · ${path.title}`,
          text: path.echo,
          press: raw(''),
          scene,
        });
  }
  for (const pair of pairsAt(campaign)) {
    const pact = growth.pacts[pair];
    const row = rows.pacts[pair];
    if (!pact || pactStage(row) !== 'move') continue;
    const move = moveOf(pact, row);
    for (const [scene, text] of Object.entries(pact.at))
      out.push({
        faces: pairOf(pair),
        head: `${pairNames(campaign, pair)} · общий ход ${quoted(move.title)}`,
        text: row?.strain ? MENDED : text,
        rule: move.effect,
        press: press('duet', 'Отметить общий ход', { pair }),
        scene,
      });
  }
  return out;
}

const faces = (campaign: Campaign, keys: readonly string[]): Html =>
  h`<span class="growth-faces">${keys.map((key) => faceOf(campaign, key))}</span>`;

/** A scene's chances: nothing when the table has none here. */
export function sceneChances(campaign: Campaign, scene: string): Html {
  const growth = campaign.growth;
  if (!growth) return raw('');
  const here = chancesOf(campaign, growth, rowsOf(campaign)).filter((one) => one.scene === scene);
  if (here.length === 0) return raw('');
  return h`<h3>Пути героев</h3>${here.map(
    (one, i) =>
      h`<article class="growth-chance">${faces(campaign, one.faces)}<div><h4>${one.head}</h4><p>${one.text}</p>
        ${one.rule ? h`<details class="growth-more" data-fold="rule-${i}"><summary>Что написано у игрока</summary><p>${one.rule}</p></details>` : ''}
        ${one.press}</div></article>`,
  )}`;
}

/** An evening's opening: a line for everyone who has something to play tonight. */
export function eveningChances(campaign: Campaign, chapter: Chapter): Html {
  const growth = campaign.growth;
  if (!growth) return raw('');
  const rows = rowsOf(campaign);
  const scenes = chapter.pages.map((page) => page.key);
  const tonight = chancesOf(campaign, growth, rows).filter((one) => scenes.includes(one.scene));
  const waiting = campaign.heroes.flatMap(({ key }) => {
    const row = rows.heroes[key];
    const stage = heroStage(row);
    const path = chosenPath(growth, key, row);
    const name = shortName(campaign, key);
    if (stage === 'choose')
      return [{ key, head: name, text: 'Поступок сыгран: пора выбрать путь.' }];
    if (stage === 'gift' && path) return [{ key, head: `${name} · наследие`, text: path.gift }];
    // A hero no book knows: the scene is the master's to choose, so the evening says what to look for.
    const [one] = anywhereFor(growth, row, key);
    return one
      ? [
          {
            key,
            head: `${name} · ${path ? 'приём' : 'поступок'}`,
            text: `Ищите случай: ${one.text}.`,
          },
        ]
      : [];
  });
  if (tonight.length + waiting.length === 0) return raw('');
  return h`<h3>Пути героев сегодня</h3><div class="growth-wheres">
    ${waiting.map(
      (one) =>
        h`<button type="button" class="growth-where has-faces" data-act="growth" data-g="open" data-hero="${one.key}">${faces(campaign, [one.key])}<span><b>${one.head}</b><span>${one.text}</span></span>${icon('right')}</button>`,
    )}
    ${tonight.map((one) => {
      const page = chapter.pages.find((x) => x.key === one.scene);
      return h`<button type="button" class="growth-where has-faces" data-act="growth" data-g="scene" data-scene="${one.scene}">${faces(campaign, one.faces)}<span><b>${one.head}</b><span>Сцена ${quoted(page?.title ?? '')}</span></span>${icon('right')}</button>`;
    })}</div>`;
}

/** What a hero's story holds so far, in the table's own words. */
function story(campaign: Campaign, growth: Growth, rows: GrowthRows, key: string): Html[] {
  const look = {
    campaign,
    growth,
    rows,
    hero: key,
    where: (p: string) => whereWritten(campaign, p),
  };
  const row = rows.heroes[key];
  const path = chosenPath(growth, key, row);
  const out: Html[] = [];
  for (const one of growth.heroes[key]?.paths ?? []) {
    const deed = row?.deeds?.[one.key];
    if (deed)
      out.push(
        memoMarkup(look, deed, one.key === path?.key ? `Путь ${quoted(one.title)}` : 'Поступок'),
      );
  }
  if (path && row?.used) out.push(memoMarkup(look, row.used, `Приём ${quoted(path.skill)}`));
  if (row?.gift) out.push(memoMarkup(look, row.gift, 'Опыт передан'));
  for (const other of campaign.heroes) {
    const pair = pairKey(key, other.key);
    const word = rows.pacts[pair];
    const pact = growth.pacts[pair];
    if (other.key === key || !word?.pact || !pact) continue;
    const last = word.used ?? word.kept ?? word.strain ?? word.pact;
    out.push(
      memoMarkup(look, last, `${pairNames(campaign, pair)}: ${pactState(word).toLowerCase()}`),
    );
  }
  return out;
}

/** The question that goes on with the story tonight, by how far the path has come. */
function question(growth: Growth, rows: GrowthRows, key: string, last: boolean): string {
  const row = rows.heroes[key];
  const path = chosenPath(growth, key, row);
  const stage = heroStage(row);
  if (path && stage === 'done') return last ? path.threads[2] : path.echo;
  if (path && stage === 'gift') return path.gift;
  if (path) return `Когда ещё пригодится ${quoted(path.skill)}?`;
  return stage === 'choose'
    ? 'Поступок сыгран. Спросите, какой путь выбирает герой.'
    : 'Был ли сегодня поступок, который мог бы открыть один из путей?';
}

/** An evening's ending: every hero's story, a line each; on the last evening unfolded. */
export function endingPaths(campaign: Campaign, chapter: number): Html {
  const growth = campaign.growth;
  if (!growth) return raw('');
  const rows = rowsOf(campaign);
  const last = chapter === campaign.chapters.at(-1)?.number;
  return h`<h3>${last ? 'Чем закончились пути героев' : 'Пути героев'}</h3>
    ${last ? h`<p class="growth-lead">Пройдите по кругу: прочтите игроку его записи и задайте вопрос под ними.</p>` : ''}
    ${campaign.heroes.map(({ key }) => {
      const told = story(campaign, growth, rows, key);
      const broken = pairsAt(campaign).some(
        (pair) =>
          pairOf(pair).includes(key) && ['trial', 'mend'].includes(pactStage(rows.pacts[pair])),
      );
      return h`<details class="growth-close" data-fold="close-${key}"${last && told.length ? raw(' open') : ''}>
        <summary>${faceOf(campaign, key)}<span class="growth-with"><b>${shortName(campaign, key)}</b><small>${heroState(rows.heroes[key])}</small></span>${icon('right')}</summary>
        <div class="growth-pact-body">${told}
          <p class="growth-question">${question(growth, rows, key, last)}</p>
          ${last && broken ? h`<p class="growth-question">Уговор не закончен: хотите оставить его в силе?</p>` : ''}
          ${last ? '' : h`<button type="button" class="cast is-quiet" data-act="growth" data-g="open" data-hero="${key}">${icon('flag')}<span>Путь героя</span></button>`}</div></details>`;
    })}`;
}
