import type { Campaign } from '../../data.ts';
import { discoveryOf } from '../../dm/notes.ts';
import type { Leaf } from '../../dm/leaves.ts';
import { marksOf } from '../../dm/path.ts';
import { sceneClues } from '../../dm/scene-clues.ts';
import { h, raw, type Html } from '../../html.ts';
import { evening } from '../../words.ts';
import { hush, ink, pageHead, pressing, seal } from '../kit.ts';
import { plate } from './plate.ts';
import { cx } from '../view.ts';
import type { Desk } from './desk.ts';
import type { Spread } from './leaves.ts';
import { foundLine, nightsOf } from './lists.ts';
import { chapterOf, pageOf } from './script.ts';

/**
 * «Находки»: what the table has found in the whole story and what still lies there, evening by
 * evening, so the master sees at one look what was missed; on the right one find in full, with the
 * way to give it when nobody looked.
 */
/** The finds that lie in this scene, each with its words under it, and a mark for those found. */
export function cluesHere(campaign: Campaign, leaf: Leaf): Html {
  const page = pageOf(campaign, leaf);
  const chapter = leaf.kind === 'scene' ? chapterOf(campaign, leaf.chapter) : undefined;
  if (!page || !chapter) return raw('');
  const found = marksOf(campaign).found;
  const clues = sceneClues(campaign, chapter, page);
  if (!clues.length) return raw('');
  return h`<div class="finds-here"><p><b>Что здесь можно найти</b></p>${clues.map((clue) => {
    const has = found.includes(clue.key);
    return h`<details data-k="c-${clue.key}" class="${cx(has && 'has')}"><summary>${clue.name}${has ? h` <small>найдено</small>` : ''}</summary>${clue.appearance ? h`<p class="say">${clue.appearance}</p>` : ''}${clue.statement ? hush(line('Что это значит.', clue.statement)) : ''}<p class="words">${ink({ act: 'g-found', data: { key: clue.key } }, has ? 'Находка записана. Снять' : 'Стол нашёл', { mark: 'quill' })}${clue.img ? ink({ act: 'cast', data: { view: JSON.stringify({ kind: 'item', item: clue.key }) } }, 'Показать столу', { mark: 'eye', key: `show-${clue.key}` }) : ''}</p></details>`;
  })}</div>`;
}

const line = (label: string, text: string | undefined): Html =>
  text ? h`<p><b>${label}</b> ${text}</p>` : raw('');

export function finds(desk: Desk): Spread {
  const { campaign, ui } = desk;
  const found = marksOf(campaign).found;
  const nights = nightsOf(campaign);
  const open = campaign.clues.find((clue) => clue.key === ui.find) ?? nights[0]?.clues[0];
  const got = open ? found.includes(open.key) : false;
  const place = open?.place ? campaign.places[open.place] : undefined;
  return {
    left: h`<div class="card" data-k="finds">${pageHead('Находки', `Найдено ${foundLine(campaign)}. Галочка значит, что стол это знает.`)}<div class="finds">${nights.map(
      (night) =>
        h`<section data-k="fn-${night.n}"><h3>${night.n ? h`<small>${evening(night.n)}</small> ` : ''}${night.title}</h3><ul>${night.clues.map(
          (clue) => {
            const has = found.includes(clue.key);
            return h`<li data-k="f-${clue.key}" class="${cx(has && 'has')}"><button type="button" class="tick" data-act="g-found" data-key="${clue.key}" aria-pressed="${String(has)}" aria-label="${clue.name}: ${has ? 'найдено. Снять отметку' : 'отметить найденным'}">${has ? '✓' : ''}</button><button type="button" class="${cx('open', clue === open && 'on')}" ${pressing({ act: 'g-find', data: { key: clue.key } })} aria-pressed="${String(clue === open)}">${clue.name}</button></li>`;
          },
        )}</ul></section>`,
    )}</div></div>`,
    right: open
      ? h`<div class="card" data-k="find-${open.key}">${pageHead(open.name, got ? 'Стол это знает.' : 'Ещё не найдено.', place?.name ?? '')}
        ${open.img ? plate(desk, open.img.src, open.name, { kind: 'item', item: open.key }, true) : ''}
        <div class="how">${open.appearance ? h`<p class="say">${open.appearance}</p>` : ''}
        ${line('Как найти.', discoveryOf(open.discovery))}
        ${open.statement ? hush(line('Что это значит.', open.statement)) : ''}
        ${line('Если не нашли.', open.fallback)}
        <div class="do1">${seal({ act: 'g-found', data: { key: open.key } }, got ? 'Снять отметку' : 'Стол нашёл', 'letter', { big: true, key: 'got' })}</div>
        <p class="words">${place ? ink({ act: 'g-place', data: { key: place.key } }, `К месту: ${place.name}`, { mark: 'steps' }) : ''}${ink({ act: 'g-tab', data: { tab: 'journal' } }, 'К летописи', { mark: 'quill' })}</p></div></div>`
      : h`<div class="card" data-k="find-none"><p class="soft">В этой книге нет находок, которые нужно отмечать.</p></div>`,
  };
}
