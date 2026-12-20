import type { RollResult } from '../roll.ts';
import type { DieSpec } from './dice3d/stage.ts';

/**
 * The arithmetic of a throw's picture (offline Stage 1240), apart from the page so it is tested:
 * which physical dice fall for a result (a d100 is a tens die and a units die) and what each must
 * show on top, and the sum written under the total.
 */
/** The dice as thrown: a d100 is a tens die and a units die; `shown` is a die's face as a figure. */
export type Physical = DieSpec & { readonly dropped: boolean; readonly shown: string };

export function physical(result: RollResult): Physical[] {
  return result.dice.flatMap((die): Physical[] => {
    const dropped = die.dropped ?? false;
    if (die.sides === 100) {
      const units = die.value % 10;
      const tens = die.value === 100 ? 0 : (die.value - units) / 10;
      return [
        { kind: 'd10', label: tens, tens: true, dropped, shown: `${String(tens)}0` },
        { kind: 'd10', label: units, tens: false, dropped, shown: String(units) },
      ];
    }
    const kind = `d${String(die.sides)}` as DieSpec['kind'];
    const label = die.sides === 10 ? die.value % 10 : die.value;
    return [{ kind, label, tens: false, dropped, shown: String(die.value) }];
  });
}

export function sum(result: RollResult): string {
  const [only] = result.dice;
  if (result.dice.length === 1 && only?.sides === 100 && result.modifier === 0) {
    // A percentile: the tens die and the units die read together.
    const units = only.value % 10;
    const tens = only.value === 100 ? 0 : only.value - units;
    return `${tens === 0 ? '00' : String(tens)} и ${String(units)}`;
  }
  const kept = result.dice.filter((d) => !d.dropped).map((d) => String(d.value));
  const dropped = result.dice.filter((d) => d.dropped).map((d) => String(d.value));
  const modifier =
    result.modifier === 0
      ? ''
      : ` ${result.modifier < 0 ? '−' : '+'} ${String(Math.abs(result.modifier))}`;
  const single = kept.length === 1 && !modifier && !dropped.length;
  let line = single
    ? 'Выпало на кубике'
    : `${kept.join(' + ')}${modifier} = ${String(result.total)}`;
  if (dropped.length) line += ` · не в счёт ${dropped.join(', ')}`;
  if (result.natural === 'twenty') line += ' · естественная 20';
  if (result.natural === 'one') line += ' · естественная 1';
  return line;
}
