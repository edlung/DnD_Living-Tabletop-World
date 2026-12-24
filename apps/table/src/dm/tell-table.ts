import type { Campaign } from '../data.ts';
import { classOnDevice, hasMagic } from '../hero-class.ts';
import { toldOwn } from '../own-code.ts';
import { everOwn } from '../own-heroes.ts';
import { OWN_WORD } from '../player/card-own.ts';
import { relayAvailable, sendTable, sendTell } from '../remote/relay.ts';
import { tableRoom } from '../remote/room.ts';
import { level } from '../sheet.ts';

/**
 * The table's level and the heroes' names from the DM's book to the players' cards (offline Stage
 * 1490, ADR 0091): once when the book opens (it opens again after the DM changes the level, the
 * party or a name), and again a moment after a card says it is there, so a phone opened later
 * follows too. One small message for the whole table; only the web version has the relay.
 */
let timer = 0;

export function tellTable(campaign: Campaign, soon = 400): void {
  const first = campaign.heroes[0];
  if (!relayAvailable() || !first) return;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    void sendTable(tableRoom(campaign.id), {
      v: 1,
      campaign: campaign.id,
      level: level(first.sheet),
      heroes: campaign.heroes.map((hero) => ({ hero: hero.key, name: hero.name })),
    });
    // The heroes' classes as the table chose them, null for one given back its own (offline Stage
    // 1680 carried a class in the QR code; Stage 1730 tells an open phone too). One message for the
    // table, and none while the DM has chosen nothing: the relay counts a home's posts a minute.
    const chosen = campaign.heroes.flatMap((hero) => {
      const own = classOnDevice(campaign.id, hero.key);
      return own ? [[hero.key, own.build] as const] : [];
    });
    if (chosen.length)
      void sendTell(tableRoom(campaign.id), {
        v: 1,
        campaign: campaign.id,
        kind: 'class',
        to: null,
        body: { classes: Object.fromEntries(chosen), magic: hasMagic(campaign) },
      });
    // The table's own heroes: who they are and whose face they have (ADR 0122).
    const own = toldOwn(campaign);
    if (own.length || everOwn(campaign.id))
      void sendTell(tableRoom(campaign.id), {
        v: 1,
        campaign: campaign.id,
        kind: OWN_WORD,
        to: null,
        body: { heroes: own },
      });
  }, soon);
}
