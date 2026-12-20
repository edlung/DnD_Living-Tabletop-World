import type { Campaign } from '../data.ts';
import { evenings, journalOf, spoken, type JournalLine } from '../dm/journal.ts';
import { toldStory, toldTonight } from '../dm/told.ts';
import { h, type Html } from '../html.ts';

/**
 * «Хроника» on paper (offline Stage 1610): the table's evenings as the table itself saw them — the
 * date, how long it sat, the scenes, the fights, the dice — and the whole story's count under
 * them. The same words the TV is told (`dm/told.ts`), so the DM's notes and the fallen are not in
 * it: the sheet is the table's keepsake.
 */
const day = (at: number): string =>
  new Date(at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });

/** How many evenings the chronicle would print. */
export const chronicleEvenings = (campaign: Campaign): number =>
  evenings(journalOf(campaign)).length;

function eveningBlock(campaign: Campaign, evening: readonly JournalLine[], n: number): Html {
  const told = toldTonight(campaign, evening);
  const first = evening[0]?.at ?? 0;
  const last = evening[evening.length - 1]?.at ?? first;
  return h`<article class="chronicle-evening">
    <h3><span>Встреча ${n} · ${day(first)}</span><small>${spoken((last - first) / 60_000)}</small></h3>
    <p class="chronicle-where">${told.title}</p>
    <ul>${told.lines
      .filter((line) => !line.startsWith('За столом'))
      .map((line) => {
        const at = line.indexOf(': ');
        return at < 0
          ? h`<li>${line}</li>`
          : h`<li><b>${line.slice(0, at)}.</b>${line.slice(at + 1)}</li>`;
      })}</ul>
  </article>`;
}

export function chroniclePage(campaign: Campaign): Html {
  const lines = journalOf(campaign);
  const all = evenings(lines);
  const story = toldStory(campaign, lines);
  return h`<section class="print-page chronicle" aria-label="Хроника">
    <header class="ps-head is-plain"><div class="ps-title"><span class="ps-eyebrow">${campaign.title}</span><h2>Хроника</h2>
      <p>${story.lines.filter((line) => !line.startsWith('Герои')).join(' · ')}</p>
      <p>${story.lines.find((line) => line.startsWith('Герои')) ?? ''}</p></div></header>
    ${all.map((evening, index) => eveningBlock(campaign, evening, index + 1))}
  </section>`;
}
