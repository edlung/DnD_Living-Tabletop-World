import { ABILITIES, countAbilityDice, type CharacterAbilityRolls } from '@ltw/contracts';
import { useT } from '@ltw/ui';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { WorldApi } from '../api/client.ts';
import { ABILITY_NAMES } from '../character/words.ts';
import { Glyph } from '../visual/glyph.tsx';
import type { Builder } from './use-builder.ts';
import { ThrowResult } from './ability-throw-result.tsx';
import { AbilityDiceTray, type AbilityThrow } from './ability-dice-tray.tsx';
import { BuilderRetry, Field } from './builder-fields.tsx';

const path = 'characters/ability-rolls';
const emptySlots = () => ABILITIES.map((): number | null => null);

export function RolledAbilities({
  builder,
  api,
}: {
  readonly builder: Builder;
  readonly api: WorldApi;
}) {
  const t = useT();
  const [pool, setPool] = useState<CharacterAbilityRolls | null>(null);
  const [active, setActive] = useState<AbilityThrow | null>(null);
  const [publicRoll, setPublicRoll] = useState(true);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const request = useRef<AbortController | null>(null);
  const draft = useRef(builder);
  draft.current = builder;
  const sync = useCallback((fresh: CharacterAbilityRolls) => {
    const own = draft.current.draft.abilities.allocation;
    const slots = own?.set === fresh.set ? own.slots : emptySlots();
    draft.current.update({
      abilities: { method: 'rolled', allocation: { set: fresh.set, slots } },
    });
    setPool(fresh);
  }, []);
  const load = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setFailed(false);
    try {
      const fresh = await api.get<CharacterAbilityRolls>(path, controller.signal, false);
      if (!controller.signal.aborted) {
        sync(fresh);
        setAssigning(fresh.rolls.length === 6);
      }
    } catch {
      if (!controller.signal.aborted) setFailed(true);
    } finally {
      if (request.current === controller) request.current = null;
    }
  }, [api, sync]);
  useEffect(() => {
    void load();
    return () => {
      request.current?.abort();
    };
  }, [load]);
  const roll = async () => {
    if (!pool || pool.rolls.length >= 6 || request.current || active) return;
    const index = pool.rolls.length;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setFailed(false);
    try {
      const fresh = await api.post<CharacterAbilityRolls>(
        path,
        { set: pool.set, index, ...(publicRoll && { publicRoll: true }) },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      sync(fresh);
      const faces = fresh.rolls[index];
      if (fresh.set === pool.set && faces) setActive({ index, faces });
    } catch {
      // A lost reply can be read back. A retry always addresses the same set and throw.
      if (!controller.signal.aborted) setFailed(true);
    } finally {
      if (!controller.signal.aborted) setBusy(false);
      if (request.current === controller) request.current = null;
    }
  };
  if (!pool)
    return failed ? (
      <BuilderRetry
        label={t('Could not read your ability rolls.')}
        onRetry={() => {
          void load();
        }}
      />
    ) : (
      <p role="status">{t('Reading your dice…')}</p>
    );
  const shown = active ? active.index : pool.rolls.length;
  const last = pool.rolls[shown - 1];
  const slots = builder.draft.abilities.allocation?.slots ?? emptySlots();
  const setSlot = (i: number, index: number | null) => {
    const next = [...slots];
    if (index !== null) {
      const occupied = next.indexOf(index);
      if (occupied >= 0) next[occupied] = slots[i] ?? null;
    }
    next[i] = index;
    builder.update({ abilities: { method: 'rolled', allocation: { set: pool.set, slots: next } } });
  };
  const count = slots.filter((slot) => slot !== null).length;
  return (
    <section className="ability-workbench" aria-label={t('Ability rolls')}>
      {assigning ? (
        <>
          <header className="ability-allocation-head">
            <h4>{t('Assign your scores')}</h4>
            <span role="status">{t('{n} of 6 assigned', { n: count })}</span>
          </header>
          <p className="ability-hint">
            {t('Choose one throw for each ability. Choosing an occupied throw swaps the two.')}
          </p>
          <div className="ability-assignments">
            {ABILITIES.map((ability, i) => (
              <Field key={ability} label={t(ABILITY_NAMES[ability])}>
                {(id) => (
                  <select
                    id={id}
                    value={slots[i] ?? ''}
                    onChange={(e) => {
                      setSlot(i, e.target.value === '' ? null : Number(e.target.value));
                    }}
                  >
                    <option value="">{t('Choose a roll')}</option>
                    {pool.rolls.map((faces, j) => (
                      <option key={j} value={j}>
                        {t('{score} · roll {n}', {
                          score: countAbilityDice(faces).total,
                          n: j + 1,
                        })}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
            ))}
          </div>
          <details className="ability-history">
            <summary>
              <Glyph name="roll" />
              {t('View the six throws')}
            </summary>
            <ol>
              {pool.rolls.map((faces, i) => (
                <li key={i}>
                  <ThrowResult faces={faces} />
                </li>
              ))}
            </ol>
          </details>
        </>
      ) : (
        <>
          <div className="ability-roll-card">
            <header>
              <h4>{t('Throw {n} of 6', { n: active ? active.index + 1 : Math.max(1, shown) })}</h4>
              <ol className="ability-bank" aria-label={t('{n} of 6 rolled', { n: shown })}>
                {ABILITIES.map((_, i) => {
                  const faces = i < shown ? pool.rolls[i] : undefined;
                  return (
                    <li key={i} data-empty={!faces || undefined}>
                      {faces ? countAbilityDice(faces).total : '·'}
                    </li>
                  );
                })}
              </ol>
            </header>
            <AbilityDiceTray
              active={active}
              last={last}
              onLand={() => {
                setActive(null);
              }}
            />
            <div className="ability-readout" role="status" aria-live="polite">
              {active || busy ? (
                t('Rolling four dice…')
              ) : last ? (
                <ThrowResult faces={last} />
              ) : (
                t('Make six throws. Each time, the lowest die is left out.')
              )}
            </div>
          </div>
          {shown < 6 && (
            <label className="ability-sharing">
              <input
                type="checkbox"
                checked={publicRoll}
                disabled={!!active || busy}
                onChange={(e) => {
                  setPublicRoll(e.target.checked);
                }}
              />
              {t('Show these throws to the table')}
            </label>
          )}
          {failed && (
            <BuilderRetry
              label={t('Could not confirm the throw. Read your saved dice to continue.')}
              onRetry={() => {
                void load();
              }}
            />
          )}
          {shown === 6 && !active ? (
            <button
              type="button"
              className="ability-primary"
              onClick={() => {
                setAssigning(true);
              }}
            >
              <Glyph name="character" />
              {t('Assign scores')}
            </button>
          ) : (
            <button
              className="ability-primary"
              type="button"
              disabled={busy || !!active || failed}
              onClick={() => {
                void roll();
              }}
            >
              <Glyph name="roll" />
              {shown === 0
                ? t('Throw 4d6')
                : t('Throw 4d6 · {n} of 6', { n: Math.min(6, shown + 1) })}
            </button>
          )}
        </>
      )}
    </section>
  );
}
