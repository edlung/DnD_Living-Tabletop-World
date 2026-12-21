import type { Check, Step } from '../data.ts';
import { h, icon, type Html } from '../html.ts';
import { optionName, wayRows, waysOf } from './evening-extras.ts';
import { canHand } from './hand-ui.ts';

type Way = ReturnType<typeof waysOf>[number];

/** «Попросить бросок на телефоне» by the ways given, where the table's phones are reachable. */
export const askRoll = (ways: readonly Way[]): Html | '' =>
  ways.length && canHand()
    ? h`<button type="button" class="cast is-wide is-quiet" data-act="ask-roll" data-ways="${JSON.stringify(ways.map((way) => ({ ...way.check, dc: way.dc })))}">${icon('people')}<span>Попросить бросок на телефоне</span></button>`
    : '';

/** The DM's own d20 for the scene, seen by the DM alone. */
export const selfRoll = (title: string): Html =>
  h`<button type="button" class="cast is-wide is-quiet" data-act="roll" data-formula="1к20" data-label="${title}">${icon('lock')}<span>Бросить себе к20</span></button>`;

/**
 * The check's buttons inside a «Бросок» step (playtest 2026-12-09, finding 9): the ways the step's
 * own words name — «Мудрость (Выживание) Сл 12» — each with its difficulty and a call on the TV,
 * then the ask to a phone and the DM's own d20. A scene whose steps name no way of its check gets
 * every way in its first «Бросок» step. Answers nothing for a scene without a check.
 */
export function stepRolls(
  title: string,
  check: Check | null | undefined,
  steps: readonly Step[],
): ((step: Step) => Html | '') | undefined {
  const ways = waysOf(check);
  if (!ways.length) return undefined;
  const named = (step: Step): readonly Way[] =>
    step.kind === 'roll'
      ? ways.filter((way) => (step.text ?? '').includes(optionName(way.check) ?? '\n'))
      : [];
  const rolls = steps.filter((step) => step.kind === 'roll');
  const whole = rolls.some((step) => named(step).length) ? null : rolls[0];
  return (step) => {
    const shown = step === whole ? ways : named(step);
    if (!shown.length) return '';
    return h`<div class="step-roll">${wayRows(shown)}
      <div class="cast-row">${askRoll(shown)}${selfRoll(title)}</div>
      <p class="step-heard" role="status" hidden></p></div>`;
  };
}
