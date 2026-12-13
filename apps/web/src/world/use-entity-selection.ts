import type { EntityKind, EntityRef } from '@ltw/contracts';
import { useCallback, useEffect, useRef, useState } from 'react';
import { focusOn } from '../shell/use-shell.ts';

/** Keep a closed card's contents mounted. The native dialog restores its opener itself. */
export function useEntitySelection(native: boolean, onSelect: () => void) {
  const [shown, setShown] = useState<Pick<EntityRef, 'entityId' | 'kind'> | null>(null);
  const [open, setOpen] = useState(false);
  const details = useRef<HTMLElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const show = useCallback((entityId: string, kind: EntityKind) => {
    setShown({ entityId, kind });
    setOpen(true);
  }, []);
  function select(entityId: string, kind: EntityKind) {
    if (!open)
      opener.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    onSelect();
    show(entityId, kind);
  }
  function dismiss() {
    setOpen(false);
  }
  function closeDetails() {
    dismiss();
    if (!native && !focusOn(opener.current)) document.getElementById('world-main')?.focus();
  }
  useEffect(() => {
    if (open) details.current?.focus({ preventScroll: true });
  }, [open]);
  return { select, show, dismiss, closeDetails, details, shown, selected: open ? shown : null };
}
