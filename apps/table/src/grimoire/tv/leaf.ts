import { figureName } from '../../short-names.ts';
import type { Campaign } from '../../data.ts';
import { h, raw, type Html } from '../../html.ts';
import type { TvView } from '../../link.ts';
import { face, picture, sign } from '../kit.ts';
import type { Look } from '../look.ts';
import { cx } from '../view.ts';
import { parted, SCENES, vignettes } from './leaf-scenes.ts';

/**
 * A leaf of the table's own chronicle laid on the wood when an evening ends, and again when the next
 * one begins (ADR 0099): what the words say, with the paintings of the scenes they name and the
 * faces of who played. The scenes are found by their names in the words themselves, so the leaf
 * shows nothing the table has not seen.
 */
type Told = Extract<TvView, { kind: 'told' }>;
const TOLD = { last: 'В прошлый раз', tonight: 'Итог вечера', story: 'Конец истории' } as const;
/** The sign before each line of words. */
const SIGNS: Readonly<Record<string, string>> = {
  Бои: 'swords',
  Нашли: 'key',
  Улики: 'key',
  Запомнится: 'crown',
  'Чем кончилось': 'heart',
  Герои: 'party',
  'За столом': 'candle',
  'Бросков на столе': 'die',
};
export function toldLeaf(campaign: Campaign, look: Look, view: Told): Html {
  const [when, ...rest] = view.title.split(' · ');
  const name = rest.join(' · ');
  const scenes = vignettes(campaign, look, view.lines);
  const lines = view.lines
    .map(parted)
    .filter((line) => !scenes.length || !SCENES.includes(line.label));
  const roster = campaign.roster ?? campaign.heroes;
  const heroes = (view.heroes ?? []).flatMap((key) => roster.find((x) => x.key === key) ?? []);
  return h`<article class="${cx('t-leaf', `is-${view.mark}`, !scenes.length && 'is-plain')}" data-k="told-${view.mark}-${view.title}" style="background-image:url('${look.folio()}')"><div class="t-leaf-in">
    <header><p>${view.mark === 'tonight' && name ? `${when ?? ''}, сегодня за столом` : TOLD[view.mark]}</p><h2>${name || when}</h2></header>
    ${
      scenes.length
        ? h`<ol class="t-leaf-scenes" data-n="${scenes.length}">${scenes.map(
            (scene, i) =>
              h`<li class="${cx(scene.last && view.mark === 'last' && 'is-here')}" style="--i:${i}">${picture(scene.src)}${scene.names.map((words) => h`<span>${words}</span>`)}</li>`,
          )}</ol>`
        : ''
    }
    ${
      lines.length
        ? h`<ul class="t-leaf-lines">${lines.map((line, i) => h`<li style="--i:${i + scenes.length}">${line.label ? sign(SIGNS[line.label] ?? 'quill') : ''}<p>${line.label ? h`<b>${line.label}:</b> ` : ''}${line.words}</p></li>`)}</ul>`
        : ''
    }
    ${heroes.length ? h`<ul class="t-leaf-faces" aria-label="Кто играл">${heroes.map((hero) => h`<li>${face(look.face(hero.key))}<b>${figureName(hero.name)}</b></li>`)}</ul>` : raw('')}
  </div></article>`;
}
