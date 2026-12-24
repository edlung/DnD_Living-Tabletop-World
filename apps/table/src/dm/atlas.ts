import qrcode from 'qrcode-generator';

import type { Campaign, Hero } from '../data.ts';
import { esc, raw, type Html } from '../html.ts';
import { level } from '../sheet.ts';
import { heroAddress } from '../native.ts';
import { buildToLink, chosenBuild, hasMagic } from '../hero-class.ts';
import { groupOf } from '../groups.ts';
import { nameToLink } from '../hero-names.ts';
import { relayAvailable } from '../remote/relay.ts';
import { tableRoom, withRoom } from '../remote/room.ts';
import { storyPart } from '../story/seat.ts';

/**
 * The address a player's phone opens: this app with the hero's whole sheet in it (offline Stage
 * 1260), so the phone needs neither a network nor the book. A pack made before the codes opens the
 * hero by name in the phone's own copy of the book.
 */
/** `brief`: the code is one of the short ones of the TV's cards, which name the story themselves. */
export function heroLink(campaign: Campaign, hero: Hero, brief = false): string {
  // The code carries the campaign's sheet; a table that has levelled up adds its level (`.5`).
  const at = level(hero.sheet);
  // A name the table gave rides after the level (`.3.<name>`, offline Stage 1490).
  const named = hero.bookName !== undefined && hero.bookName !== hero.name;
  // Last, the book's group of players (`.3.<name>.2`, offline Stage 1600): an empty part is skipped.
  const group = groupOf(campaign.id);
  // Last of all, the class the table chose (`.3..2.bard-minstrel`, offline Stage 1680).
  const build = chosenBuild(campaign.id, hero.key);
  const parts = [
    named || at > (hero.baseLevel ?? at) ? String(at) : '',
    named ? nameToLink(hero.name) : '',
    group ? String(group) : '',
    build ? buildToLink(build, hasMagic(campaign)) : '',
    // A story of the master's own (ADR 0124): the code is of the campaign its heroes are from.
    campaign.mine && !hero.own && !brief ? storyPart(campaign) : '',
  ];
  while (parts.length && !parts[parts.length - 1]) parts.pop();
  const suffix = hero.code ? parts.map((part) => `.${part}`).join('') : '';
  const fragment = hero.code ? `hero-${hero.code}${suffix}` : `player-${campaign.id}-${hero.key}`;
  // The table's room rides along (ADR 0077): the card sends its rolls to this book's TV.
  return heroAddress(relayAvailable() ? withRoom(fragment, tableRoom(campaign.id)) : fragment);
}

export function qr(text: string, label: string): Html {
  // A sheet makes a long code: the lowest error correction keeps its squares large enough.
  const code = qrcode(0, text.length > 600 ? 'L' : 'M');
  code.addData(text, 'Byte');
  code.make();
  const count = code.getModuleCount();
  const quiet = 4;
  let path = '';
  for (let row = 0; row < count; row += 1) {
    for (let column = 0; column < count; column += 1) {
      if (code.isDark(row, column))
        path += `M${String(column + quiet)} ${String(row + quiet)}h1v1h-1z`;
    }
  }
  const size = count + 2 * quiet;
  return raw(
    `<svg class="qr" viewBox="0 0 ${String(size)} ${String(size)}" role="img" aria-label="${esc(label)}" data-link="${esc(text)}" shape-rendering="crispEdges"><rect width="${String(size)}" height="${String(size)}" fill="#fff"/><path d="${path}" fill="#111"/></svg>`,
  );
}
