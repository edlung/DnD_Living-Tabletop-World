import type { Campaign } from '../data.ts';
import { CONDITIONS } from '../fight/conditions.ts';
import { attackMode, closeCritical, coverBonus, distanceFt, outcome } from '../fight/rules.ts';
import type { FightState } from '../link.ts';
import { parse, type RollResult, type RollSpec } from '../roll.ts';
import { critFrom, keptD20 } from '../player/subclass.ts';
import { attackBlocked, isDown, write } from './fight-state.ts';
import { attackOf } from './fight-attacks.ts';
import { encounterOf, type Local } from './fight-store.ts';
import { ui, type Attempt } from './fight-ui.ts';

export function spec(formula: string, label: string, mode: RollSpec['mode'] = null): RollSpec {
  return { ...parse(formula, label), mode };
}

export const fighter = (state: FightState, id: string | undefined) =>
  state.fighters.find((f) => f.id === id);

/** An attack's outcome against the target, rolled by the book (a foe's) or heard (a hero's). */
export function attempt(
  campaign: Campaign,
  found: Local,
  attackerId: string,
  targetId: string,
  attackIndex: number | null,
  roller: (spec: RollSpec) => RollResult,
  heard?: { total: number; natural: 'twenty' | 'one' | null; face?: number | null },
): FightState {
  const encounter = encounterOf(campaign, found.state.encounter);
  let state = found.state;
  const a = fighter(state, attackerId);
  const t = fighter(state, targetId);
  if (!encounter || !a || !t || attackBlocked(a)) return state;
  const block = attackOf(campaign, encounter, a, attackIndex);
  const distance = distanceFt(a, t);
  const coverCell = (encounter.battlefield.cover ?? []).find((c) => c.x === t.x && c.y === t.y);
  const cover = coverBonus(coverCell?.level);
  const enemyClose = state.fighters.some(
    (f) =>
      f.side !== a.side &&
      !isDown(f) &&
      distanceFt(a, f) <= 5 &&
      !(f.conditions ?? []).some((c) => CONDITIONS[c.id].incapacitated),
  );
  const reasoned = attackMode({
    attack: block ?? { reachFt: 1000 },
    attacker: a.conditions ?? [],
    target: t.conditions ?? [],
    distance,
    enemyClose,
  });
  let total: number;
  let natural: 'twenty' | 'one' | null;
  let face = heard?.face ?? null;
  const label = block?.name ?? 'Атака';
  if (block && !heard) {
    const result = roller(
      spec(
        `1к20${block.bonus < 0 ? '' : '+'}${String(block.bonus)}`,
        `${a.name}: ${block.name}`,
        reasoned.mode,
      ),
    );
    total = result.total;
    natural = result.natural;
    // A hero's weapon rolled by the book (playtest finding 10): the d20's face, for a Champion.
    face = keptD20(result);
  } else {
    total = heard?.total ?? 0;
    natural = heard?.natural ?? null;
  }
  const ac = (t.ac ?? 10) + cover;
  let verdict = outcome(total, natural, ac);
  // A Champion's 19 (18 from the 15th level) is a critical hit too (offline Stage 1410).
  const sheet =
    a.kind === 'hero' ? campaign.heroes.find((hero) => hero.key === a.source)?.sheet : null;
  const champion = sheet && natural !== 'twenty' && face && face >= critFrom(sheet) ? face : null;
  if (champion) verdict = 'critical';
  if (verdict === 'hit' && closeCritical(t.conditions ?? [], distance)) verdict = 'critical';
  const said =
    verdict === 'miss'
      ? `${a.name} промахивается по цели: ${t.name}`
      : verdict === 'critical'
        ? `${a.name}: критическое попадание по цели ${t.name}!`
        : `${a.name} попадает по цели: ${t.name}`;
  state = write(state, { text: said, public: true });
  ui.lastTarget.set(a.id, t.id);
  const tried: Attempt = {
    attacker: a.id,
    target: t.id,
    attack: block ? attackIndex : null,
    label,
    total,
    natural,
    ac,
    cover,
    outcome: verdict,
    ...(champion ? { champion } : {}),
    // A hero rolled already: the reasons are said, the mode was the player's.
    mode: block && !heard ? reasoned.mode : null,
    reasons: block
      ? [
          ...(reasoned.outOfReach
            ? [`цель дальше, чем достаёт атака (${String(distance)} фт)`]
            : []),
          ...reasoned.reasons,
        ]
      : [],
    damage: null,
    applied: false,
  };
  ui.mode = { kind: 'result', attempt: tried };
  ui.picked = a.id;
  return state;
}
