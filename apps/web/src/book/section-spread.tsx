import { useT } from '@ltw/ui';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Glyph } from '../visual/glyph.tsx';

/** The contents are taken from the tools actually printed for this reader, including live changes. */
export function SectionSpread({
  open,
  header,
  children,
}: {
  open: boolean;
  header: ReactNode;
  children: ReactNode;
}) {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  const [headings, setHeadings] = useState<{ el: HTMLElement; title: string }[]>([]);
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  useEffect(() => {
    const page = ref.current;
    if (!open || !page) return;
    const read = () => {
      const topics = [...page.querySelectorAll<HTMLElement>('h3')]
        .filter(
          (el) =>
            el.getClientRects().length > 0 &&
            el.innerText.trim() &&
            !el.closest('[aria-hidden="true"],.visually-hidden'),
        )
        .map((el) => ({ el, title: el.innerText.trim() }));
      setHeadings((last) =>
        last.length === topics.length &&
        last.every((el, i) => el.el === topics[i]?.el && el.title === topics[i].title)
          ? last
          : topics,
      );
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(page, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['hidden', 'open'],
    });
    return () => {
      observer.disconnect();
    };
  }, [open]);
  useEffect(() => {
    if (!open) setExpanded(false);
  }, [open]);
  return (
    <div className="sheet-body edition-spread">
      <aside className="edition-contents">
        {header}
        <div className="edition-illustration" aria-hidden="true" />
        {headings.length > 1 && (
          <nav
            aria-label={t('In this section')}
            className="edition-index"
            data-expanded={expanded || undefined}
          >
            <button
              type="button"
              className="edition-index-toggle"
              aria-expanded={expanded}
              aria-controls={id}
              onClick={() => {
                setExpanded(!expanded);
              }}
            >
              <Glyph name="chapter" />
              {t('In this section')}
              <Glyph name="chevron-down" />
            </button>
            <ol id={id}>
              {headings.map(({ el, title }, i) => (
                <li key={i}>
                  <button
                    type="button"
                    aria-label={t('Go to: {title}', { title })}
                    onClick={() => {
                      setExpanded(false);
                      el.tabIndex = -1;
                      el.focus({ preventScroll: true });
                      el.scrollIntoView({ block: 'start', behavior: 'instant' });
                    }}
                  >
                    {title}
                    <Glyph name="chevron-right" />
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        )}
      </aside>
      <div ref={ref} className="edition-manuscript">
        {children}
      </div>
    </div>
  );
}
