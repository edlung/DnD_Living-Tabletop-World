import type { EntityKind, EntityPresentation, EntityRef } from '@ltw/contracts';
import { useLanguage, useT } from '@ltw/ui';
import { useId, useRef, useState, type ReactNode } from 'react';

import { Glyph } from '../visual/glyph.tsx';
import type { GlyphName } from '../visual/ui-kit-names.ts';
import { distinctNames, unidentifiedName } from './entity-words.ts';
import { SceneObjects } from './scene-objects.tsx';

const GROUPS = [
  ['people', 'People in the scene', 'party'],
  ['creatures', 'Scene creatures', 'encounter'],
  ['objects', 'Objects and features', 'inspect'],
] as const satisfies readonly (readonly [string, string, GlyphName])[];
type Group = (typeof GROUPS)[number][0];

function groupOf(kind: EntityKind): Group {
  if (kind === 'character' || kind === 'npc') return 'people';
  return kind === 'creature' ? 'creatures' : 'objects';
}

export function LighthouseSceneCast({
  actorId,
  present,
  directory,
  selectedId,
  onSelect,
}: {
  readonly actorId?: string | null | undefined;
  readonly present: readonly EntityPresentation[];
  readonly directory: readonly EntityRef[];
  readonly selectedId: string | null;
  readonly onSelect: (entityId: string, kind: EntityKind) => void;
}) {
  const t = useT();
  const language = useLanguage();
  const id = useId();
  const [choice, choose] = useState<Group>('people');
  const visible: Record<Group, EntityPresentation[]> = { people: [], creatures: [], objects: [] };
  const known = new Map(directory.map((ref) => [ref.entityId, ref.name]));
  const names = distinctNames(
    t,
    present.map(({ entityId, kind }) => {
      const fallback = kind === 'feature' ? t('Unidentified feature') : unidentifiedName(t, kind);
      return { entityId, kind, name: known.get(entityId) ?? fallback };
    }),
    { kindShown: true },
  );
  for (const entry of present) visible[groupOf(entry.kind)].push(entry);
  const groups = GROUPS.filter(([group]) => visible[group].length > 0);
  const active = visible[choice].length > 0 ? choice : groups[0]?.[0];
  if (!active) return null;
  const rank = ({ entityId, kind }: EntityPresentation) => {
    if (entityId === actorId) return 0;
    if (kind === 'character') return 1;
    return known.get(entityId) ? 2 : 3;
  };
  const entries = visible[active].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      (names.get(a.entityId) ?? '').localeCompare(names.get(b.entityId) ?? '', language, {
        numeric: true,
      }),
  );
  return (
    <>
      {groups.length > 1 && (
        <div className="scene-categories" role="group" aria-label={t('In this scene')}>
          {groups.map(([group, title, icon]) => (
            <button
              key={group}
              type="button"
              aria-controls={id}
              aria-pressed={active === group}
              onClick={() => {
                choose(group);
              }}
            >
              <Glyph name={icon} />
              <span>{t(title)}</span>
              <span className="scene-count">{visible[group].length}</span>
            </button>
          ))}
        </div>
      )}
      <div id={id}>
        <SceneObjects
          present={entries}
          directory={directory}
          labels={names}
          selectedId={selectedId}
          onSelect={onSelect}
        />
      </div>
    </>
  );
}

export function LighthouseScenePage({
  art,
  title,
  cast,
  routes,
  rail,
  conversation,
  onTools,
  masterAtTable,
  inert,
}: {
  readonly art: ReactNode;
  readonly title: ReactNode;
  readonly cast: ReactNode;
  readonly routes: ReactNode;
  readonly rail: ReactNode;
  readonly conversation: ReactNode;
  readonly onTools: (node: HTMLDivElement | null) => void;
  readonly masterAtTable: boolean;
  readonly inert: boolean;
}) {
  const t = useT();
  const side = useRef<HTMLElement>(null);
  const sidebarId = useId();
  return (
    <section className="scene lighthouse-scene" aria-label={t('Scene')} inert={inert}>
      <div className="scene-panorama">
        {art}
        {title}
      </div>
      {conversation}
      <div className="scene-spread">
        <section className="scene-register" id="scene-presence" aria-label={t('In this scene')}>
          <div className="scene-register-heading">
            <h3>{t('In this scene')}</h3>
            <button
              type="button"
              className="scene-table-jump"
              aria-controls={sidebarId}
              onClick={() => {
                side.current?.focus({ preventScroll: true });
                side.current?.scrollIntoView({ block: 'start' });
              }}
            >
              {t('At the table')}
              <Glyph name="chevron-down" />
            </button>
          </div>
          {cast}
        </section>
        <aside
          className="scene-sidebar"
          id={sidebarId}
          ref={side}
          tabIndex={-1}
          aria-label={t('At the table')}
        >
          <section className="scene-table">
            <h3>{t('At the table')}</h3>
            <div className="scene-table-tools" ref={onTools} />
            {masterAtTable ? (
              <div className="scene-party">{rail}</div>
            ) : (
              <details className="scene-party">
                <summary>
                  <Glyph name="party" />
                  {t('Party at the table')}
                  <Glyph name="chevron-down" />
                </summary>
                {rail}
              </details>
            )}
          </section>
          {routes}
        </aside>
      </div>
    </section>
  );
}
