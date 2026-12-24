import type { Campaign } from '../data.ts';
import { seatOf, type Phones } from './phones.ts';
import { fieldAgain } from './tell-field.ts';
import type { Tray } from './tray.ts';
import type { Leaf } from './leaves.ts';
import { heroCopies } from './hero-copies.ts';
import { listenRoom } from '../remote/relay.ts';
import { tableRoom } from '../remote/room.ts';
import { acceptRoll, fightHeard, fightStatus, figureLed } from './fight-heard.ts';
import {
  matchesRequest,
  requests,
  refreshRequests,
  markRequests,
  resolveRequest,
} from './roll-requests.ts';
import { checkAt, heardRoll } from './heard-roll.ts';
export function noteOrigin(
  target: HTMLElement,
  dm: HTMLElement,
  index: number,
  origin: Leaf,
): void {
  target.dataset['origin'] = String(index);
  target.dataset['scene'] =
    origin.kind === 'scene'
      ? `${origin.chapter}.${origin.page + 1} · ${dm.querySelector('.scene-title')?.textContent ?? 'Сцена'}`
      : 'Спасбросок в бою';
}
export function bindRolls(
  dm: HTMLElement,
  campaign: Campaign,
  phones: Phones,
  tray: Tray,
  toast: (text: string) => void,
  redrawFight: (where?: 'slip') => void,
  here: () => { index: number; leaf: Leaf },
  growth: (said: unknown) => boolean,
): () => void {
  refreshRequests(dm, campaign);
  return listenRoom(tableRoom(campaign.id), campaign.id, {
    roll: (heard) => {
      const lines = requests(campaign.id);
      const req = heard.askId ? resolveRequest(lines, heard) : null;
      if (heard.askId && (!req || !campaign.heroes.some((x) => x.key === heard.hero))) return;
      if (!acceptRoll(campaign, heard, toast)) return;
      if (fightHeard(campaign, heard)) redrawFight('slip');
      if (heard.askId && heard.hero) {
        markRequests(campaign.id, heard.hero, [heard.askId], 'answered', heard.result.total);
        refreshRequests(dm, campaign);
      }
      // Older phones have no ID. Never infer a new DC while an unanswered request may still match.
      const pending = lines.some((x) => matchesRequest(x, heard));
      const check = req?.check ?? (pending ? null : checkAt(campaign, here().leaf));
      toast(heardRoll(tray, heard, check, req && req.page !== here().index ? req.scene : ''));
    },
    status: {
      heroes: campaign.heroes.map((hero) => hero.key),
      take: (status, device) => {
        const opened = seatOf(campaign.id, status.hero) === 0;
        phones.heard(status.hero, device);
        if (opened) fieldAgain();
        if (status.asks?.length || status.skipped?.length || status.autoFailed?.length) {
          markRequests(campaign.id, status.hero, status.asks ?? [], 'seen');
          markRequests(campaign.id, status.hero, status.skipped ?? [], 'skipped');
          markRequests(campaign.id, status.hero, status.autoFailed ?? [], 'autoFailed');
          refreshRequests(dm, campaign);
          redrawFight();
        }
        if (fightStatus(campaign, status, toast)) redrawFight();
      },
    },
    move: {
      heroes: campaign.heroes.map((hero) => hero.key),
      take: (move) => {
        if (figureLed(campaign, move)) redrawFight();
      },
    },
    link: phones.link,
    pause: phones.pause,
    kept: { ...heroCopies(campaign), growth },
  });
}
