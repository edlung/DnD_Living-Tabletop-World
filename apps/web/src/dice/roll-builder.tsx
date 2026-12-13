import { PlayerActionGlyph } from '../visual/glyph.tsx';
import { DIE_SIDES, type DieSides, type EntityRef } from '@ltw/contracts';
import { useT } from '@ltw/ui';
import { useId, useState } from 'react';

import type { WorldApi } from '../api/client.ts';
import { AudienceSelect } from './audience-select.tsx';
import { DiceNumberStepper } from './number-stepper.tsx';
import { FaceFields, facesOf, useOwnDice } from './own-dice.tsx';
import { useDiceTable } from './table.tsx';

const READY_D20: ReadonlyMap<DieSides, number> = new Map([[20, 1]]);
const MAX_PER_DIE = 10;
const MAX_KINDS = 4;

/** "2d6 + 1d20 + 3", as the pool reads. */
export function poolWords(pool: ReadonlyMap<DieSides, number>, modifier: number): string {
  const dice = [...pool.entries()]
    .filter(([, count]) => count > 0)
    .map(([sides, count]) => `${String(count)}d${String(sides)}`);
  if (dice.length === 0) return '';
  const tail =
    modifier === 0 ? '' : modifier > 0 ? ` + ${String(modifier)}` : ` − ${String(-modifier)}`;
  return `${dice.join(' + ')}${tail}`;
}

/**
 * A free roll (Stage 510): pick dice by pressing them (each press adds one), a modifier, and who
 * sees it — the table, or the DM alone (a player), or the DM alone or one player with the DM (the
 * DM; ADR 0044 §4). The server rolls, and the dice fly for everyone who may see them; or, where
 * one's own dice may be used, their faces are entered and the server adds them up.
 */
export function RollBuilder({
  api,
  characters,
  readyD20 = false,
  bookStyle = false,
}: {
  readonly api: WorldApi;
  readonly characters: readonly EntityRef[];
  readonly readyD20?: boolean;
  readonly bookStyle?: boolean;
}) {
  const t = useT();
  const table = useDiceTable();
  const own = useOwnDice();
  const ids = useId();
  const [pool, setPool] = useState<ReadonlyMap<DieSides, number>>(new Map());
  const [modifier, setModifier] = useState(0);
  const [localAudience, setLocalAudience] = useState('table');
  const [entering, setEntering] = useState(false);
  const [entered, setEntered] = useState<string[]>([]);
  if (!table) return null;
  const fromBook = readyD20 && !table.isDm;
  const audience = fromBook ? table.playerAudience : localAudience;
  const kinds = [...pool.values()].filter((count) => count > 0).length;
  const change = (sides: DieSides, by: number) => {
    const next = new Map(pool);
    const count = Math.max(0, Math.min(MAX_PER_DIE, (next.get(sides) ?? 0) + by));
    if (count === 0) next.delete(sides);
    else next.set(sides, count);
    if (readyD20) setEntered([]);
    setPool(next);
  };
  const quick = readyD20 && pool.size === 0;
  const selected = quick ? READY_D20 : pool;
  const words = poolWords(selected, modifier);
  // Each die in the order the roll names them: the faces entered follow it.
  const order = [...selected.entries()].flatMap(([sides, count]) =>
    Array.from({ length: count }, () => sides),
  );
  const faces = entering ? facesOf(order, entered) : null;
  const seen = table.isDm
    ? audience === 'hidden'
      ? { hidden: true }
      : audience.startsWith('to:')
        ? { shownTo: audience.slice(3) }
        : {}
    : audience === 'dm'
      ? { private: true }
      : {};
  const roll = async () => {
    const dice = [...selected.entries()].map(([sides, count]) => ({ sides, count }));
    const done = await table.roll({
      kind: 'dice',
      ...(table.characterId ? { characterId: table.characterId } : {}),
      dice,
      modifier,
      ...seen,
      ...(faces ? { faces } : {}),
    });
    if (done) {
      setPool(new Map());
      setModifier(0);
      setEntered([]);
    }
  };
  const audienceField = (
    <AudienceSelect
      api={api}
      characters={characters}
      isDm={table.isDm}
      illustrated={bookStyle}
      id={`${ids}-audience`}
      value={audience}
      onChange={(value) => {
        if (fromBook) table.setPlayerAudience(value === 'dm' ? 'dm' : 'table');
        else setLocalAudience(value);
      }}
    />
  );
  const updateModifier = (value: number) => {
    setModifier(Number.isNaN(value) ? 0 : Math.max(-30, Math.min(30, value)));
  };
  const modifierField = (
    <input
      id={`${ids}-modifier`}
      type="number"
      inputMode="numeric"
      min={-30}
      max={30}
      value={modifier}
      onChange={(event) => {
        updateModifier(Number.parseInt(event.target.value, 10));
      }}
    />
  );
  const ownFields = (
    <>
      {' '}
      {own && (
        <label className="dice-own">
          <input
            type="checkbox"
            checked={entering}
            onChange={(event) => {
              setEntering(event.target.checked);
            }}
          />
          <span>{t('I roll my own dice')}</span>
        </label>
      )}
      {entering && order.length > 0 && (
        <FaceFields dice={order} entered={entered} onChange={setEntered} />
      )}
    </>
  );
  const launch = (
    <>
      {' '}
      <p className="dice-pool" aria-live="polite">
        {words === '' ? t('Press a die to add it.') : words}
      </p>
      <div className="dice-builder-actions">
        <button
          type="button"
          className="primary-button"
          disabled={words === '' || table.busy || (entering && faces === null)}
          onClick={() => void roll()}
        >
          <PlayerActionGlyph name={entering ? 'confirm' : 'roll'} />
          {entering ? t('Enter the roll') : t(quick ? 'Roll d20' : 'Roll')}
        </button>
        {(!quick || modifier !== 0) && (
          <button
            type="button"
            disabled={pool.size === 0 && modifier === 0}
            onClick={() => {
              setPool(new Map());
              setModifier(0);
            }}
          >
            <PlayerActionGlyph name="clear" />
            {t('Clear the dice')}
          </button>
        )}
      </div>
    </>
  );
  return (
    <section className="sheet-section dice-builder" aria-labelledby={`${ids}-title`}>
      <h3 id={`${ids}-title`}>{t('Roll dice')}</h3>
      {readyD20 && (
        <div className="player-roll-launch">
          {audienceField}
          {ownFields}
          {launch}
        </div>
      )}
      <ul className="dice-picker" aria-label={t('Dice to roll')}>
        {DIE_SIDES.map((sides) => {
          const count = pool.get(sides) ?? 0;
          const full = count >= MAX_PER_DIE || (count === 0 && kinds >= MAX_KINDS);
          return (
            <li key={sides} className={`dice-pick${count > 0 ? ' is-chosen' : ''}`}>
              <button
                type="button"
                className="dice-pick-add"
                disabled={full}
                aria-label={t('Add a d{sides}', { sides })}
                onClick={() => {
                  change(sides, 1);
                }}
              >
                <span className={`die-shape die-shape--d${String(sides)}`} aria-hidden="true" />
                <span className="dice-pick-name">d{sides}</span>
                {count > 0 && <span className="dice-pick-count">×{count}</span>}
              </button>
              {count > 0 && (
                <button
                  type="button"
                  className="dice-pick-less"
                  aria-label={t('One d{sides} fewer', { sides })}
                  onClick={() => {
                    change(sides, -1);
                  }}
                >
                  −
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <div className="dice-builder-row">
        <div className="dice-modifier">
          <label htmlFor={`${ids}-modifier`}>{t('Modifier')}</label>
          {bookStyle ? (
            <DiceNumberStepper
              decrease={{
                label: t('Decrease modifier'),
                disabled: modifier <= -30,
                onClick: () => {
                  updateModifier(modifier - 1);
                },
              }}
              increase={{
                label: t('Increase modifier'),
                disabled: modifier >= 30,
                onClick: () => {
                  updateModifier(modifier + 1);
                },
              }}
            >
              {modifierField}
            </DiceNumberStepper>
          ) : (
            modifierField
          )}
        </div>
        {!readyD20 && audienceField}
      </div>
      {!readyD20 && ownFields}
      {!readyD20 && launch}
    </section>
  );
}
