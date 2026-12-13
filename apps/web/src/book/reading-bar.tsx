import { useT } from '@ltw/ui';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Glyph } from '../visual/glyph.tsx';
import { useReadingSlots } from './reading-slots.tsx';

/** Wide pages expose their bookmarks; compact pages open the same list from the book tab. */
export function ReadingBar({
  page,
  children,
  home,
}: {
  readonly page: string;
  readonly children?: ReactNode;
  readonly home?: { id: string; label: string; open: () => void };
}) {
  const t = useT();
  const slots = useReadingSlots();
  const id = useId();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const pages = useRef<HTMLDivElement>(null);
  const pointed = useRef<HTMLElement | null>(null);
  const markPointer = (control: HTMLElement | null) => {
    if (pointed.current === control) return;
    pointed.current?.removeAttribute('data-reading-hover');
    control?.setAttribute('data-reading-hover', '');
    pointed.current = control;
  };
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (event.target instanceof Node && !pages.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (
        event.key !== 'Escape' ||
        event.defaultPrevented ||
        document.querySelector('dialog:modal')
      )
        return;
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus({ preventScroll: true });
    };
    const wide = window.matchMedia('(min-width: 60rem)');
    const resized = () => {
      if (wide.matches) setOpen(false);
    };
    wide.addEventListener('change', resized);
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', escape, true);
    return () => {
      wide.removeEventListener('change', resized);
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', escape, true);
    };
  }, [open]);
  return (
    <div
      className="reading-bar"
      onPointerMove={(event) => {
        const control =
          event.pointerType === 'mouse' && event.target instanceof Element
            ? event.target.closest<HTMLElement>('button, summary')
            : null;
        markPointer(control);
      }}
      onPointerLeave={(event) => {
        // WebKit can move hit testing to the view transition while the pointer stays put.
        if (document.documentElement.hasAttribute('data-folio-turn') && pointed.current) {
          const { left, right, top, bottom } = pointed.current.getBoundingClientRect();
          if (
            event.clientX >= left &&
            event.clientX < right &&
            event.clientY >= top &&
            event.clientY < bottom
          )
            return;
        }
        markPointer(null);
      }}
    >
      <div className="reading-pages" ref={pages} data-expanded={open || undefined}>
        {home ? (
          <button
            id={home.id}
            type="button"
            className="reading-home"
            aria-label={home.label}
            title={home.label}
            onClick={home.open}
          >
            <Glyph name="chapter" />
            <span>{t('Book')}</span>
          </button>
        ) : (
          <>
            <button
              ref={trigger}
              type="button"
              className="reading-picker"
              aria-label={t('Book sections: {page}', { page })}
              aria-expanded={open}
              aria-controls={id}
              onClick={() => {
                setOpen(!open);
              }}
            >
              <Glyph name="chapter" />
              <span className="reading-current">{page}</span>
              <span className="reading-book-word">{t('Book')}</span>
              <Glyph name="chevron-down" />
            </button>
            <div
              id={id}
              className="reading-bookmarks"
              onClick={(event) => {
                if (open && event.target instanceof Element && event.target.closest('button')) {
                  setOpen(false);
                  trigger.current?.focus({ preventScroll: true });
                }
              }}
            >
              {children}
            </div>
          </>
        )}
      </div>
      <div className="reading-dock" ref={slots?.setDock} />
      <div className="reading-settings" ref={slots?.setSettings} />
    </div>
  );
}
