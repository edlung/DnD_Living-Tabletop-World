import type { FightState } from '../link.ts';
import { write } from './fight-state.ts';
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
  const late = (state.withdrawn ?? []).flatMap((row) => {
    if (row.hero !== hero || before.some((l) => l.hurtId === row.id)) return [];
    const receipt = receipts.find((r) => r.id === row.id);
    return receipt ? [receipt] : [];
  });
  if (!late.length && log.every((line, i) => line === before[i])) return state;
  lost += late.reduce((total, r) => total + r.lost, 0);
  const fighters =
    closed && lost > 0
      ? state.fighters.map((x) =>
          x === f && x.hp !== null ? { ...x, hp: Math.max(0, x.hp - lost) } : x,
        )
      : state.fighters;
  if (!late.length) return { ...state, fighters, log };
  const withdrawn = state.withdrawn?.filter((row) => !late.some((r) => r.id === row.id)) ?? [];
  return write(
    { ...state, fighters, log, withdrawn },
    ...late
      .filter((r) => r.lost > 0)
      .map((r) => ({
        to: f.id,
        hurtId: r.id,
        accepted: r.lost,
        text: `${f.name}: на листе уже снято ${String(r.lost)} до получения отмены. Согласуйте возврат с игроком.`,
      })),
  );
}

/** Only phone offers made by this step can be withdrawn. Confirmed HP stay with the player. */
export function rolledBackOffers(before: FightState, now: FightState) {
  const kept = new Set(before.log?.map((l) => l.hurtId));
  return (now.log ?? []).flatMap((l) => {
    if (!l.declared || !l.hurtId || !l.to || kept.has(l.hurtId)) return [];
    const f = now.fighters.find((x) => x.id === l.to && x.kind === 'hero');
    if (!f) return [];
    return [{ id: l.hurtId, hero: f.source ?? f.id, name: f.name, lost: l.accepted }];
  });
}
