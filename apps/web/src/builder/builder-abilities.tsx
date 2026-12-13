import { POINT_BUY_BUDGET, POINT_BUY_COST, STANDARD_ARRAY, type Ability } from '@ltw/contracts';
import { useT } from '@ltw/ui';
import { useId, useLayoutEffect, useRef } from 'react';

import { ABILITY_NAMES, ABILITY_ORDER, signed } from '../character/words.ts';
import { Field, Problems } from './builder-fields.tsx';
import type { WorldApi } from '../api/client.ts';
import { RolledAbilities } from './rolled-abilities.tsx';
import { Glyph } from '../visual/glyph.tsx';
import type { Builder, Draft } from './use-builder.ts';

/**
 * The builder's ability scores (docs/adr/0056-characters-from-the-srd.md §2): the standard array,
 * point buy within its budget, or scores the player rolls and assigns.
 */
const POINT_COSTS = Object.keys(POINT_BUY_COST).map(Number);

export function AbilitiesStep({
  builder,
  api,
}: {
  readonly builder: Builder;
  readonly api: WorldApi;
}) {
  const t = useT();
  const ids = useId();
  const { abilities } = builder.draft;
  const picker = useRef<HTMLElement>(null);
  const changedToDice = useRef(false);
  useLayoutEffect(() => {
    if (changedToDice.current && abilities.method === 'rolled') {
      picker.current?.focus({ preventScroll: true });
      changedToDice.current = false;
    }
  }, [abilities.method]);
  const base = abilities.base ?? { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
  const spent = ABILITY_ORDER.reduce(
    (sum, ability) => sum + (POINT_BUY_COST[base[ability]] ?? 0),
    0,
  );
  const setMethod = (method: Draft['abilities']['method']) => {
    changedToDice.current = method === 'rolled';
    builder.update({
      abilities:
        method === 'rolled'
          ? { method }
          : method === 'standard-array'
            ? { method, base: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 } }
            : { method, base: { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 } },
    });
  };
  const score = (ability: Ability, value: number) => {
    const next = { ...base, [ability]: value };
    if (abilities.method === 'standard-array') {
      const other = ABILITY_ORDER.find((key) => key !== ability && base[key] === value);
      if (other) next[other] = base[ability];
    }
    builder.update({ abilities: { ...abilities, base: next } });
  };
  const values = abilities.method === 'standard-array' ? [...STANDARD_ARRAY] : POINT_COSTS;
  const methods = (
    <fieldset className="builder-inline">
      <legend>{t('Scores by')}</legend>
      {(
        [
          ['standard-array', 'The standard array'],
          ['point-buy', 'Point buy'],
          ['rolled', 'Roll 4d6'],
        ] as const
      ).map(([method, label]) => (
        <label key={method}>
          <input
            type="radio"
            name={`${ids}-method`}
            checked={abilities.method === method}
            onChange={() => {
              setMethod(method);
            }}
          />
          {t(label)}
        </label>
      ))}
    </fieldset>
  );
  return (
    <div className="builder-step">
      {abilities.method === 'rolled' ? (
        <details className="ability-method">
          <summary ref={picker}>
            <Glyph name="roll" />
            {t('Method: roll 4d6')}
            <Glyph name="chevron-down" />
          </summary>
          {methods}
        </details>
      ) : (
        methods
      )}
      {abilities.method === 'rolled' ? (
        <RolledAbilities builder={builder} api={api} />
      ) : (
        <div className="builder-scores">
          {ABILITY_ORDER.map((ability) => (
            <Field key={ability} label={t(ABILITY_NAMES[ability])}>
              {(id) => (
                <select
                  id={id}
                  value={base[ability]}
                  onChange={(event) => {
                    score(ability, Number(event.target.value));
                  }}
                >
                  {values.map((value) => (
                    <option
                      key={value}
                      value={value}
                      disabled={
                        abilities.method === 'point-buy' &&
                        spent -
                          (POINT_BUY_COST[base[ability]] ?? 0) +
                          (POINT_BUY_COST[value] ?? 0) >
                          POINT_BUY_BUDGET
                      }
                    >
                      {`${String(value)} (${signed(Math.floor((value - 10) / 2))})`}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          ))}
        </div>
      )}
      {abilities.method === 'standard-array' && (
        <p className="muted builder-note">
          {t('Selecting an assigned score swaps the two abilities.')}
        </p>
      )}
      {abilities.method === 'point-buy' && (
        <p className={spent > POINT_BUY_BUDGET ? 'builder-over' : 'muted'}>
          {t('{spent} of {budget} points spent', { spent, budget: POINT_BUY_BUDGET })}
        </p>
      )}
      {abilities.method !== 'rolled' && <Problems problems={builder.problemsOf('abilities')} />}
    </div>
  );
}
