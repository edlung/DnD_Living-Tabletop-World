import { useT } from '@ltw/ui';
import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';

import { useScrollEdges } from '../visual/scroll-edges.ts';

/**
 * The selection's drawer: the details of what is chosen. Its edge fades where more of them lies
 * beyond it (ui-layout-audit scroll-edge-cut): a long character's details run past a phone's
 * screen, and a cut without a fade reads as their end.
 */
export function DetailPanel({
  entityId,
  panelRef,
  hidden,
  bookCard,
  name,
  onClose,
  contentKey,
  children,
}: {
  readonly entityId: string | undefined;
  readonly panelRef: RefObject<HTMLElement | null>;
  readonly hidden: boolean;
  readonly bookCard: boolean;
  readonly name: string | undefined;
  readonly onClose: () => void;
  /** What it shows: its edges are measured again when that changes. */
  readonly contentKey: string;
  readonly children: ReactNode;
}) {
  const t = useT();
  const edges = useScrollEdges(panelRef, contentKey, 'y');
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const card = dialog.current;
    if (!card) return;
    if (hidden && card.open) card.close();
    if (!hidden && !card.open) card.showModal();
  }, [bookCard, hidden]);
  useLayoutEffect(() => {
    if (bookCard && !hidden && panelRef.current) {
      panelRef.current.scrollTop = 0;
    }
  }, [bookCard, hidden, entityId, panelRef]);
  if (bookCard)
    return (
      <dialog
        ref={dialog}
        className="entity-folio"
        aria-label={name ?? t('Entity details')}
        onCancel={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }}
        onClick={(event) => {
          if (event.target === dialog.current) onClose();
        }}
      >
        <article
          ref={panelRef}
          className="entity-folio-page"
          tabIndex={-1}
          data-more-before={edges.before || undefined}
          data-more-after={edges.after || undefined}
        >
          {children}
        </article>
      </dialog>
    );
  return (
    <aside
      ref={panelRef}
      className="detail-panel"
      aria-label={t('Entity details')}
      tabIndex={-1}
      hidden={hidden}
      data-more-before={edges.before ? '' : undefined}
      data-more-after={edges.after ? '' : undefined}
    >
      {children}
    </aside>
  );
}
