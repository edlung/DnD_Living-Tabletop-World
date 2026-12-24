import type { Campaign } from '../../data.ts';
import { gridOf } from '../../dm/fight-state.ts';
import { fightOf } from '../../dm/own-fight.ts';
import { h, raw, type Html } from '../../html.ts';
import type { TvView } from '../../link.ts';
import type { Look } from '../look.ts';
import { picture } from '../kit.ts';
import { figureName } from '../../short-names.ts';
import { cx } from '../view.ts';
import { turnedOver, gazes } from '../facing.ts';
import { fallen } from './board.ts';

/**
 * The table without a video card (ADR 0100): a TV whose browser has no WebGL 2 gets the painting for
 * its wall, and in a fight the board from above, the same squares and figures, laid flat.
 */
export function flatBoard(campaign: Campaign, look: Look, view: TvView): Html {
  if (view.kind !== 'fight') return raw('');
  const { fight } = view;
  const encounter = fightOf(campaign, fight.encounter);
  if (!encounter) return raw('');
  const [w, hgt] = gridOf(encounter);
  const to = gazes(
    fight.fighters.filter((f) => !fallen(f)),
    w,
  );
  return h`<div class="t-flat" data-k="flat-${fight.encounter}" style="aspect-ratio:${w}/${hgt};--shape:${(w / hgt).toFixed(3)}">${
    encounter.map ? picture(encounter.map.src, 'ground') : ''
  }${fight.fighters.map((f, i) => {
    const key = f.source ?? f.id;
    const src = look.foe(f.id) ?? look.face(key) ?? f.img;
    return h`<span class="${cx(`side-${f.side}`, i === fight.turn && 'now', fallen(f) && 'down')}" data-k="${f.id}" style="left:${((f.x / w) * 100).toFixed(2)}%;top:${((f.y / hgt) * 100).toFixed(2)}%;width:${(100 / w).toFixed(3)}%;height:${(100 / hgt).toFixed(3)}%">${src ? picture(src, turnedOver(src, to.get(f.id) ?? 0) ? 'turned' : '') : h`<b>${figureName(f.name).slice(0, 1)}</b>`}</span>`;
  })}</div>`;
}
