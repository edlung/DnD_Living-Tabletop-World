import { thingOf, type Campaign } from '../../data.ts';
import { CONDITIONS } from '../../fight/conditions.ts';
import { handoutPages } from '../../handout-pages.ts';
import { h, paragraphs, raw, type Html } from '../../html.ts';
import type { CheckCall, FightState, TvView } from '../../link.ts';
import type { RollResult } from '../../roll.ts';
import { classLine } from '../../player/subclass.ts';
import { evening } from '../../words.ts';
import type { Look } from '../look.ts';
import { picture } from '../kit.ts';
import { figureName } from '../../short-names.ts';
import { cx } from '../view.ts';
import { fallen } from './board.ts';
import { seatCards } from './cards.ts';
import { toldLeaf } from './leaf.ts';

/** The words on the table: slips of old paper, names over a painting, the order of a fight. */
export interface Thrown {
  readonly result: RollResult;
  readonly who: string;
  readonly title: string;
}

export const slip = (big: string, small: string, key: string, extra = ''): Html =>
  h`<div class="${cx('slip', extra)}" data-k="${key}"><h2>${big}</h2>${small ? h`<p>${small}</p>` : ''}</div>`;
const name = (small: string, big: string, key: string): Html =>
  h`<div class="t-title low" data-k="${key}">${small ? h`<p>${small}</p>` : ''}<h1>${big}</h1></div>`;

/** Whole, hurt or down: all the table ever learns of anyone's hit points. */
const shape = (hp: number | null): string =>
  hp === null ? '' : hp <= 0 ? 'без сил' : hp === 1 ? 'раны' : '';

/** What ails a figure, for as long as it lasts: two words at most, the rest is counted. */
function ails({ conditions = [] }: FightState['fighters'][number]): string {
  const names = conditions.map((c) => CONDITIONS[c.id].name);
  return names.length > 2
    ? `${names.slice(0, 2).join(', ')} +${String(names.length - 2)}`
    : names.join(', ');
}

export function order(campaign: Campaign, look: Look, fight: FightState): Html {
  return h`<ol class="tents" data-k="tents" aria-label="Кто за кем ходит">${fight.fighters.map(
    (f, i) => {
      const key = f.source ?? f.id;
      const known = campaign.heroes.some((x) => x.key === key) || !look.foe(f.id);
      const src = known ? (look.face(key) ?? f.img) : look.foe(f.id);
      return h`<li data-k="${f.id}" class="${cx(`side-${f.side}`, i === fight.turn && 'now', fallen(f) && 'down')}">${
        src ? picture(src) : h`<span class="veil">${f.name.slice(0, 1)}</span>`
      }<b>${figureName(f.name)}</b>${shape(f.hp) ? h`<small>${shape(f.hp)}</small>` : ''}${ails(f) ? h`<small class="ail">${ails(f)}</small>` : ''}</li>`;
    },
  )}</ol>`;
}

function rollSlip(thrown: Thrown): Html {
  const { result } = thrown;
  const mark = result.natural === 'twenty' ? 'good' : result.natural === 'one' ? 'bad' : '';
  const kept = result.dice.filter((die) => !die.dropped).map((die) => String(die.value));
  // How the sum was made: what lies on the wood, and what the hero adds to it.
  const sum =
    result.modifier && kept.length < 7
      ? `${kept.join(' + ')} ${result.modifier < 0 ? '−' : '+'} ${String(Math.abs(result.modifier))}`
      : '';
  return h`<div class="${cx('slip', 'num', mark)}" data-k="roll-${result.id}"><h2>${result.total}</h2>${sum ? h`<span class="sum-of">${sum}</span>` : ''}<p>${thrown.who}: ${thrown.title}</p></div>`;
}

export function tableWords(
  campaign: Campaign,
  look: Look,
  view: TvView,
  o: {
    readonly call: CheckCall | null;
    readonly thrown: Thrown | null;
    /** The place's name lies over the painting while it fills the glass. */
    readonly named: boolean;
    readonly seq: number;
  },
): Html {
  const said = o.thrown
    ? rollSlip(o.thrown)
    : o.call
      ? slip(o.call.title, o.call.detail, `call-${String(o.seq)}`)
      : null;
  switch (view.kind) {
    case 'black':
      return raw('');
    case 'cover':
      return said ?? name(campaign.world.worldName ?? '', campaign.title, 'cover');
    case 'seats':
      return seatCards(campaign, look, view);
    case 'title': {
      const chapter = campaign.chapters.find((c) => c.number === view.chapter);
      return said ?? name(evening(view.chapter), chapter?.title ?? '', `title-${view.chapter}`);
    }
    case 'scene':
      if (said) return said;
      return o.named
        ? name(campaign.title, campaign.places[view.place]?.name ?? '', `place-${view.place}`)
        : raw('');
    case 'portrait': {
      const hero = campaign.heroes.find((x) => x.key === view.person);
      const person = campaign.people.find((x) => x.key === view.person);
      return (
        said ??
        slip(
          hero?.name ?? person?.name ?? '',
          hero ? classLine(hero.sheet) : '',
          `who-${view.person}`,
          'who',
        )
      );
    }
    case 'item': {
      const thing = thingOf(campaign, view.item);
      // A find's name is the master's word for it and may say what it means: the table only looks.
      return (
        said ?? (thing?.find ? raw('') : slip(thing?.name ?? '', 'Находка', `item-${view.item}`))
      );
    }
    case 'map':
      return said ?? raw('');
    case 'handout': {
      const handout = campaign.handouts.find((x) => x.key === view.handout);
      const pages = handoutPages(handout?.text);
      const page = Math.min(view.page ?? 0, pages.length - 1);
      return h`<article class="t-letter" data-k="letter-${view.handout}-${page}"><h2>${handout?.title ?? ''}</h2><div class="t-letter-text">${paragraphs(pages[page])}</div>${
        pages.length > 1 ? h`<p class="t-letter-page">${page + 1} / ${pages.length}</p>` : ''
      }</article>${said ?? ''}`;
    }
    case 'told':
      return h`${toldLeaf(campaign, look, view)}${said ?? ''}`;
    case 'fight': {
      const now = view.fight.fighters[view.fight.turn];
      return h`${order(campaign, look, view.fight)}${
        said ??
        slip(
          view.fight.event ?? (now ? `Ходит ${figureName(now.name)}` : ''),
          view.fight.event && now
            ? `Раунд ${String(view.fight.round)}, ходит ${figureName(now.name)}`
            : `Раунд ${String(view.fight.round)}`,
          `turn-${view.fight.round}-${view.fight.turn}-${view.fight.event ?? ''}`,
          view.fight.event ? 'tale' : '',
        )
      }`;
    }
  }
}
