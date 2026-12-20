import type { FightState } from '../link.ts';
import { newId } from '../remote/hand.ts';
import type { HurtReceipt } from '../remote/status.ts';

/** Keep the same ID on the declaration in the log and on the player's notice. */
export function tagDeclarations(before: FightState | null, after: FightState): FightState {
  const known = new Set(before?.log);
  const log = after.log;
  if (!log?.some((line) => line.declared && !line.hurtId && !known.has(line))) return after;
  return {
    ...after,
    log: log.map((line) =>
      line.declared && !line.hurtId && !known.has(line) ? { ...line, hurtId: newId() } : line,
    ),
  };
}

export function settleReceipts(
  state: FightState,
  hero: string,
  receipts: readonly HurtReceipt[],
  closed: boolean,
): FightState {
  if (!receipts.length || !state.log) return state;
  const f = state.fighters.find((x) => x.kind === 'hero' && (x.source ?? x.id) === hero);
  if (!f) return state;
  const before = state.log;
  let lost = 0;
  const log = before.map((line) => {
    if (line.to !== f.id || !line.hurtId || line.accepted !== undefined) return line;
    const receipt = receipts.find((r) => r.id === line.hurtId);
    if (!receipt) return line;
    lost += receipt.lost;
    return { ...line, accepted: receipt.lost };
  });
  if (log.every((line, i) => line === before[i])) return state;
  const fighters =
    closed && lost > 0
      ? state.fighters.map((x) =>
          x === f && x.hp !== null ? { ...x, hp: Math.max(0, x.hp - lost) } : x,
        )
      : state.fighters;
  return { ...state, fighters, log };
}
