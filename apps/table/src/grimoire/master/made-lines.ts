import type { Campaign, Hero } from '../../data.ts';
import { h, paragraphs, raw, type Html } from '../../html.ts';
import { studioId, studioSheet } from '../../studio/sheets.ts';
import { hush } from '../kit.ts';

/** What the book says of a hero painted for a player (ADR 0126) once they sit at the table: for the master. */

/** On the hero's own page: the story the table knows, and the side of it that only the master does. */
export function madeLines(hero: Hero): Html {
  const id = hero.own ? studioId(hero.own.face) : null;
  const sheet = id ? studioSheet(id) : null;
  if (!sheet?.story) return raw('');
  return h`<details class="made-story" data-k="made-story"><summary>История героя</summary>${paragraphs(sheet.story)}</details>${
    sheet.mine
      ? hush(
          h`<p><b>Связь с книгой.</b> ${sheet.mine.bond}</p><p><b>В первой сцене.</b> ${sheet.mine.arrival}</p>`,
        )
      : ''
  }`;
}

/** Before the first evening: how whoever the book did not know comes to be in its first scene. */
export const arrivals = (campaign: Campaign): readonly { name: string; words: string }[] =>
  campaign.heroes.flatMap((hero) => {
    const id = hero.own ? studioId(hero.own.face) : null;
    const words = id ? studioSheet(id)?.mine?.arrival : undefined;
    return words ? [{ name: hero.name, words }] : [];
  });
