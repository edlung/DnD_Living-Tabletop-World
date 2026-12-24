import { bindFarTv, openFarTv } from '../../dm/tv-remote.ts';
import { showBookOnNativeTv } from '../../link.ts';
import { wordLeft, type Desk } from './desk.ts';
import { openTv } from './gather.ts';
import { bindHere } from './here.ts';

/**
 * Where the table is seen: a second window of this device, a TV of its own over the relay
 * (ADR 0092), this very screen, or the wired screen of LTW DM, which is told of the book at once.
 */
export function bindScreens(
  root: HTMLElement,
  desk: Desk,
  say: (words: string) => void,
): { readonly press: (act: string) => void; readonly stop: () => void } {
  const { campaign } = desk;
  const here = bindHere(root, campaign.id);
  let stopFar = bindFarTv(campaign);
  showBookOnNativeTv(campaign.id);
  const left = wordLeft();
  if (left) say(left);
  return {
    press: (act) => {
      if (act === 'g-tv') openTv(desk, say);
      else if (act === 'g-here') here.open();
      else if (act === 'g-far')
        openFarTv(root, campaign, () => {
          stopFar();
          stopFar = bindFarTv(campaign);
        });
    },
    stop: () => {
      stopFar();
      here.stop();
    },
  };
}
