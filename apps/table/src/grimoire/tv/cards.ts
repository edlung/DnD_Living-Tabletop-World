import type { Campaign, Hero } from '../../data.ts';
import { heroLink, qr } from '../../dm/atlas.ts';
import { h, type Html } from '../../html.ts';
import type { TvView } from '../../link.ts';
import { heroAddress } from '../../native.ts';
import { seatCode } from '../../own-code.ts';
import { classLine } from '../../player/subclass.ts';
import { relayAvailable } from '../../remote/relay.ts';
import { splitRoom, tableRoom, withRoom } from '../../remote/room.ts';
import { storySeat } from '../../story/seat.ts';
import { picture, sign } from '../kit.ts';
import type { Look } from '../look.ts';
import { cx } from '../view.ts';

/**
 * Before the first word the heroes lie on the table as cards. A card not taken shows its code: the
 * player points a phone at it and sits down. When the phone is heard, the card turns its portrait
 * up. Nothing here is new to the table: everyone sees who sits down.
 */
type Seats = Extract<TvView, { kind: 'seats' }>;

/** A book shipped with this site can be opened by its name: a short code is read from a sofa. */
const shipped = (campaign: Campaign): boolean =>
  /(^|\/)packs\//.test(campaign.cover?.src ?? '') && !/^blob:/.test(campaign.cover?.src ?? '');

/**
 * The address a card on the table opens. The hero's own code carries the whole sheet and is large;
 * where the phone can find the book itself its name is enough, unless the table changed something.
 */
export function seatAddress(campaign: Campaign, hero: Hero): string {
  // A hero of the table's own is told in a few words, and the phone makes the sheet itself; a book the
  // phone cannot find needs the whole of it (ADR 0122).
  const brief = campaign.mine
    ? storySeat(campaign, hero)
    : hero.own && shipped(campaign)
      ? seatCode(campaign, hero.own)
      : null;
  const whole = heroLink(campaign, brief ? { ...hero, code: brief } : hero, brief !== null);
  // On a screen of another device the room is the one it was opened with (ADR 0092).
  const room = splitRoom(location.hash).room ?? (relayAvailable() ? tableRoom(campaign.id) : null);
  const changed = hero.code ? whole.includes(`hero-${hero.code}.`) : false;
  if (hero.own || campaign.mine || !shipped(campaign) || changed) return whole;
  const name = `player-${campaign.id}-${hero.key}`;
  return heroAddress(room ? withRoom(name, room) : name);
}

const drawn = new Map<string, Html>();
const code = (link: string, label: string): Html => {
  const have = drawn.get(link) ?? qr(link, label);
  drawn.set(link, have);
  return have;
};

export function seatCards(campaign: Campaign, look: Look, view: Seats): Html {
  // The master may have sat down others than this screen's own store knows of.
  const roster = campaign.roster ?? campaign.heroes;
  const heroes = view.heroes.length
    ? view.heroes.flatMap((key) => roster.find((x) => x.key === key) ?? [])
    : campaign.heroes;
  const here = heroes.filter((hero) => view.ready.includes(hero.key)).length;
  const words = !heroes.length
    ? ''
    : here === heroes.length
      ? 'Все за столом'
      : here
        ? `За столом ${String(here)} из ${String(heroes.length)}`
        : 'Кем вы будете сегодня?';
  return h`<section class="t-seats" data-k="seats" style="--n:${heroes.length}"><header data-k="head"><h1>${words}</h1><p>${here === heroes.length ? 'Мастер вот-вот начнёт.' : 'Есть телефон? Наведите камеру на карту своего героя. Можно играть и без него.'}</p></header>
    <ul>${heroes.map((hero, i) => {
      const ready = view.ready.includes(hero.key);
      return h`<li data-k="${hero.key}" class="${cx(ready && 'is-here')}" style="--i:${i}"><div class="t-card"><div class="t-card-face">${picture(look.face(hero.key), 'who')}<b>${hero.name}</b><small>${classLine(hero.sheet).split(' · ')[0] ?? ''}</small>${code(seatAddress(campaign, hero), `Код героя ${hero.name}`)}</div>
        <div class="t-card-back">${picture(look.portrait(hero.key))}<p><b>${hero.name}</b><small>${sign('candle')}за столом</small></p></div></div></li>`;
    })}</ul></section>`;
}
