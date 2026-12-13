import type { Cast, CastResponse, KnownEntitiesResponse } from '@ltw/contracts';
import { useT } from '@ltw/ui';
import { useCallback, useId, useState } from 'react';
import type { WorldApi } from '../api/client.ts';
import { useResource } from '../api/resource.ts';
import { Glyph } from '../visual/glyph.tsx';

export function CastForm({
  api,
  current,
  onCast,
}: {
  readonly api: WorldApi;
  readonly current: Cast;
  readonly onCast: (sound: CastResponse['sound']) => void;
}) {
  const t = useT();
  const id = useId();
  const read = useCallback(
    (signal: AbortSignal) => api.as('PARTY').get<KnownEntitiesResponse>('entities', signal),
    [api],
  );
  const places = useResource('places-for-the-table', read);
  const currentId = current.kind === 'scene' ? (current.locationId ?? '') : '';
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const switchPlace = async (locationId: string) => {
    setPending(true);
    setFailed(false);
    try {
      const answer = await api.post<CastResponse>(
        'display/cast',
        { cast: { kind: 'scene', locationId: locationId || null } },
        AbortSignal.timeout(15000),
      );
      onCast(answer.sound);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  };
  return (
    <section className="tool-group screen-cast" aria-labelledby={id}>
      <h3 id={id}>
        <Glyph name="live" />
        {t('On the television')}
      </h3>
      <div className="family-place-choice">
        <label htmlFor={`${id}-location`}>{t('Illustrated location')}</label>
        <select
          id={`${id}-location`}
          value={currentId}
          disabled={pending || places.resource.status !== 'ready'}
          onChange={(e) => void switchPlace(e.target.value)}
        >
          <option value="">{t('Where the party is')}</option>
          {places.resource.status === 'ready' &&
            places.resource.value.entities
              .filter((e) => e.kind === 'location')
              .map((e) => (
                <option key={e.entityId} value={e.entityId}>
                  {e.name}
                </option>
              ))}
        </select>
      </div>
      <p>
        {t(
          'Combat opens with initiative. Each public throw plays over the table, then the illustration or the fight returns.',
        )}
      </p>
      {places.resource.status === 'error' && (
        <button type="button" onClick={places.retry}>
          <Glyph name="refresh" />
          {t('Try again')}
        </button>
      )}
      {failed && <p role="alert">{t('The screens could not be told. Try again.')}</p>}
    </section>
  );
}
