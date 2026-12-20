import type { Campaign } from '../data.ts';
import { deviceWords, readDiary } from '../diary/diary.ts';
import { diaryFile, type DiaryFile } from '../diary/log.ts';
import { h } from '../html.ts';
import { takeDiary } from '../remote/diary-share.ts';
import { relayAvailable, sendTell } from '../remote/relay.ts';
import { tableRoom } from '../remote/room.ts';
import { canKeepByCode, newCode } from '../remote/table-code.ts';

/**
 * «Дневники телефонов» in the journal's slip (offline Stage 1750, ADR 0106): the DM asks every card
 * of the table for its diary; each player agrees on the phone or not; the book counts what came
 * and saves one file — its own diary and the phones' — for the look after the evening.
 */
const WAIT_MS = 3 * 60 * 1000;
const EVERY_MS = 3000;

export const diariesMarkup = (): string =>
  canKeepByCode() && relayAvailable()
    ? h`<section class="journal-diaries" aria-label="Дневники телефонов"><h4>Дневники для разбора</h4>
      <p class="muted">Попросите телефоны игроков прислать их дневники — какие страницы открывались, что нажимали, где был сбой. Каждый игрок соглашается у себя на телефоне.</p>
      <p class="diaries-line" role="status" aria-live="polite"></p>
      <div class="diaries-acts"><button type="button" class="paper-btn" data-diaries="ask">Собрать дневники с телефонов</button>
      <button type="button" class="paper-btn is-quiet" data-diaries="save">Сохранить дневники в файл</button></div></section>`
        .text
    : '';

/** The asking goes on while the slip is closed and opened again: kept for the open book. */
let code: string | null = null;
let timer = 0;
let until = 0;
let said = '';
const got = new Map<string, DiaryFile>();

/** Wires the block inside the slip; returns the function that lets the slip go. */
export function bindDiaries(root: HTMLElement, campaign: Campaign): () => void {
  const heroes = campaign.heroes.map((hero) => ({ key: hero.key, name: hero.name }));
  const line = (text: string) => {
    said = text;
    const at = document.querySelector<HTMLElement>('.journal-diaries .diaries-line');
    if (at) at.textContent = text;
  };
  if (said) line(said);
  const count = () =>
    `Прислали: ${String(got.size)} из ${String(heroes.length)}${
      got.size
        ? ` (${heroes
            .filter((h) => got.has(h.key))
            .map((h) => h.name)
            .join(', ')})`
        : ''
    }.`;
  const poll = async () => {
    if (!code) return;
    for (const hero of heroes) {
      if (got.has(hero.key)) continue;
      const diary = await takeDiary(code, hero.key);
      if (diary) got.set(hero.key, diary);
    }
    const done = got.size === heroes.length || Date.now() > until;
    line(done ? `${count()} Можно сохранить файл.` : `Ждём ответа телефонов… ${count()}`);
    if (!done) timer = window.setTimeout(() => void poll(), EVERY_MS);
  };
  const onClick = (event: MouseEvent) => {
    const act = (event.target as Element).closest<HTMLElement>('[data-diaries]')?.dataset[
      'diaries'
    ];
    if (act === 'ask') {
      window.clearTimeout(timer);
      code = newCode();
      got.clear();
      until = Date.now() + WAIT_MS;
      void sendTell(tableRoom(campaign.id), {
        v: 1,
        campaign: campaign.id,
        kind: 'diary',
        to: null,
        body: { code },
      }).then((heard) => {
        line(
          heard === null
            ? 'Нет связи с телефонами: дневники не собрать.'
            : `Попросили телефоны (${String(heard)} на связи). ${count()}`,
        );
        if (heard !== null) timer = window.setTimeout(() => void poll(), EVERY_MS);
      });
    } else if (act === 'save') {
      const now = new Date();
      const file = {
        kind: 'ltw-table-diaries',
        version: 1,
        saved: now.toISOString(),
        book: campaign.id,
        dm: diaryFile(readDiary(), deviceWords(), now),
        phones: heroes.flatMap((hero) => {
          const diary = got.get(hero.key);
          return diary ? [{ hero: hero.key, name: hero.name, diary }] : [];
        }),
      };
      const link = document.createElement('a');
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(file, null, 1)], { type: 'application/json' }),
      );
      link.download = `дневники-${now.toISOString().slice(0, 10)}.json`;
      link.click();
      window.setTimeout(() => {
        URL.revokeObjectURL(link.href);
      }, 1000);
      line(`Файл сохранён: дневник книги и телефонов — ${String(file.phones.length)}.`);
    }
  };
  root.addEventListener('click', onClick);
  return () => {
    root.removeEventListener('click', onClick);
  };
}
