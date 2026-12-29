import type { Campaign } from '../data.ts';
import { giveName } from '../hero-names.ts';
import { h, icon, must, raw, store, type Html } from '../html.ts';
import { focusIn, pressOf, redraw, type Press } from '../growth/paint.ts';
import {
  lostWords,
  merge,
  part,
  pactStage,
  readRows,
  type Step,
  type Writing,
} from '../growth/rows.ts';
import { keepRows, rowsOf, step } from '../growth/store.ts';
import { MEMO_MAX, pairKey, partnerIn, type GrowthRows } from '../growth/types.ts';
import { PACT_LEAD, faceOf, pactMarkup, pathMarkup, stepsMarkup } from '../growth/view.ts';
import { askingFor, heroState, lastWritten, REFUSED, shortName } from '../growth/words.ts';
import { sendGrowth } from '../remote/growth.ts';
import { missedWords } from '../remote/missed.ts';
import { joinedRoom } from '../remote/room.ts';
import type { HeardTable } from '../remote/table.ts';

/**
 * «Мой путь» and «Уговоры» on the hero's card (ADR 0114): the two paths the book wrote for this
 * hero and the word the hero can give each companion, written down by the player on a paper sheet.
 * The records are this phone's and, when the phone has joined a table, the DM's book holds them
 * too: the card sends its own whole and takes whatever the book has newer. Without the book's
 * file (a card opened by its code alone) there is nothing to draw and nothing is bound.
 */
export interface CardGrowth {
  /** The phone reaches the DM's book. */
  readonly linked: () => void;
  /** Who is at the table, as the book says. */
  readonly party: (heard: HeardTable) => void;
  /** The book's newer records. */
  readonly heard: (body: unknown) => void;
  readonly stop: () => void;
}

interface Host {
  readonly root: HTMLElement;
  readonly campaign: Campaign;
  readonly hero: string;
  readonly level: number;
}

/** The two panels' places; filled by `bindGrowth`, and left out for a book without paths. */
export const growthPlace = (campaign: Campaign, hero: string): Html =>
  campaign.growth?.heroes[hero]
    ? h`<section class="panel growth" aria-label="Мой путь"><p class="growth-news" role="status"></p><div data-growth="path"></div></section>
      <section class="panel growth is-pacts" aria-label="Уговоры"><div data-growth="pacts"></div></section>`
    : raw('');

const NOTHING: CardGrowth = {
  linked: () => undefined,
  party: () => undefined,
  heard: () => undefined,
  stop: () => undefined,
};

/** A book of so few heroes shows them all; a longer one asks who else plays. */
const FEW = 3;
/** The whole path goes to the book again after this long, in case its answer was lost. */
const AGAIN_MS = 120_000;

export function bindGrowth({ root, campaign, hero, level }: Host): CardGrowth {
  const growth = campaign.growth;
  const pathPlace = root.querySelector<HTMLElement>('[data-growth="path"]');
  const pactPlace = root.querySelector<HTMLElement>('[data-growth="pacts"]');
  if (!growth || !pathPlace || !pactPlace) return NOTHING;
  const slot = document.createElement('div');
  slot.className = 'growth-slot';
  root.append(slot);

  const partyKey = `tableparty:${campaign.id}`;
  const pickedKey = `companions:${campaign.id}:${hero}`;
  const others = campaign.heroes
    .map((x) => x.key)
    .filter((key) => key !== hero && growth.pacts[pairKey(hero, key)]);
  const picked = () => store.get<readonly string[]>(pickedKey, []);

  /** Who the hero can give a word to: the table's party, or whom the player named. */
  const companions = (rows: GrowthRows): { readonly with: string[]; readonly known: boolean } => {
    const party = store.get<readonly string[] | null>(partyKey, null);
    const told = party?.includes(hero) === true && joinedRoom(campaign.id) !== null;
    const known = told || others.length <= FEW;
    return {
      known,
      with: others.filter(
        (key) =>
          (told ? party.includes(key) : known || picked().includes(key)) ||
          pactStage(rows.pacts[pairKey(hero, key)]) !== 'ask',
      ),
    };
  };

  const paint = (rows = rowsOf(campaign)) => {
    const look = { campaign, growth, rows, hero };
    const row = rows.heroes[hero];
    redraw(
      pathPlace,
      h`<h2>Мой путь <small>${heroState(row)}</small></h2>${stepsMarkup(row)}${pathMarkup(look)}
        <p class="growth-rule">Уровень и характеристики от пути не меняются. Приём — один раз за приключение, с согласия мастера.</p>`
        .text,
    );
    const table = companions(rows);
    const rest = others.filter((key) => !table.with.includes(key));
    redraw(
      pactPlace,
      h`<h2>Уговоры</h2><p class="growth-lead">${PACT_LEAD}</p>
        ${table.with.map((other) => pactMarkup(look, other))}
        ${
          table.known || rest.length === 0
            ? ''
            : h`<div class="growth-who"><p>${table.with.length ? 'Кто ещё за столом?' : 'Кто играет с вами?'}</p><div>${rest.map(
                (key) =>
                  h`<button type="button" data-g="with" data-with="${key}">${faceOf(campaign, key)}<span>${shortName(campaign, key)}</span></button>`,
              )}</div></div>`
        }`.text,
    );
  };

  /* The paper sheet: one question of the book, and the player's answer. */
  let writing: Writing | null = null;
  let takingBack: { readonly hero: string } | { readonly pair: string } | null = null;
  let opener: Press = { g: undefined, hero, path: undefined, pair: undefined };
  const drafts = new Map<string, string>();
  const draftKey = (what: Writing) => JSON.stringify(what);
  // Words taken back, or outranked by the book's newer record, wait on their sheet.
  const keepDrafts = (before: GrowthRows, after: GrowthRows) => {
    for (const { what, text } of lostWords(before, after)) drafts.set(draftKey(what), text);
  };

  const shown = (html: Html | null) => {
    for (const el of root.querySelectorAll<HTMLElement>(
      ':scope > .player-scroll, :scope > .player-dice',
    ))
      el.inert = html !== null;
    root.classList.toggle('has-sheet', html !== null);
    slot.innerHTML = html
      ? h`<div class="player-sheet-back" data-g="close"></div>${html}`.text
      : '';
  };
  const placeOf = (press: Press) => (press.pair ? pactPlace : pathPlace);
  const close = () => {
    if (!writing && !takingBack) return;
    writing = null;
    takingBack = null;
    shown(null);
    focusIn(placeOf(opener), opener);
  };
  const head = (title: string) =>
    h`<header class="sheet-head"><h2 id="growth-title">${title}</h2><button type="button" class="sheet-x" data-g="close" aria-label="Закрыть">${icon('close')}</button></header>`;

  const write = (what: Writing) => {
    const asking = askingFor(campaign, growth, rowsOf(campaign), what);
    if (!asking) return;
    writing = what;
    shown(h`<form class="player-sheet panel growth-sheet" role="dialog" aria-modal="true" aria-labelledby="growth-title">
      ${head(asking.title)}
      <p class="growth-cue">${asking.cue}</p>
      ${asking.spends ? h`<p class="growth-spend">Сначала согласуйте ход с мастером и сыграйте его: он один на всё приключение.</p>` : ''}
      <label class="sheet-field"><span>${asking.ask}</span><textarea rows="4" maxlength="${MEMO_MAX}" aria-describedby="growth-say">${drafts.get(draftKey(what)) ?? ''}</textarea></label>
      <p class="sheet-warn" id="growth-say" role="status"></p>
      <div class="sheet-actions is-two"><button type="button" class="paper-btn is-quiet" data-g="close">Отмена</button><button type="submit" class="paper-btn is-primary">${asking.save}</button></div>
    </form>`);
    must<HTMLTextAreaElement>(slot, 'textarea').focus();
  };
  const askBack = (what: { readonly hero: string } | { readonly pair: string }) => {
    const words = lastWritten(campaign, growth, rowsOf(campaign), what);
    if (!words) return;
    takingBack = what;
    shown(h`<div class="player-sheet panel growth-sheet" role="dialog" aria-modal="true" aria-labelledby="growth-title">
      ${head('Убрать запись?')}
      <blockquote class="growth-quote">${words}</blockquote>
      <p>Путь вернётся на шаг назад. У мастера запись тоже исчезнет.</p>
      <div class="sheet-actions is-two"><button type="button" class="paper-btn is-quiet" data-g="close">Оставить</button><button type="button" class="paper-btn is-hurt" data-g="back-yes">Убрать</button></div>
    </div>`);
    must<HTMLElement>(slot, '.sheet-actions [data-g="close"]').focus();
  };

  /* The book's copy of the records. */
  let told: string | null = null;
  let sentAt = 0;
  let timer = 0;
  let stopped = false;
  const missed = missedWords();
  const own = () => JSON.stringify(part(rowsOf(campaign), hero));
  const send = () => {
    const room = joinedRoom(campaign.id);
    if (!room || document.visibilityState === 'hidden') return;
    const mine = own();
    sentAt = Date.now();
    void sendGrowth(room, campaign.id, hero, level, rowsOf(campaign)).then((heard) => {
      if (stopped) return;
      if (heard) {
        told = mine;
        missed.over();
        return;
      }
      // A step taken since is on its way already.
      const wait = mine === own() ? missed.next() : null;
      if (wait !== null) soon(wait);
    });
  };
  const soon = (ms: number) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(send, ms);
  };
  // A phone that slept may have missed the book's word: it asks again when the player is back.
  const onVisible = () => {
    if (document.visibilityState === 'visible') told = null;
  };

  const taken = (what: Step): boolean => {
    const before = rowsOf(campaign);
    const refused = step(campaign, what);
    if (refused) {
      const say = slot.querySelector('.sheet-warn');
      if (say) say.textContent = REFUSED[refused];
      slot.querySelector('textarea')?.setAttribute('aria-invalid', 'true');
      return false;
    }
    keepDrafts(before, rowsOf(campaign));
    must(root, '.growth-news').textContent = '';
    paint();
    missed.over();
    soon(400);
    return true;
  };

  const onClick = (event: Event) => {
    const target = (event.target as Element).closest<HTMLElement>('[data-g]');
    if (!target) return;
    const { g, hero: who = hero, path = '', pair = '' } = target.dataset;
    if (g !== 'close' && g !== 'back-yes') opener = pressOf(target);
    if (g === 'close') close();
    else if (g === 'back-yes' && takingBack) {
      const what = takingBack;
      if (taken({ kind: 'back', ...what })) close();
    } else if (g === 'deed') write({ kind: 'deed', hero: who, path });
    else if (g === 'use' || g === 'gift') write({ kind: g, hero: who });
    else if (g === 'pact' || g === 'strain' || g === 'keep' || g === 'duet')
      write({ kind: g, pair });
    else if (g === 'choose') {
      if (taken({ kind: 'choose', hero: who, path })) focusIn(pathPlace, opener);
    } else if (g === 'back') askBack(pair ? { pair } : { hero: who });
    else if (g === 'with') {
      const key = target.dataset['with'] ?? '';
      store.set(pickedKey, [...new Set([...picked(), key])]);
      paint();
      const row = pactPlace.querySelector<HTMLDetailsElement>(
        `[data-pair="${pairKey(hero, key)}"]`,
      );
      if (row) row.open = true;
      row?.querySelector('summary')?.focus();
    }
  };
  const onSubmit = (event: Event) => {
    event.preventDefault();
    if (!writing) return;
    const what = writing;
    const text = must<HTMLTextAreaElement>(slot, 'textarea').value;
    if (!taken({ ...what, text })) {
      must<HTMLTextAreaElement>(slot, 'textarea').focus();
      return;
    }
    drafts.delete(draftKey(what));
    // What was written, and the press that follows it, in view: the page has changed its length.
    if (what.kind === 'deed') opener = { ...opener, g: 'choose' };
    close();
    if (what.kind !== 'deed') return;
    must(root, '.growth-news').textContent = 'Записано. Теперь этот путь можно выбрать.';
    pathPlace
      .querySelector(`[data-g="choose"][data-path="${what.path}"]`)
      ?.closest('.growth-path')
      ?.scrollIntoView({ block: 'nearest' });
  };
  // A sheet closed by a slip of the finger keeps what was written so far.
  const onInput = (event: Event) => {
    if (!writing || !(event.target instanceof HTMLTextAreaElement)) return;
    drafts.set(draftKey(writing), event.target.value);
    must(slot, '.sheet-warn').textContent = '';
    event.target.removeAttribute('aria-invalid');
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') close();
  };
  root.addEventListener('click', onClick);
  slot.addEventListener('submit', onSubmit);
  slot.addEventListener('input', onInput);
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVisible);
  paint();

  return {
    linked: () => {
      if (told !== own() || Date.now() - sentAt > AGAIN_MS) soon(300);
    },
    party: (heard) => {
      for (const one of heard.party) {
        const book = campaign.heroes.find((x) => x.key === one.hero);
        // This hero's own name is the card's business (`card-table.ts`).
        if (book && one.hero !== hero) giveName(campaign.id, one.hero, one.name, book.name);
      }
      store.set(
        partyKey,
        heard.party.map((one) => one.hero),
      );
      paint();
    },
    heard: (body) => {
      const rows = part(readRows(growth, body), hero);
      const before = rowsOf(campaign);
      const now = merge(before, rows);
      keepRows(campaign, now.rows);
      keepDrafts(before, now.rows);
      const [pair] = now.pacts;
      if (now.heroes.length === 0 && !pair) return;
      paint(now.rows);
      must(root, '.growth-news').textContent = pair
        ? `Новая запись в уговоре: ${shortName(campaign, partnerIn(pair, hero))}.`
        : 'Мастер сделал запись в вашем пути.';
    },
    stop: () => {
      stopped = true;
      window.clearTimeout(timer);
      root.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisible);
      slot.remove();
    },
  };
}
