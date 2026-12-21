import type { Chapter } from '../data.ts';
import { h } from '../html.ts';
import { spoken } from './journal.ts';

/**
 * The evening's pace (offline Stage 1380, ADR 0082): the scenes' minutes from the book against the
 * time since the table began this evening's chapter. A scene is «on time» while the clock is inside
 * its planned stretch, give or take five minutes. Nothing when the book gives no minutes or the
 * chapter has not begun in this evening.
 */
export interface Pace {
  readonly elapsed: number;
  readonly total: number;
  /** The planned stretch of the scene open now, in minutes from the start. */
  readonly from: number;
  readonly to: number;
  /** Minutes behind (positive) or ahead (negative) of the plan; 0 on time. */
  readonly off: number;
}

const SLACK = 5;

export function paceOf(
  chapter: Chapter,
  page: number,
  startedAt: number,
  now: number,
): Pace | null {
  const minutes = chapter.pages.map((p) => p.minutes ?? 0);
  const total = minutes.reduce((sum, m) => sum + m, 0);
  if (total === 0 || page < 0 || page >= minutes.length) return null;
  const from = minutes.slice(0, page).reduce((sum, m) => sum + m, 0);
  const to = from + (minutes[page] ?? 0);
  const elapsed = Math.max(0, Math.round((now - startedAt) / 60_000));
  const off = elapsed > to + SLACK ? elapsed - to : elapsed < from - SLACK ? elapsed - from : 0;
  return { elapsed, total, from, to, off };
}

/** The line at the top of a scene's left page, with «С этой минуты» to begin the count again. */
export function paceMarkup(pace: Pace | null, duration?: string): string {
  if (!pace) return '';
  const state =
    pace.off > 0
      ? `отстаёте на ${spoken(pace.off)}`
      : pace.off < 0
        ? `опережаете на ${spoken(-pace.off)}`
        : 'в графике';
  return h`<p class="pace" data-state="${pace.off > 0 ? 'late' : pace.off < 0 ? 'early' : 'ok'}">
    <span>Вечер идёт ${spoken(pace.elapsed)} · Сцены ${pace.total} мин${duration ? h` · Встреча с перерывами — ${duration}` : ''} · по плану эта сцена с ${String(pace.from)}-й по ${String(pace.to)}-ю минуту · <b>${state}</b></span>
    <button type="button" class="pace-reset" data-act="pace-reset" title="Начать отсчёт вечера с этой сцены">С этой минуты</button>
  </p>`.text;
}
