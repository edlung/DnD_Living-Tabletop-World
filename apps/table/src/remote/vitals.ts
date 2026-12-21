import type { DeathSaves } from '../fight/rules.ts';

export interface Vitals {
  readonly hp: number;
  readonly max: number;
  readonly temp: number;
  readonly saves: DeathSaves;
}
export function vitals(x: { hp: number; max: number; temp?: number; saves?: DeathSaves }): Vitals {
  return {
    hp: x.hp,
    max: x.max,
    temp: x.temp ?? 0,
    saves: { ok: x.saves?.ok ?? 0, fail: x.saves?.fail ?? 0 },
  };
}
export function readVitals(value: unknown): Vitals | null {
  if (!value || typeof value !== 'object') return null;
  const { hp, max, temp, saves } = value as Omit<Vitals, 'saves'> & { saves?: DeathSaves };
  const whole = (x: number, limit: number) => Number.isInteger(x) && x >= 0 && x <= limit;
  if (
    !whole(max, 999) ||
    !max ||
    !whole(hp, max) ||
    !whole(temp, 999) ||
    !saves ||
    !whole(saves.ok, 3) ||
    !whole(saves.fail, 3)
  )
    return null;
  return vitals({ hp, max, temp, saves });
}
export function describeVitals(v: Vitals): string {
  return `${v.hp}/${v.max}, временных ${v.temp}${v.hp === 0 ? `, спасброски +${v.saves.ok} / −${v.saves.fail}` : ''}`;
}
