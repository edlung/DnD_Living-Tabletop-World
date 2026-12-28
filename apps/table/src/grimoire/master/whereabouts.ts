import { activeFight } from '../../dm/fight-store.ts';
import { h, raw, type Html } from '../../html.ts';
import { evening } from '../../words.ts';
import { sign } from '../kit.ts';
import { leafAt, spreadOf, type Desk } from './desk.ts';
import { chapterOf, pageOf } from './script.ts';
import { here, played, playing, tableAt } from './table-at.ts';
import { justClosed } from './gather.ts';

/**
 * The words at the heads of the story's pages: which scene lies open and how much of it there is, and where
 * the game is while the master looks somewhere else.
 */

/** «Вечер первый. Сцена 1 из 3, стр. 1 из 4»; overleaf, where no heading stands, the scene's own name. */
export function whereabouts(desk: Desk): Html {
  const { campaign, ui } = desk;
  const leaf = leafAt(desk);
  if (!('chapter' in leaf)) return raw('');
  const scenes = chapterOf(campaign, leaf.chapter)?.pages.length ?? 0;
  const pages = spreadOf(desk, ui.index).length;
  const which =
    leaf.kind === 'scene'
      ? `Сцена ${String(leaf.page + 1)} из ${String(scenes)}`
      : leaf.kind === 'ending'
        ? 'Конец вечера'
        : 'Начало вечера';
  const name = leaf.kind === 'scene' ? (pageOf(campaign, leaf)?.title ?? '') : '';
  const folio = pages > 1 ? `стр. ${String(ui.sub + 1)} из ${String(pages)}` : '';
  const whole = [evening(leaf.chapter), which, name && `«${name}»`, folio].filter(Boolean);
  const first = ui.sub === 0 || !name;
  return h`<span class="where" title="${whole.join(', ')}">${
    first ? h`<i class="far">${evening(leaf.chapter)}. </i>` : ''
  }<i class="${first ? '' : 'far'}">${which}${folio && first ? ', ' : first ? '' : '. '}</i>${
    first ? '' : h`<i class="name">${name},</i>`
  }${folio ? h`<i>${folio}</i>` : ''}</span>`;
}

/** «2 из 8»: on a phone the head has no room for the page's number, it stands beside the way on. */
export function folio(desk: Desk): string {
  const pages = spreadOf(desk, desk.ui.index).length;
  return pages > 1 ? `стр. ${String(desk.ui.sub + 1)} из ${String(pages)}` : '';
}

/** Where the game is, in a few words: a step of this scene by its number, another scene by its name. */
function gameAt(desk: Desk): string {
  const at = tableAt(desk);
  if (!at) return '';
  const leaf = leafAt(desk, at.index);
  if (at.index === desk.ui.index) return `шаг ${String(at.i + 1)}`;
  if (leaf.kind === 'scene') return `«${pageOf(desk.campaign, leaf)?.title ?? ''}»`;
  if (!('chapter' in leaf)) return '';
  return `${leaf.kind === 'ending' ? 'конец' : 'начало'} вечера`;
}

/**
 * At the head of the right page while another one is played: what is played, and the way back to it. Null
 * where the game itself lies open, and in a book nobody has played.
 */
export function awayLine(desk: Desk): Html | null {
  // A fight goes on under every page of the story: it is one press away, as from the other bookmarks.
  const fight = activeFight(desk.campaign, null);
  if (fight)
    return h`<span>Идёт бой, раунд ${fight.round}</span><button type="button" class="runlink" data-k="to-war" data-act="g-to-war" data-key="${fight.encounter}">${sign('swords')}<span>К бою</span></button>`;
  if (!tableAt(desk) || here(desk) || !played(desk)) return null;
  const [words, back] = playing(desk)
    ? [h`<span>Играем: ${gameAt(desk)}</span>`, 'Вернуться к игре']
    : [
        h`<span class="soft">${justClosed(desk.campaign) ? 'Вечер закончен' : 'Вечер не начат'}</span>`,
        'Где остановились',
      ];
  return h`${words}<button type="button" class="runlink" data-act="g-ribbon">${sign('turn')}<span>${back}</span></button>`;
}
