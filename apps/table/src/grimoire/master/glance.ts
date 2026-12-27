import { thingOf } from '../../data.ts';
import { h, type Html } from '../../html.ts';
import { tvAnswers, type TvView } from '../../link.ts';
import { farOn, farScreens } from '../../dm/tv-remote.ts';
import { fightOf } from '../../dm/own-fight.ts';
import { evening } from '../../words.ts';
import { picture, sign } from '../kit.ts';
import { cx } from '../view.ts';
import { lies } from './casting.ts';
import type { Desk } from './desk.ts';

/** The small table at the foot of a page: what everybody sees now, without looking over at the TV. */
export interface Seen {
  readonly src: string | null;
  readonly name: string;
}

export function seenOf({ campaign, look }: Desk, view: TvView): Seen {
  switch (view.kind) {
    case 'black':
      return { src: null, name: 'Темнота' };
    case 'cover':
      return { src: look.cover(), name: 'Обложка' };
    case 'seats':
      return { src: look.cover(), name: 'Карты героев' };
    case 'title': {
      const chapter = campaign.chapters.find((c) => c.number === view.chapter);
      return {
        src: look.opening(chapter),
        name: evening(view.chapter),
      };
    }
    case 'scene':
      return {
        src: look.plate(view.plate) ?? look.place(view.place),
        name: campaign.places[view.place]?.name ?? 'Сцена',
      };
    case 'portrait': {
      const who =
        campaign.people.find((x) => x.key === view.person) ??
        campaign.heroes.find((x) => x.key === view.person);
      return { src: look.portrait(view.person), name: who?.name ?? 'Портрет' };
    }
    case 'item':
      return {
        src: thingOf(campaign, view.item)?.src ?? null,
        name: thingOf(campaign, view.item)?.name ?? 'Находка',
      };
    case 'map':
      return { src: campaign.worldMap?.src ?? null, name: 'Карта мира' };
    case 'handout':
      return {
        src: null,
        name: campaign.handouts.find((x) => x.key === view.handout)?.title ?? 'Записка',
      };
    case 'told':
      return { src: null, name: view.title };
    case 'fight': {
      const e = fightOf(campaign, view.fight.encounter);
      return { src: e?.map?.src ?? null, name: 'Поле боя' };
    }
  }
}

/** Whether a screen shows the table: a window of this device, or one that answers from afar. */
export const tableSeen = (campaign: string): boolean =>
  tvAnswers(campaign) || (farOn(campaign) && (farScreens() ?? 0) > 0);

export function glance(desk: Desk): Html {
  const { src, name } = seenOf(desk, lies(desk));
  const seen = tableSeen(desk.campaign.id);
  return h`<button type="button" class="${cx('glance', !seen && 'is-shut')}" data-k="glance" data-act="g-tab" data-tab="${seen ? 'table' : 'gather'}" aria-label="${seen ? `На столе: ${name}. Открыть страницу стола` : `Телевизор не открыт. На столе лежало бы: ${name}`}"><span class="glance-glass">${src ? picture(src) : sign('letter')}</span><span class="glance-words"><small>${seen ? 'На столе' : 'Стол не открыт'}</small><b>${name}</b></span></button>`;
}
