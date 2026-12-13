import type {
  EntityContextResponse,
  EntityKind,
  EntityKnowledgeResponse,
  EntityRef,
  KnowledgeView,
} from '@ltw/contracts';
import { StatusPanel, useT } from '@ltw/ui';
import { useCallback, useContext } from 'react';

import type { WorldApi } from '../api/client.ts';
import { useResource } from '../api/resource.ts';
import { CampaignThemeContext } from '../visual/campaign-themes/index.ts';
import { NpcProfile, type ProfileEditing } from '../authoring/npc-profile.tsx';
import { NpcShop } from '../dm/npc-shop.tsx';
import { ChangeByHand } from '../dm/editors/change-by-hand.tsx';
import { PerformNpc } from '../dm/perform-npc.tsx';
import { ContextActions } from '../exploration/context-actions.tsx';
import type { ExplorationIntent } from '../exploration/use-action.ts';
import { EntityImages } from '../images/entity-images.tsx';
import { useHeldImage } from '../visual/approved-images.ts';
import { Glyph, PlayerActionGlyph } from '../visual/glyph.tsx';
import { isFigure, kindGlyph } from '../visual/glyph-map.ts';
import { IconButton } from '../visual/icon-button.tsx';
import { KnowledgeBadge, KnowledgeCards } from '../visual/knowledge-cards.tsx';
import { Medallion } from '../visual/medallion.tsx';
import { usePortrait } from './use-portrait.ts';
import { useRereadOn } from './use-world-data.ts';
import { distinctNames, unidentifiedName } from './entity-words.ts';

/**
 * The selection's panel (docs/STAGE_320_DESIGN.md §5.4): a portrait header (the approved image
 * or the neutral silhouette or mist; the name, or "Unidentified …", and the kind) — a thing or a
 * place with an approved image shows it as a plate (docs/STAGE_330_DESIGN.md: investigation
 * objects show their approved images in details) — the actions the server lists with their
 * glyphs, what this perspective knows as typed records, and the full sheet on demand. The DM
 * perspective shows what its projection supplies, "Perform", and the entity's images with the
 * DM's controls, and an NPC's name and description with their edit (owner decisions 11, SI-D8).
 * The last selection's panel stays mounted while closed, and after the viewer's
 * own action it is read again in the background (`revision`), so drafts in it survive both.
 */
const NOBODY: ReadonlySet<string> = new Set();

export function EntityDetails({
  api,
  entityId,
  revision,
  name,
  kind,
  known,
  effectivePerspective,
  directory,
  knowledge,
  canAct,
  locked,
  conversing,
  onShowConversation,
  onRun,
  onSelect,
  onOpenSheet,
  onClose,
  profileEditing = null,
  presentIds = NOBODY,
}: {
  readonly api: WorldApi;
  readonly entityId: string;
  /** The world screen's count of the viewer's own actions. */
  readonly revision: number;
  readonly name: string | null;
  readonly kind: EntityKind;
  readonly known: boolean;
  readonly effectivePerspective: string;
  readonly directory: readonly EntityRef[];
  readonly knowledge: readonly KnowledgeView[];
  /** Who stands in the viewed place: the DM's performed NPC speaks with one of them first. */
  readonly presentIds?: ReadonlySet<string>;
  readonly canAct: boolean;
  readonly locked: boolean;
  /** The conversation with this NPC is shown on the stage: its options live there. */
  readonly conversing: boolean;
  readonly onShowConversation: () => void;
  readonly onRun: (intent: ExplorationIntent) => void;
  readonly onSelect: (entityId: string, kind: EntityKind) => void;
  /** Opens the character dialog for this entity (Stage 500). */
  readonly onOpenSheet: () => void;
  readonly onClose: () => void;
  /** The DM's authoring session, for an NPC's edit; null outside the DM perspective. */
  readonly profileEditing?: ProfileEditing | null;
}) {
  const t = useT();
  const bookCard = useContext(CampaignThemeContext) === 'lighthouse';
  const acting = effectivePerspective.startsWith('CHARACTER:');
  const image = usePortrait(api, entityId);
  // People keep their round portrait; a thing or a place shows its approved image as a plate.
  const plate = useHeldImage(bookCard || !isFigure(kind) ? image : null);
  const load = useCallback(
    async (signal: AbortSignal) => {
      const path = `entities/${encodeURIComponent(entityId)}`;
      const [knowledge, context] = await Promise.all([
        known
          ? api.get<EntityKnowledgeResponse>(`${path}/knowledge`, signal)
          : Promise.resolve(null),
        acting ? api.get<EntityContextResponse>(`${path}/context`, signal) : Promise.resolve(null),
      ]);
      return { knowledge, context };
    },
    [api, entityId, acting, known],
  );
  const { resource, retry, reread } = useResource(entityId, load);
  useRereadOn(revision, reread);
  const canReadSheet =
    (effectivePerspective === 'DM' && ['character', 'npc', 'creature'].includes(kind)) ||
    (kind === 'character' && effectivePerspective === `CHARACTER:${entityId}`);
  const visible = resource.status === 'ready' ? resource.value.context?.context.visibleState : null;
  const names = distinctNames(t, directory);
  const fullSheet = canReadSheet && (
    <div className="sheet-access">
      <button className="primary-button" aria-haspopup="dialog" onClick={onOpenSheet}>
        <PlayerActionGlyph name="character" />
        {t('Full character sheet')}
      </button>
    </div>
  );
  const illustrations = (
    <EntityImages entityId={entityId} kind={kind} name={name ?? unidentifiedName(t, kind)} />
  );
  return (
    <>
      <header className={`details-header${plate.held ? ' details-header--plate' : ''}`}>
        {plate.held ? (
          <span className="details-plate" aria-hidden="true">
            {plate.url && <img src={plate.url} alt="" draggable={false} />}
          </span>
        ) : (
          <Medallion image={image} kind={kind} size="xl" />
        )}
        <div className="details-title">
          {!bookCard && <p className="eyebrow">{t('A closer look')}</p>}
          <h2>{name ?? unidentifiedName(t, kind)}</h2>
          <p className="entity-kind">{t(kind)}</p>
        </div>
        <IconButton
          glyph="close"
          className="details-close"
          label={t('Close details')}
          onClick={onClose}
        />
      </header>
      {resource.status !== 'ready' ? (
        <StatusPanel
          state={resource.status}
          label={resource.status === 'error' ? resource.message : t('Loading entity details…')}
          onRetry={retry}
        />
      ) : (
        <>
          {bookCard && fullSheet}
          {resource.value.context && visible && (
            <>
              <ul className="details-facts">
                <li className={visible.present ? 'is-present' : ''}>
                  <Glyph name={visible.present ? 'look' : 'hidden'} />
                  {visible.present ? t('Present in your surroundings') : t('Known, but not here')}
                </li>
                {visible.hitPoints && (
                  <li>
                    <Glyph name="hit-points" />
                    {t('Hit points: {current} / {max}', {
                      current: visible.hitPoints.current,
                      max: visible.hitPoints.max,
                    })}
                  </li>
                )}
                {visible.distanceFt !== undefined && (
                  <li>
                    <Glyph name="move" />
                    {t('Distance: {feet} ft', { feet: visible.distanceFt })}
                  </li>
                )}
              </ul>
              <ContextActions
                api={api}
                context={resource.value.context}
                directory={directory}
                knowledge={knowledge}
                canAct={canAct}
                locked={locked}
                revision={revision}
                conversing={conversing}
                onShowConversation={onShowConversation}
                onRun={onRun}
              />
            </>
          )}
          {resource.value.knowledge && (
            <Leads
              bookCard={bookCard}
              knowledge={resource.value.knowledge}
              entityId={entityId}
              names={names}
              onSelect={onSelect}
            />
          )}
          {effectivePerspective === 'DM' && kind === 'npc' && profileEditing && name !== null && (
            <NpcProfile entityId={entityId} name={name} editing={profileEditing} />
          )}
          {/* An NPC's shop (docs/adr/0057-encounters-maps-loot.md §8). */}
          {effectivePerspective === 'DM' && kind === 'npc' && (
            <NpcShop api={api} npcId={entityId} locked={locked} revision={revision} onRun={onRun} />
          )}
          {/* The DM's hand on it (docs/adr/0058-campaign-content.md §1); a character is the builder's. */}
          {effectivePerspective === 'DM' && kind !== 'character' && name !== null && (
            <ChangeByHand
              api={api}
              entity={{ entityId, kind, name }}
              directory={directory}
              revision={revision}
              locked={locked}
              onRun={(command) => {
                onRun({ kind: 'command', command });
              }}
            />
          )}
          {effectivePerspective === 'DM' && kind === 'npc' && (
            <PerformNpc
              api={api}
              npcId={entityId}
              npcName={name ?? entityId}
              directory={directory}
              presentIds={presentIds}
            />
          )}
          {bookCard ? (
            <details key={entityId} className="disclosure card-illustrations">
              <summary>
                <PlayerActionGlyph name="picture" />
                {t('Illustrations')}
              </summary>
              {illustrations}
            </details>
          ) : (
            illustrations
          )}
          <details className="disclosure">
            <summary>
              <PlayerActionGlyph name="evidence" />
              {t('Full knowledge')}
            </summary>
            <KnowledgeCards knowledge={resource.value.knowledge?.knowledge ?? []} />
          </details>
          {!bookCard && fullSheet}
        </>
      )}
    </>
  );
}

/**
 * Leads from what this perspective knows: the related people, things and places to explore, and
 * contradictions to look at. Nothing is shown when there is neither (no heading over nothing).
 */
function Leads({
  bookCard,
  knowledge,
  entityId,
  names,
  onSelect,
}: {
  readonly bookCard: boolean;
  readonly knowledge: EntityKnowledgeResponse;
  readonly entityId: string;
  readonly names: ReadonlyMap<string, string>;
  readonly onSelect: (entityId: string, kind: EntityKind) => void;
}) {
  const t = useT();
  const related = knowledge.relatedEntities.filter((entity) => entity.entityId !== entityId);
  const contradictions = knowledge.knowledge.filter(
    (record) => record.knowledgeType === 'CONTRADICTION',
  );
  if (related.length === 0 && contradictions.length === 0) return null;
  return (
    <section className="related-leads" aria-label={t('Related leads')}>
      <h3>{t('Follow a lead')}</h3>
      {related.length > 0 && (
        <div className="lead-buttons">
          {related.map((entity) => (
            <button
              key={entity.entityId}
              aria-label={
                bookCard
                  ? t('Explore {place}', { place: names.get(entity.entityId) ?? entity.name })
                  : undefined
              }
              onClick={() => {
                onSelect(entity.entityId, entity.kind);
              }}
            >
              <PlayerActionGlyph name={bookCard ? kindGlyph(entity.kind) : 'travel'} />
              {bookCard
                ? (names.get(entity.entityId) ?? entity.name)
                : t('Explore {place}', { place: names.get(entity.entityId) ?? entity.name })}
            </button>
          ))}
        </div>
      )}
      {contradictions.map((record) => (
        <div className="contradiction-highlight" key={record.knowledgeId}>
          <KnowledgeBadge type="CONTRADICTION" />
          <p>{record.statement}</p>
        </div>
      ))}
    </section>
  );
}
