import type { EncounterView, EntityKind, EntityRef, PresenceResponse } from '@ltw/contracts';
import { StatusPanel, useT } from '@ltw/ui';
import { useCallback, useRef } from 'react';

import type { WorldApi } from '../api/client.ts';
import { useResource } from '../api/resource.ts';
import { Medallion } from '../visual/medallion.tsx';
import { useScrollEdges } from '../visual/scroll-edges.ts';
import { usePortrait } from './use-portrait.ts';

type HitPoints = { readonly current: number; readonly max: number };

/** The share of hit points left, as a bar width (drawn markup, not a picture). */
const share = ({ current, max }: HitPoints) =>
  `${String(Math.max(0, Math.min(100, (100 * current) / Math.max(1, max))))}%`;

function Member({
  api,
  character,
  hitPoints,
  selected,
  onSelect,
}: {
  readonly api: WorldApi;
  readonly character: EntityRef;
  readonly hitPoints: HitPoints | null;
  readonly selected: boolean;
  readonly onSelect: (entityId: string, kind: EntityKind) => void;
}) {
  const t = useT();
  const image = usePortrait(api, character.entityId);
  const low = hitPoints !== null && hitPoints.current * 2 <= hitPoints.max;
  return (
    <button
      type="button"
      className="rail-member"
      aria-pressed={selected}
      onClick={() => {
        onSelect(character.entityId, character.kind);
      }}
    >
      <Medallion image={image} kind={character.kind} size="sm" tone="party" selected={selected} />
      <span className="rail-text" aria-hidden="true">
        <span className="rail-name">{character.name}</span>
        {hitPoints && (
          <span className="rail-hp">
            {hitPoints.current}/{hitPoints.max}
          </span>
        )}
      </span>
      {hitPoints && (
        <span className={`hp-bar${low ? ' hp-bar--low' : ''}`} aria-hidden="true">
          <span style={{ width: share(hitPoints) }} />
        </span>
      )}
      <span className="visually-hidden">
        {character.name}
        {hitPoints
          ? ` · ${t('Hit points: {current} / {max}', { current: hitPoints.current, max: hitPoints.max })}`
          : ''}
      </span>
    </button>
  );
}

/**
 * The party rail (docs/STAGE_320_DESIGN.md §5.2): who is at the table as this perspective may
 * see it (docs/adr/0033-live-session.md §5) — each character's approved portrait or the
 * silhouette, a presence dot, and hit points only while the encounter's projection carries
 * them. Presence is shown, never used to decide anything; nothing while it is loading.
 */
export function PartyRail({
  inBook = false,
  api,
  encounter,
  selectedId,
  onSelect,
}: {
  readonly inBook?: boolean;
  readonly api: WorldApi;
  readonly encounter: EncounterView | null;
  readonly selectedId: string | null;
  readonly onSelect: (entityId: string, kind: EntityKind) => void;
}) {
  const t = useT();
  const load = useCallback(
    (signal: AbortSignal) => api.get<PresenceResponse>('presence', signal),
    [api],
  );
  const { resource, retry } = useResource('presence', load);
  // Wide, in a fight, the rail scrolls when the left column has no room for all of it.
  const rail = useRef<HTMLElement>(null);
  const edges = useScrollEdges(
    rail,
    resource.status === 'ready'
      ? resource.value.characters.map(({ character }) => character.entityId).join(' ')
      : '',
    'y',
  );
  if (resource.status !== 'ready')
    return inBook ? (
      <StatusPanel
        state={resource.status === 'error' ? 'error' : 'loading'}
        label={resource.status === 'error' ? t(resource.message) : t('Opening the party page…')}
        onRetry={retry}
      />
    ) : null;
  const { characters } = resource.value;
  const hitPoints = (entityId: string): HitPoints | null =>
    encounter?.combatants.find((entry) => entry.entity.entityId === entityId)?.hitPoints ?? null;
  return (
    <section
      ref={rail}
      className={inBook ? 'folio-companions' : 'party-rail'}
      aria-label={t('At the table')}
      data-more-before={edges.before ? '' : undefined}
      data-more-after={edges.after ? '' : undefined}
    >
      <ul>
        {characters.map(({ character }) => (
          <li key={character.entityId}>
            <Member
              api={api}
              character={character}
              hitPoints={hitPoints(character.entityId)}
              selected={selectedId === character.entityId}
              onSelect={onSelect}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
