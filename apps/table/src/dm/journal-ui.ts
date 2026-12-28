import type { Campaign } from '../data.ts';
import { h, icon, must, raw, store, type Html } from '../html.ts';
import { rehearsing, setRehearsal } from './rehearsal.ts';
import { sendTell, relayAvailable } from '../remote/relay.ts';
import { tableRoom } from '../remote/room.ts';
import { newId } from '../remote/hand.ts';
import { onRoll, onState } from '../link.ts';
import { onUpdated, UPDATED_WORDS } from '../offline.ts';
import { takeCopy } from '../packs/state-copies.ts';
import { viewLabel } from '../tv/views.ts';
import { castButton } from './cards.ts';
import { leafKey, whereOf } from './find.ts';
import {
  chapterStart,
  dropEvening,
  eveningOn,
  evenings,
  journalOf,
  lastEvening,
  onEveningBegin,
  spoken,
  summarize,
  write,
  type EveningSummary,
} from './journal.ts';
import type { Leaf } from './leaves.ts';
import { decisionPreview } from './postcards.ts';
import { closeEvening, storyBefore } from './evening-close.ts';
import { afterEvening } from './evening-save.ts';
import { bindDiaries, diariesMarkup } from './diaries-ui.ts';
import { paceOf, type Pace } from './pace.ts';
import { toldLast, toldTonight, type Told } from './told.ts';
import type { Toast } from './toast.ts';

/**
 * The evening's log in the DM's book (offline Stage 1380, ADR 0082): it listens to what the book
 * does (the spreads of the story opened, the TV, the rolls on the table), tells «в прошлый раз» when
 * a book is opened on a new evening, shows the log on a slip (the «Журнал» bookmark), and gives a
 * scene's spread its pace line. Since offline Stage 1530 (ADR 0093) an evening is begun and ended:
 * the story's spreads say «Вечер не начат» with «Начать вечер» while the DM reads ahead, the slip
 * ends the evening going on and takes out an evening that was only a try of the book.
 */
const when = (at: number): string =>
  new Date(at).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
const time = (at: number): string =>
  new Date(at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

function lastTimeMarkup(
  last: EveningSummary,
  leaves: readonly Leaf[],
  /** The same evening as the table may hear it (offline Stage 1610). */
  forTable: Told | null,
): Html {
  const stop = last.stopped ? leaves.findIndex((l) => leafKey(l) === last.stopped?.leaf) : -1;
  return h`<section class="last-time" aria-label="В прошлый раз">
    <h4>В прошлый раз <small>${when(last.start)} · ${spoken(last.minutes)}</small></h4>
    <ul>
      ${last.stopped ? h`<li><b>Остановились:</b> ${last.stopped.text}</li>` : ''}
      ${last.scenes.length ? h`<li><b>Сцены:</b> ${last.scenes.slice(-6).join(' → ')}</li>` : ''}
      ${last.fights.length ? h`<li><b>Бои:</b> ${last.fights.join('; ')}</li>` : ''}
      ${last.notes.length ? h`<li><b>Заметки:</b> ${last.notes.join('; ')}</li>` : ''}
      <li><b>На столе:</b> показано — ${last.shown}, бросков — ${last.rolls}</li>
    </ul>
    <div class="last-time-acts">
      ${stop >= 0 ? h`<button type="button" class="paper-btn is-primary" data-act="go" data-to="${stop}">Открыть, где остановились</button>` : ''}
      ${forTable?.lines.length ? castButton(forTable, 'Напомнить столу', 'is-wide') : ''}
    </div>
    ${forTable?.lines.length ? h`<p class="muted told-hint">На телевизор уйдут сцены и бои прошлого вечера. Заметки остаются у вас.</p>` : ''}
  </section>`;
}

function openJournal(
  dm: HTMLElement,
  campaign: Campaign,
  leaves: readonly Leaf[],
  opener: HTMLElement | null,
  /** The book draws its page again: the log changed under it. */
  changed: () => void = () => undefined,
  /** The book's word in a toast (offline Stage 1740: the evening's end saves the table). */
  toast: (text: string, action?: { label: string; run: () => void }) => void = () => undefined,
): void {
  dm.querySelector('.journal-slip')?.closest('.book-overlay')?.remove();
  // The slip takes the notices' place: «Вечер начат» under its header could not be pressed, and
  // the slip itself ends an evening and takes one out.
  for (const notice of dm.querySelectorAll('.toasts .toast')) notice.remove();
  const lines = journalOf(campaign);
  const all = evenings(lines).reverse();
  const last = lastEvening(lines);
  const on = eveningOn(lines);
  // The evening «в прошлый раз» tells of, and the one going on, as the table may hear them.
  const before = last
    ? evenings(lines).find((evening) => evening[0]?.at === last.start)
    : undefined;
  const tonight = on ? toldTonight(campaign, evenings(lines).at(-1) ?? []) : null;
  const layer = document.createElement('div');
  layer.className = 'book-overlay';
  layer.innerHTML =
    h`<div class="book-slip journal-slip" role="dialog" aria-modal="true" aria-labelledby="journal-title">
    <header class="slip-top"><h3 id="journal-title">Летопись вечеров</h3>
      <button type="button" class="slip-x" data-journal="close" aria-label="Закрыть">${icon('close')}</button></header>
    <div class="journal-body">
      ${on ? h`<p class="journal-now"><span>Вечер идёт: книга пишет летопись и считает время.</span>${tonight?.lines.length ? castButton(tonight, 'Итог вечера на стол', 'is-wide') : ''}<button type="button" class="paper-btn" data-journal="end">Закончить вечер</button></p>` : ''}
      ${last ? lastTimeMarkup(last, leaves, before ? toldLast(campaign, before) : null) : ''}
      ${on ? decisionPreview(campaign, evenings(lines).at(-1) ?? []) : ''}
      ${before ? decisionPreview(campaign, before) : ''}
      ${all.length === 0 ? h`<p class="muted">Летопись пуста. Начните вечер — книга сама запишет открытые сцены, показанное на столе, броски на столе, бои и заметки. Пока вечер не начат, книгу можно читать заранее: в летопись это не попадёт.</p>` : ''}
      ${all.map((evening, i) => {
        const s = summarize(evening);
        return h`<details class="journal-evening" ${i === 0 ? 'open' : ''}>
          <summary>${icon('right')}<span><b>${when(s.start)}</b> · ${spoken(s.minutes)} · строк: ${evening.length}</span></summary>
          <ol>${evening.map((line) => h`<li data-kind="${line.kind}"><time>${time(line.at)}</time><span>${line.text}</span></li>`)}</ol>
          <p class="journal-drop"><button type="button" class="paper-btn is-quiet" data-journal="drop" data-start="${s.start}">Это была не игра — стереть вечер</button></p>
        </details>`;
      })}
      ${raw(diariesMarkup())}
    </div>
    <p class="note-hint">Летопись видите только вы. Она хранится в этой книге на устройстве и попадает в файл состояния.</p>
  </div>`.text;
  const offDiaries = bindDiaries(layer, campaign);
  const close = (refocus = true) => {
    offDiaries();
    layer.remove();
    window.removeEventListener('keydown', onKey, true);
    if (refocus && opener?.isConnected) opener.focus();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    close();
  };
  layer.addEventListener('click', (event) => {
    const target = event.target as Element;
    if (target.closest('[data-act="go"], [data-act="cast"]')) {
      // The book's own press turns to the page or shows the words on the TV; the slip goes after it.
      window.setTimeout(() => {
        close(false);
      }, 0);
      return;
    }
    if (target.closest('[data-journal="end"]')) {
      if (closeEvening(campaign, leaves, null)) afterEvening(toast);
      close(false);
      changed();
      openJournal(dm, campaign, leaves, opener, changed, toast);
      return;
    }
    const drop = target.closest<HTMLElement>('[data-journal="drop"]');
    if (drop) {
      // The first press asks, the second takes the evening out.
      if (drop.dataset['armed'] !== 'true') {
        drop.dataset['armed'] = 'true';
        drop.textContent = 'Нажмите ещё раз — записи этого вечера сотрутся';
        return;
      }
      dropEvening(campaign, Number(drop.dataset['start']));
      close(false);
      changed();
      openJournal(dm, campaign, leaves, opener, changed, toast);
      return;
    }
    if (target === layer || target.closest('[data-journal="close"]')) close();
  });
  window.addEventListener('keydown', onKey, true);
  dm.append(layer);
  must<HTMLElement>(layer, '.slip-x').focus();
}

/** Minutes the plan gives the scenes before `page` of a chapter. */
const plannedFrom = (campaign: Campaign, chapter: number, page: number): number =>
  campaign.chapters
    .find((c) => c.number === chapter)
    ?.pages.slice(0, page)
    .reduce((sum, p) => sum + (p.minutes ?? 0), 0) ?? 0;

/**
 * Where the count of this chapter's evening begins: «С этой минуты», else the first scene of the
 * chapter this evening, taken as on time (a table that goes on from the middle of a chapter is not
 * «ahead»).
 */
function startOf(campaign: Campaign, chapter: number, now: number): number | null {
  const kept = store.get<{ chapter: number; at: number } | null>(`pace:${campaign.id}`, null);
  if (kept && kept.chapter === chapter && now - kept.at < 12 * 60 * 60 * 1000) return kept.at;
  const begun = chapterStart(journalOf(campaign), chapter, now);
  return begun ? begun.at - plannedFrom(campaign, chapter, begun.page) * 60_000 : null;
}

/** How the evening that goes on stands at a scene against the book's plan; null where it cannot be said. */
export function paceAt(campaign: Campaign, leaf: Leaf, now = Date.now()): Pace | null {
  if (leaf.kind !== 'scene' || !eveningOn(journalOf(campaign))) return null;
  const chapter = campaign.chapters.find((c) => c.number === leaf.chapter);
  const started = startOf(campaign, leaf.chapter, now);
  return chapter && started !== null ? paceOf(chapter, leaf.page, started, now) : null;
}

/** So long the way back from an evening begun or closed stands in a notice. */
export const WAY_BACK_MS = 20_000;

export interface BookJournal {
  /**
   * The table is at this spread of the story: written while an evening goes on, once until the table is
   * somewhere else. Before the evening it is what lies open, and becomes its first line. Pages the
   * master only leafs through are not told here: the leaf of the evening is shown to the players.
   */
  readonly visit: (leaf: Leaf) => void;
  /**
   * The book's presses: «С этой минуты» (`pace-reset`: the count begins so that this scene is on
   * time), «Начать вечер» (`evening-start`), «Закончить вечер» (`evening-end`).
   */
  readonly press: (act: string, leaf: Leaf, index: number) => void;
  /** The «Журнал» slip. */
  readonly open: (opener: HTMLElement | null) => void;
  readonly stop: () => void;
}

export function bindJournal(
  dm: HTMLElement,
  campaign: Campaign,
  leaves: readonly Leaf[],
  toast: Toast,
  /** The book draws its page again (an evening ended or taken out under it). */
  redraw: () => void,
  {
    remind = true,
  }: { /** A book that offers it on a page says nothing. */ readonly remind?: boolean } = {},
): BookJournal {
  const open = (opener: HTMLElement | null) => {
    openJournal(dm, campaign, leaves, opener, redraw, toast);
  };
  // «В прошлый раз» when the book opens on a new evening.
  const lines = journalOf(campaign);
  const lastAt = lines[lines.length - 1]?.at;
  const last = lastEvening(lines);
  if (remind && last && lastAt !== undefined && !eveningOn(lines))
    toast(
      `Прошлый вечер за столом — ${when(last.start)}${last.stopped ? `, остановились: ${last.stopped.text}` : ''}.`,
      {
        label: 'В прошлый раз',
        run: () => {
          open(null);
        },
      },
    );
  // A newer version of the table took this page's place (offline Stage 1540): said once.
  const offUpdated = onUpdated(() => {
    toast(UPDATED_WORDS, {
      label: 'Открыть заново',
      run: () => {
        location.reload();
      },
    });
  });
  const offState = onState(campaign.id, (state) => {
    if (state.campaign !== campaign.id || rehearsing(campaign.id)) return;
    if (state.view.kind === 'cover' || state.view.kind === 'black') return;
    // The heroes' cards wait for the players before the first word.
    if (state.view.kind === 'seats') return;
    // Nothing that is shown begins an evening (2026-12-28: «Представить столу», pressed by a slip while
    // the evening was prepared, began one): the master begins it by its own seal, or with a fight.
    write(campaign, 'tv', `На столе: ${viewLabel(campaign, state.view)}`, { begins: false });
  });
  const offRoll = onRoll(campaign.id, (roll) => {
    const who = roll.who ? `${roll.who}: ` : '';
    const what = roll.title ?? roll.result.label;
    // A twenty on the die is a moment the table will want to hear of again (`told.ts`).
    const bright =
      roll.result.natural === 'twenty'
        ? { bright: `${roll.who ? `${roll.who} — ` : ''}двадцатка на кости (${what})` }
        : {};
    write(campaign, 'roll', `${who}${what} — ${String(roll.result.total)}`, bright);
  });
  // An evening begun — by «Начать вечер» or by the table's first act — says so, with a way back
  // for a DM who was only trying the book.
  const offBegin = onEveningBegin((begun) => {
    if (begun.id !== campaign.id) return;
    setRehearsal(campaign.id, false);
    if (relayAvailable())
      void sendTell(tableRoom(campaign.id), {
        v: 1,
        campaign: campaign.id,
        kind: 'evening',
        to: null,
        body: { id: newId(), over: false, ...storyBefore(campaign) },
      });
    // The table as it was before the evening stays among the device's copies (offline Stage 1540).
    void takeCopy('evening');
    const start = evenings(journalOf(campaign)).at(-1)?.[0]?.at;
    toast(
      'Вечер начат: книга пишет летопись и считает время.',
      {
        label: 'Это проба',
        run: () => {
          if (start !== undefined) dropEvening(campaign, start);
          redraw();
        },
      },
      WAY_BACK_MS,
    );
  });
  const story = (leaf: Leaf): number | null =>
    leaf.kind === 'chapter' || leaf.kind === 'scene' || leaf.kind === 'ending'
      ? leaf.chapter
      : null;
  const scene = (leaf: Leaf, chapter: number, begins: boolean) =>
    write(campaign, 'scene', whereOf(campaign, leaf), { leaf: leafKey(leaf), chapter, begins });
  return {
    open,
    visit: (leaf) => {
      const chapter = story(leaf);
      if (chapter === null) return;
      const lines = journalOf(campaign);
      const tonight = eveningOn(lines) ? (evenings(lines).at(-1) ?? []) : [];
      const last = [...tonight].reverse().find((line) => line.kind === 'scene');
      if (last?.leaf !== leafKey(leaf)) scene(leaf, chapter, false);
    },
    press: (act, leaf, index) => {
      if (act === 'evening-end') {
        // The table saved to the server by itself where it has a code (offline Stage 1740).
        if (closeEvening(campaign, leaves, { leaf, index })) afterEvening(toast);
        return;
      }
      const chapter = story(leaf);
      if (act === 'evening-start' && chapter !== null) scene(leaf, chapter, true);
      if (act !== 'pace-reset' || leaf.kind !== 'scene') return;
      const from = plannedFrom(campaign, leaf.chapter, leaf.page);
      store.set(`pace:${campaign.id}`, { chapter: leaf.chapter, at: Date.now() - from * 60_000 });
    },
    stop: () => {
      offState();
      offRoll();
      offBegin();
      offUpdated();
    },
  };
}
