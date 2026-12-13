import type { DirectorSelection, EntityRef, MembershipResponse } from '@ltw/contracts';
import { useT } from '@ltw/ui';
import { useCallback, useContext, useId, useState } from 'react';

import type { WorldApi } from '../api/client.ts';
import { LiveRefreshContext } from '../api/live-context.ts';
import { useResource } from '../api/resource.ts';
import { Glyph } from '../visual/glyph.tsx';
import { useRereadOn } from '../world/use-world-data.ts';

export function LivePlayerControls({
  api,
  directory,
  current,
  onChange,
}: {
  api: WorldApi;
  directory: readonly EntityRef[];
  current: DirectorSelection | undefined;
  onChange: (next: DirectorSelection | null) => Promise<boolean>;
}) {
  const t = useT(),
    id = useId();
  const load = useCallback(
    (signal: AbortSignal) => api.get<MembershipResponse>('invitations', signal, false),
    [api],
  );
  const list = useResource('casting-seats', load);
  useRereadOn(useContext(LiveRefreshContext), list.reread);
  const members = list.resource.status === 'ready' ? list.resource.value.members : [];
  const [preferred, setPreferred] = useState<DirectorSelection['mode']>('play');
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<DirectorSelection | null>();
  const selection = pending === undefined ? current : pending;
  const mode = selection?.mode ?? preferred;
  async function switchTo(next: DirectorSelection | null) {
    setPending(next);
    setBusy(true);
    try {
      if (!(await onChange(next))) setPending(undefined);
    } finally {
      setBusy(false);
    }
  }
  // A player can hold several heroes. Keep one entry per person and retain a selected seat.
  const seen = new Set<string>();
  const choices = members.filter((m) => {
    const seats = [m.characterId, ...m.alsoPlays];
    const key = seats.sort().join('/');
    if (
      seen.has(key) ||
      (current && seats.includes(current.seatId) && m.characterId !== current.seatId)
    )
      return false;
    seen.add(key);
    return true;
  });
  return (
    <fieldset className="creation-cast-fields creation-live-controls" disabled={busy}>
      <legend>
        <Glyph name="live" /> {t('Player on TV')}
      </legend>
      <div className="field">
        <label htmlFor={id}>{t('Whose player to follow')}</label>
        <select
          id={id}
          value={selection?.seatId ?? ''}
          onChange={(event) => {
            const seatId = event.target.value;
            void switchTo(seatId ? { seatId, mode } : null);
          }}
        >
          <option value="">{t('Shared screen')}</option>
          {choices.map((m) => {
            const name =
              directory.find((e) => e.entityId === m.characterId)?.name ?? t('a character');
            return (
              <option key={m.characterId} value={m.characterId}>
                {m.login ? m.login + ' · ' + name : name}
              </option>
            );
          })}
        </select>
        {!selection && members.length > 0 && (
          <p className="field-hint">{t('Selecting a player switches the TV immediately.')}</p>
        )}
        {list.resource.status === 'ready' && !members.length && (
          <p className="field-hint">{t('Players appear here after they join the table.')}</p>
        )}
        {list.resource.status === 'error' && (
          <button type="button" onClick={list.retry}>
            <Glyph name="look" />
            {t('Try again')}
          </button>
        )}
      </div>
      {selection && (
        <button type="button" onClick={() => void switchTo(null)}>
          <Glyph name="look" />
          {t('Return to the shared screen')}
        </button>
      )}
      {(
        [
          ['play', 'look', 'Scene and battle', 'Show this player’s actions and public rolls.'],
          ['whole', 'chronicle', 'The whole creation', 'Show the choices, dice and finished hero.'],
          ['rolls', 'roll', 'Only the 4d6 throws', 'Show each throw, then return to the scene.'],
        ] as const
      ).map(([value, glyph, label, description]) => (
        <label className="creation-cast-option" key={value}>
          <input
            type="radio"
            name={id + 'mode'}
            checked={mode === value}
            onChange={() => {
              setPreferred(value);
              if (selection) void switchTo({ ...selection, mode: value });
            }}
          />
          <Glyph name={glyph} />
          <span>
            <strong>{t(label)}</strong>
            <small>{t(description)}</small>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
