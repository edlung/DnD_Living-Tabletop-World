import type { FightState, Struck } from '../link.ts';

/**
 * That a blow landed, on whom and from whom: what everybody at the table hears the master say. How
 * hard it was, and what is left, stays in the book (ADR 0125).
 */
const MOST = 8;
const COUNT = 1000;

/** The blows of this round, as the table may see them; nothing where nobody was struck yet. */
export function struckOf(state: FightState): Struck | undefined {
  if (!state.log) return state.struck;
  const hurts = state.log.filter(
    (line) =>
      line.round === state.round && line.to && (line.amount ?? 0) > 0 && line.accepted !== 0,
  );
  if (!hurts.length) return undefined;
  return {
    n: state.round * COUNT + Math.min(COUNT - 1, hurts.length),
    last: hurts
      .slice(-MOST)
      .map((line) => ({ at: line.to ?? '', ...(line.by ? { by: line.by } : {}) })),
  };
}

/** Which of them the table has not seen yet; none when a blow was taken back. */
export function freshBlows(was: Struck | undefined, now: Struck | undefined): Struck['last'] {
  if (!now) return [];
  const before = was && Math.floor(was.n / COUNT) === Math.floor(now.n / COUNT) ? was.n % COUNT : 0;
  const fresh = (now.n % COUNT) - before;
  return fresh > 0 ? now.last.slice(-fresh) : [];
}

const id = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length <= 120;
/** From a far book: read anew, field by field. */
export function readStruck(value: unknown): Struck | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { n, last } = value as { n?: unknown; last?: unknown };
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > COUNT * COUNT) return undefined;
  if (!Array.isArray(last)) return undefined;
  const read = (last as unknown[]).slice(-MOST).flatMap((one): Struck['last'][number][] => {
    if (typeof one !== 'object' || one === null) return [];
    const { at, by } = one as { at?: unknown; by?: unknown };
    return id(at) ? [{ at, ...(id(by) ? { by } : {}) }] : [];
  });
  return read.length ? { n, last: read } : undefined;
}
