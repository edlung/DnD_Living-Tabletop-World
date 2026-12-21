import type { PublicRoll } from '../link.ts';
import { MAX_DICE, MAX_MODIFIER, type DieResult, type RollResult, type Sides } from '../roll.ts';

/**
 * A player's roll as it travels over the relay (ADR 0077) and how the DM's book reads it back. The
 * relay is not trusted: every field is checked, sizes are capped and the total and the natural 20
 * or 1 are counted here again from the dice, so a forged total never reaches the TV.
 */
export interface RemoteRoll {
  readonly hero?: string;
  readonly combat?: true;
  readonly askId?: string;
  readonly v: 1;
  readonly campaign: string;
  /** «Финн Меднолист · проверка» */
  readonly who: string;
  /** «Атлетика» */
  readonly title: string;
  readonly result: RollResult;
}

const SIDES: readonly number[] = [4, 6, 8, 10, 12, 20, 100];
const text = (value: unknown, max: number): string | null =>
  typeof value === 'string' && value.length > 0 && value.length <= max ? value : null;

function die(value: unknown): DieResult | null {
  if (typeof value !== 'object' || value === null) return null;
  const d = value as Record<string, unknown>;
  const sides = d['sides'];
  const face = d['value'];
  if (typeof sides !== 'number' || !SIDES.includes(sides)) return null;
  if (typeof face !== 'number' || !Number.isInteger(face) || face < 1 || face > sides) return null;
  const dropped = d['dropped'];
  if (dropped !== undefined && typeof dropped !== 'boolean') return null;
  return dropped
    ? { sides: sides as Sides, value: face, dropped }
    : { sides: sides as Sides, value: face };
}

/** A roll's result read anew: dice in range, the total and the natural 20 or 1 counted again. */
export function readRollResult(r: unknown): RollResult | null {
  if (typeof r !== 'object' || r === null) return null;
  const result = r as Record<string, unknown>;
  const id = result['id'];
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(id)) return null;
  const label = text(result['label'], 120);
  const formula = text(result['formula'], 80);
  const modifier = result['modifier'];
  const mode = result['mode'] ?? null;
  const raw = result['dice'];
  if (!label || !formula || !Array.isArray(raw) || raw.length === 0 || raw.length > MAX_DICE)
    return null;
  if (typeof modifier !== 'number' || !Number.isInteger(modifier)) return null;
  if (Math.abs(modifier) > MAX_MODIFIER) return null;
  if (mode !== null && mode !== 'advantage' && mode !== 'disadvantage') return null;
  const dice = raw.map(die);
  if (dice.some((d) => d === null)) return null;
  const all = dice as DieResult[];
  const counted = all.filter((d) => !d.dropped);
  if (counted.length === 0) return null;
  // Advantage or disadvantage is two d20s, one of them dropped; nothing else drops a die.
  const dropped = all.length - counted.length;
  if (mode ? all.length !== 2 || dropped !== 1 || all.some((d) => d.sides !== 20) : dropped !== 0)
    return null;
  const total = counted.reduce((sum, d) => sum + d.value, 0) + modifier;
  const kept = counted.length === 1 && counted[0]?.sides === 20 ? counted[0].value : null;
  return {
    id: `remote-${id}`,
    label,
    formula,
    dice: all,
    modifier,
    total,
    natural: kept === 20 ? 'twenty' : kept === 1 ? 'one' : null,
    mode,
  };
}

/** The roll for the TV, or null when anything in it is not what a card sends. */
export function readRemoteRoll(value: unknown, campaign: string): PublicRoll | null {
  if (typeof value !== 'object' || value === null) return null;
  const m = value as Record<string, unknown>;
  if (m['v'] !== 1 || m['campaign'] !== campaign) return null;
  const who = text(m['who'], 120);
  const title = text(m['title'], 120);
  const result = readRollResult(m['result']);
  if (!who || !title || !result) return null;
  const hero = text(m['hero'], 80);
  return {
    campaign,
    who,
    title,
    result,
    ...(hero ? { hero } : {}),
    ...(typeof m['askId'] === 'string' && /^[a-z0-9]{6,16}$/.test(m['askId'])
      ? { askId: m['askId'] }
      : {}),
    ...(m['combat'] === true ? { combat: true } : {}),
  };
}
