import type { Campaign } from '../data.ts';
import { h, icon, type Html } from '../html.ts';
import { show } from '../link.ts';
import { newId } from '../remote/hand.ts';
import { relayAvailable, sendTell } from '../remote/relay.ts';
import { tableRoom } from '../remote/room.ts';
import { evening } from '../words.ts';
import { castButton } from './cards.ts';
import { endEvening, takeBackEnd, eveningOn, evenings, journalOf } from './journal.ts';
import type { Leaf } from './leaves.ts';
import { routeChoices, marksOf, togglePlayed } from './path.ts';
import { playedButton } from './path-ui.ts';
import { keepPlace, placeOf } from './place.ts';
import { decisionPreview } from './postcards.ts';
import { forPhones, toldLast, toldStory, toldTonight } from './told.ts';

/**
 * The end of an evening as one press (playtest 2026-12-09, finding 14: the last spread had seven
 * like buttons, the summary for the TV went away with the evening, and the phones never heard it
 * was over). «Закончить вечер» on an evening's last spread lays the ribbon there, marks the
 * evening played, stops the journal and the clock, puts «Итог вечера» on the TV and tells the
 * cards. The spread then says what was done and keeps the summary; the single steps stay under
 * «По отдельности» for a DM who wants one of them alone.
 */
const endingOf = (leaves: readonly Leaf[], chapter: number): number =>
  leaves.findIndex((leaf) => leaf.kind === 'ending' && leaf.chapter === chapter);

/**
 * «Закончить вечер»; true when an evening went on and is over now. `at` is the spread it was
 * pressed on — from the journal's slip there is none, and only the journal and the phones follow.
 */
export function closeEvening(
  campaign: Campaign,
  leaves: readonly Leaf[],
  at: { readonly leaf: Leaf; readonly index: number } | null,
): boolean {
  if (!eveningOn(journalOf(campaign))) return false;
  const ending = at?.leaf.kind === 'ending' ? at.leaf.chapter : null;
  // Marked while the evening still goes on, so the journal says it.
  if (ending !== null && !marksOf(campaign).played.includes(ending)) togglePlayed(campaign, ending);
  if (ending !== null && at) {
    keepPlace(campaign, leaves, 'ribbon', at.index);
    const told = toldTonight(campaign, evenings(journalOf(campaign)).at(-1) ?? []);
    show(campaign.id, told.lines.length ? told : { kind: 'cover' });
  }
  const evening = evenings(journalOf(campaign)).at(-1) ?? [];
  const final = ending !== null && !roadAfter(campaign, ending).next;
  const story = forPhones(toldTonight(campaign, evening), evening, final);
  endEvening(campaign);
  if (relayAvailable())
    void sendTell(tableRoom(campaign.id), {
      v: 1,
      campaign: campaign.id,
      kind: 'evening',
      to: null,
      body: { id: newId(), over: true, story },
    });
  return true;
}

/** «Вернуть вечер»: closed by a slip, it goes on as if the seal had not been pressed. */
export function reopenEvening(campaign: Campaign): boolean {
  const last = evenings(journalOf(campaign)).at(-1) ?? [];
  const at = [...last].reverse().find((line) => line.kind === 'scene');
  const n = at?.leaf?.startsWith('ending:') ? at.chapter : undefined;
  const done = takeBackEnd(
    campaign,
    (line) => line.kind === 'tv' || (line.kind === 'note' && /сыгран$/.test(line.text)),
  );
  if (!done) return false;
  if (n !== undefined && marksOf(campaign).played.includes(n)) togglePlayed(campaign, n);
  if (relayAvailable())
    void sendTell(tableRoom(campaign.id), {
      v: 1,
      campaign: campaign.id,
      kind: 'evening',
      to: null,
      body: { id: newId(), over: false },
    });
  return true;
}

/** The evening before the one that begins, for a phone that did not hear it end. */
export function storyBefore(campaign: Campaign): Record<string, unknown> {
  const before = evenings(journalOf(campaign)).at(-2);
  return before ? { story: forPhones(toldLast(campaign, before), before) } : {};
}

/** Where the story goes after an evening: the next one not played, or a choice between several. */
export function roadAfter(campaign: Campaign, n: number) {
  const chapters = campaign.chapters;
  const at = chapters.findIndex((c) => c.number === n);
  const current = chapters[at];
  const played = marksOf(campaign).played;
  const later = chapters.slice(at + 1);
  const available = (c: Campaign['chapters'][number]) => !played.includes(c.number);
  const next =
    (current?.freeOrder
      ? [...later, ...chapters.slice(0, at)].find(
          (c) => c.freeOrder === current.freeOrder && available(c),
        )
      : undefined) ?? later.find(available);
  const revisit = later[0] && !available(later[0]) ? later[0] : null;
  const routes = routeChoices(campaign, n);
  return {
    at,
    next,
    revisit,
    routes,
    available,
    choose: routes.some((c) => c.number !== n && available(c)),
  };
}

/** The evening that was last played to this chapter's end, when it is over; null otherwise. */
export function endedHere(campaign: Campaign, n: number) {
  const lines = journalOf(campaign);
  const last = evenings(lines).at(-1) ?? [];
  const here = last.some((line) => line.kind === 'scene' && line.chapter === n);
  return here && !eveningOn(lines) && last.at(-1)?.kind === 'end' ? last : null;
}

/** Whether the last evening was played to this chapter's own end, and closed there. */
export const playedOut = (campaign: Campaign, n: number): boolean =>
  endedHere(campaign, n) !== null && marksOf(campaign).played.includes(n);

/** «Закрыть вечер» on an evening's last spread: the one press, or what it did. */
export function closeSection(campaign: Campaign, n: number, leaves: readonly Leaf[]): Html {
  const lines = journalOf(campaign);
  const last = evenings(lines).at(-1) ?? [];
  const on = eveningOn(lines);
  // The evening that was played to this spread, going on or over: its summary stays to be shown.
  const here = last.some((line) => line.kind === 'scene' && line.chapter === n);
  const ended = endedHere(campaign, n) !== null;
  const { at, next: nextChapter, revisit, routes, choose, available } = roadAfter(campaign, n);
  const chapters = campaign.chapters;
  const next = leaves.findIndex(
    (leaf) => leaf.kind === 'chapter' && leaf.chapter === nextChapter?.number,
  );
  const tonight = here ? toldTonight(campaign, last) : null;
  const story = at === chapters.length - 1 && lines.length ? toldStory(campaign, lines) : null;
  const ribbonHere = placeOf(campaign, leaves, 'ribbon') === endingOf(leaves, n);
  const played = marksOf(campaign).played.includes(n);
  const far = relayAvailable();
  const casts = h`${tonight?.lines.length ? castButton(tonight, 'Итог вечера на стол', 'is-wide') : ''}
    ${story?.lines.length ? castButton(story, 'Конец истории на стол', 'is-wide') : ''}
    ${castButton({ kind: 'cover' }, 'Обложка на стол', 'is-wide')}`;
  const apart = h`<button type="button" class="cast is-wide is-quiet" data-act="ribbon">${icon('ribbon')}<span>Положить ленту сюда</span></button>${playedButton(campaign, n)}`;
  const options = choose
    ? h`<section class="route-choice"><h3>Куда дальше?</h3><div class="cast-row">${routes.map((c) => h`<button type="button" class="paper-btn" data-act="go" data-to="${leaves.findIndex((l) => l.kind === 'chapter' && l.chapter === c.number)}">${evening(c.number)} · ${c.title} · ${c.number === n || !available(c) ? 'были' : 'ещё нет'}</button>`)}</div></section>`
    : '';
  const onward = choose
    ? options
    : h`${nextChapter && next >= 0 ? h`<button type="button" class="primary" data-act="go" data-to="${next}">${icon('book')}<span>${evening(nextChapter.number)} · ${nextChapter.title}</span></button>` : ''}
      ${revisit ? h`<button type="button" class="cast is-quiet" data-act="go" data-to="${leaves.findIndex((l) => l.kind === 'chapter' && l.chapter === revisit.number)}">Вернуться · ${evening(revisit.number)} · ${revisit.title}</button>` : ''}`;
  if (on)
    return h`<section class="close-evening" data-state="on"><h3>Закрыть вечер</h3>
      <p>Спросите у стола, что запомнилось, и нажмите один раз: лента ляжет на эту страницу, вечер будет отмечен сыгранным, летопись и часы остановятся, на стол ляжет итог${far ? ', а телефоны игроков скажут «Вечер окончен»' : ''}.</p>
      ${decisionPreview(campaign, last)}<button type="button" class="primary close-press" data-act="evening-end">${icon('check')}<span>Закончить вечер</span></button>
      <details class="dm-note close-apart"><summary>По отдельности</summary><div class="cast-row">${casts}${apart}</div></details>
    </section>`;
  if (ended)
    return h`<section class="close-evening" data-state="ended"><h3>Вечер закончен</h3>
      <ul class="ticks close-done">
        <li>Летопись и часы остановлены: дальше книгу можно читать заранее.</li>
        ${ribbonHere ? h`<li>Лента заложена здесь: в следующий раз книга откроется на этой странице.</li>` : ''}
        ${played ? h`<li>${evening(n)} отмечен сыгранным.</li>` : ''}
        ${far ? h`<li>Телефонам игроков, что были на связи, сказано: «Вечер окончен».</li>` : ''}
      </ul>
      <div class="cast-row">${casts}</div>${decisionPreview(campaign, last)}
      ${onward}
      <details class="dm-note close-apart"><summary>Поправить ленту или отметку</summary><div class="cast-row">${apart}</div></details>
    </section>`;
  return h`<section class="close-evening" data-state="idle"><h3>Закрыть вечер</h3>
    <p class="muted">Вечер сейчас не идёт. Отметить его сыгранным можно и без часов, задним числом.</p>
    <div class="cast-row">${casts}${apart}</div>
    ${onward}
  </section>`;
}
