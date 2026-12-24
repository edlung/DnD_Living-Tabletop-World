import type { Fighter, FightState } from '../../link.ts';
import { freshBlows } from '../../remote/struck.ts';
import type { Stroke } from '../world/world.ts';
import type { Vec3 } from '../world/vec.ts';

/** What happened between two looks at a fight, as light on the board. */
const SPARK: Vec3 = [1, 0.56, 0.2];
const BLOOD: Vec3 = [1, 0.3, 0.16];
const BALM: Vec3 = [0.9, 0.88, 0.46];
const SPELL: Vec3 = [0.56, 0.6, 1];
export const TURN: Readonly<Record<Fighter['side'], Vec3>> = {
  party: [0.95, 0.72, 0.3],
  neutral: [0.8, 0.78, 0.7],
  hostile: [0.85, 0.12, 0.08],
};

export function deedsOf(was: FightState | null, now: FightState): Stroke[] {
  if (!was || was.encounter !== now.encounter) return [];
  const before = new Map(was.fighters.map((f) => [f.id, f]));
  const key = (id: string): string => `m-${id}`;
  const deeds: Stroke[] = freshBlows(was.struck, now.struck).map(({ at, by }) => ({
    kind: 'blow',
    at: key(at),
    by: by === undefined ? undefined : key(by),
    paint: now.fighters.find((f) => f.id === at)?.side === 'party' ? BLOOD : SPARK,
  }));
  const struck = new Set(deeds.map((deed) => deed.at));
  for (const f of now.fighters) {
    const then = before.get(f.id);
    if (!then || struck.has(key(f.id))) continue;
    const [had, has] = [then.hp ?? 2, f.hp ?? 2];
    const told = now.event !== was.event && now.event?.startsWith(`${f.name} восстанавливает`);
    // A wound a phone told by itself, a healing, a spell that begins.
    if (has < had) deeds.push({ kind: 'blow', at: key(f.id), paint: BLOOD });
    else if (has > had || told) deeds.push({ kind: 'mend', at: key(f.id), paint: BALM });
    else if (
      (f.conditions ?? []).some(
        (c) => c.id !== 'prone' && !(then.conditions ?? []).some((x) => x.id === c.id),
      )
    )
      deeds.push({ kind: 'spell', at: key(f.id), paint: SPELL });
  }
  const next = now.fighters[now.turn];
  if (next && (was.turn !== now.turn || was.round !== now.round))
    deeds.push({ kind: 'turn', at: key(next.id), paint: TURN[next.side] });
  return deeds;
}
