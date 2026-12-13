import { useT } from '@ltw/ui';
import { useContext, useEffect, useRef, type ReactNode } from 'react';

import { SectionSpread } from '../book/section-spread.tsx';
import { CampaignThemeContext } from '../visual/campaign-themes/index.ts';
import { PlayerCheckCall } from '../dice/player-check-call.tsx';
import { Glyph } from '../visual/glyph.tsx';
import type { GlyphName } from '../visual/ui-kit-names.ts';
import { sheetElementId, type SheetId } from './use-shell.ts';

/**
 * One of the dock's sections (docs/STAGE_320_DESIGN.md §5.1): it takes the whole stage, the dock
 * staying in reach under it, and closes by its Close button, by Escape or by its dock button. A
 * closed sheet stays mounted and `hidden`, so drafts, choices and unsubmitted intent survive both
 * closing and every live refresh (ADR 0033). Opening moves focus into it; closing returns focus
 * to its dock button.
 */
export function Sheet({
  id,
  title,
  glyph,
  open,
  fullBook = false,
  backToBook = false,
  showPlayerAsks = false,
  onClose,
  children,
}: {
  readonly id: SheetId;
  readonly title: string;
  readonly glyph: GlyphName;
  readonly open: boolean;
  readonly fullBook?: boolean;
  readonly backToBook?: boolean;
  readonly showPlayerAsks?: boolean;
  readonly onClose: () => void;
  readonly children: ReactNode;
}) {
  const t = useT();
  const ref = useRef<HTMLElement>(null);
  const shown = useRef(open);
  useEffect(() => {
    if (open && !shown.current) ref.current?.focus({ preventScroll: true });
    shown.current = open;
  }, [open]);
  const titleId = `${sheetElementId(id)}-title`;
  const closeLabel = t('Close {name}', { name: title });
  const lighthouse = useContext(CampaignThemeContext) === 'lighthouse';
  const indexed = lighthouse && !fullBook && id !== 'places' && id !== 'dice';
  const header = fullBook ? (
    <h2 className="visually-hidden" id={titleId}>
      {title}
    </h2>
  ) : (
    <header className="sheet-header">
      <Glyph name={glyph} className="sheet-glyph" />
      <h2 id={titleId}>{title}</h2>
      <button
        type="button"
        className="sheet-close"
        aria-label={backToBook ? closeLabel + ' · ' + t('Back to book') : closeLabel}
        title={backToBook ? t('Back to book') : closeLabel}
        onClick={onClose}
      >
        {backToBook && <Glyph name="chevron-left" />}
        <span className={backToBook ? 'sheet-back-word' : 'sheet-close-word'} aria-hidden="true">
          {t(backToBook ? 'Back to book' : 'Close')}
        </span>
        {!backToBook && <Glyph name="close" />}
      </button>
    </header>
  );
  const call = open && showPlayerAsks && <PlayerCheckCall />;
  return (
    <section
      ref={ref}
      id={sheetElementId(id)}
      className={`sheet sheet--${id}`}
      data-printed={lighthouse && !fullBook && id !== 'places' ? id : undefined}
      data-full-book={fullBook || undefined}
      aria-labelledby={titleId}
      tabIndex={-1}
      hidden={!open}
    >
      {indexed ? (
        <SectionSpread open={open} header={header}>
          {call}
          {children}
        </SectionSpread>
      ) : (
        <>
          {header}
          {call}
          <div className="sheet-body">{children}</div>
        </>
      )}
    </section>
  );
}
