import { HIDDEN_TURN, type EncounterView, type PlayerAssetView } from '@ltw/contracts';
import { useT } from '@ltw/ui';
import { useId, useLayoutEffect, useRef } from 'react';

import { Medallion } from '../../visual/medallion.tsx';
import { IconButton } from '../../visual/icon-button.tsx';
import { useScrollEdges } from '../../visual/scroll-edges.ts';
import { HpBar } from '../board/token.tsx';
import { temporaryWords } from '../hit-point-words.ts';
import { splitLabel, useCombatantLabels } from '../labels.ts';

/**
 * The encounter's anchor (ADR 0028 §1, docs/STAGE_320_DESIGN.md §5.5): the turn order as
 * portraits, each with its initiative total and hit points only when the projection carries
 * them and whoever acts highlighted, the round at the right, and beneath it whose turn it is
 * and the viewer's own hit points. It never announces: turn changes are the turn banner's.
 */
export function InitiativeStrip({
  encounter,
  actorId,
  imageOf,
  followTurn = false,
}: {
  readonly encounter: EncounterView;
  readonly actorId: string | null;
  readonly imageOf: (entityId: string) => PlayerAssetView | null;
  readonly followTurn?: boolean;
}) {
  const t = useT();
  const self = encounter.combatants.find((entry) => entry.entity.entityId === actorId);
  const labelOf = useCombatantLabels(encounter);
  const myTurn = self !== undefined && encounter.currentCombatantId === actorId;
  const window = encounter.reactionWindow;
  const currentName =
    encounter.currentCombatantId === HIDDEN_TURN
      ? t('the DM')
      : labelOf(encounter.currentCombatantId);
  // A long order scrolls inside the band; its edges fade where more of it hides (Stage 605).
  const list = useRef<HTMLOListElement>(null);
  const listId = useId();
  const orderKey = encounter.order.join(' ');
  const edges = useScrollEdges(list, orderKey);
  useLayoutEffect(() => {
    const strip = list.current;
    const active = strip?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!followTurn || !strip || !active) return;
    const reveal = () => {
      if (!strip.clientWidth) return;
      const bounds = strip.getBoundingClientRect();
      const card = active.getBoundingClientRect();
      if (card.left < bounds.left + 8) strip.scrollLeft += card.left - bounds.left - 8;
      else if (card.right > bounds.right - 8) strip.scrollLeft += card.right - bounds.right + 8;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(strip);
    observer.observe(active);
    return () => {
      observer.disconnect();
    };
  }, [followTurn, encounter.currentCombatantId, orderKey]);
  // A creature the viewer's character commands (ADR 0044 §7): its turn is the viewer's to run.
  const commanded =
    actorId !== null &&
    encounter.combatants.find((c) => c.entity.entityId === encounter.currentCombatantId)
      ?.commandedBy?.entityId === actorId;
  const round = <p className="round-mark">{t('Round {round}', { round: encounter.round })}</p>;
  const turnPage = (forward: boolean) => {
    const strip = list.current;
    if (!strip) return;
    const bounds = strip.getBoundingClientRect();
    const cards = Array.from(strip.children);
    const next = forward
      ? cards.find((card) => card.getBoundingClientRect().right > bounds.right + 1)
      : cards.reverse().find((card) => card.getBoundingClientRect().left < bounds.left - 1);
    const card = next?.getBoundingClientRect();
    if (card)
      strip.scrollLeft += forward ? card.left - bounds.left - 8 : card.right - bounds.right + 8;
    else strip.scrollLeft = forward ? strip.scrollWidth : 0;
  };
  return (
    <div
      className="encounter-anchor"
      role="status"
      aria-live="off"
      aria-label={t('Encounter anchor')}
    >
      <div className="initiative-band">
        {/* Focusable, so a keyboard can scroll a long order on a narrow screen. */}
        <ol
          ref={list}
          id={listId}
          className="initiative"
          aria-label={t('Turn order')}
          tabIndex={0}
          data-more-before={edges.before || undefined}
          data-more-after={edges.after || undefined}
        >
          {encounter.order.map((entityId) => {
            const combatant = encounter.combatants.find(
              (entry) => entry.entity.entityId === entityId,
            );
            const acting = entityId === encounter.currentCombatantId;
            // An object takes no turn (docs/adr/0048-hit-points.md §5): it is not in the order.
            if (!combatant || combatant.object) return null;
            // An unnamed combatant's number rides on its portrait; the words wrap beneath.
            const label = labelOf(entityId);
            const { words, number } = splitLabel(label);
            return (
              <li
                key={entityId}
                className={`initiative-entry initiative-entry--${combatant.side}${acting ? ' is-current' : ''}`}
                aria-current={acting ? 'step' : undefined}
              >
                <span className="initiative-portrait">
                  <Medallion
                    image={imageOf(entityId)}
                    kind={combatant.entity.kind}
                    size="sm"
                    tone={combatant.side}
                    condition={
                      combatant.state === 'dead'
                        ? 'dead'
                        : combatant.state === 'down'
                          ? 'unconscious'
                          : null
                    }
                  />
                  {combatant.initiative && (
                    <span className="initiative-total">
                      <span className="visually-hidden">{t('Initiative')} </span>
                      {combatant.initiative.total}
                    </span>
                  )}
                  {/* Two Goblin Warriors are told apart even beside their Initiative totals. */}
                  {number && (
                    <span
                      className={`initiative-number${combatant.initiative ? ' beside-total' : ''}`}
                      aria-hidden="true"
                    >
                      {number}
                    </span>
                  )}
                </span>
                {number ? (
                  <span className="initiative-name">
                    <span className="visually-hidden">{label}</span>
                    <span aria-hidden="true">{words}</span>
                  </span>
                ) : (
                  <span className="initiative-name">{label}</span>
                )}
                {combatant.hitPoints && <HpBar hitPoints={combatant.hitPoints} />}
              </li>
            );
          })}
        </ol>
        {followTurn ? (
          <div className="initiative-pages">
            {round}
            {(edges.before || edges.after) && (
              <div className="initiative-arrows">
                <IconButton
                  glyph="chevron-left"
                  label={t('Earlier in the turn order')}
                  aria-controls={listId}
                  disabled={!edges.before}
                  onClick={() => {
                    turnPage(false);
                  }}
                />
                <IconButton
                  glyph="chevron-right"
                  label={t('Later in the turn order')}
                  aria-controls={listId}
                  disabled={!edges.after}
                  onClick={() => {
                    turnPage(true);
                  }}
                />
              </div>
            )}
          </div>
        ) : (
          round
        )}
      </div>
      <p className="anchor-caption">
        <span>{t('Turn: {name}', { name: currentName })}</span>
        {self?.hitPoints && (
          <span>
            {t('You: {current} / {max} HP', {
              current: self.hitPoints.current,
              max: self.hitPoints.max,
            })}
            {temporaryWords(t, self.hitPoints) && ` ${String(temporaryWords(t, self.hitPoints))}`}
          </span>
        )}
        {self && !myTurn && !window && (
          <span className={commanded ? 'muted' : 'muted anchor-wait'}>
            {commanded
              ? t('{name} is yours to run this turn.', { name: currentName })
              : t('Waiting for {name}; the DM runs creature turns.', { name: currentName })}
          </span>
        )}
        {window && actorId !== null && window.choices.length === 0 && (
          <span className="muted" role="status">
            {t('Waiting for reactions to resolve.')}
          </span>
        )}
      </p>
    </div>
  );
}
