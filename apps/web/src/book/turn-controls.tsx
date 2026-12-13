import { useT } from '@ltw/ui';
import { Glyph } from '../visual/glyph.tsx';

interface Props {
  readonly screen: number;
  readonly screens: number;
  readonly page: number;
  readonly pages: number;
  readonly previous: boolean;
  readonly next: boolean;
  readonly chapterEnd: boolean;
  readonly iconOnly: boolean;
  readonly back: () => void;
  readonly forward: () => void;
  readonly path: () => void;
}

/** Reserve both captions in the same place without printing the other one. */
function TurnLabel({ label, reserve }: { readonly label: string; readonly reserve: string }) {
  return (
    <span className="dmb-turn-label">
      <span>{label}</span>
      <span aria-hidden="true" data-caption={reserve} />
    </span>
  );
}

/** Folio numbers and the next leaf share the lower margin of the master's reading page. */
export function TurnControls({
  screen,
  screens,
  page,
  pages,
  previous,
  next,
  chapterEnd,
  iconOnly,
  back,
  forward,
  path,
}: Props) {
  const t = useT();
  const atEnd = screen >= screens - 1;
  const folio =
    page === 0
      ? t('The chapter opens · {pages} pages', { pages })
      : t('Page {number} of {pages}', { number: page, pages });
  const part = (number: number) =>
    ' · ' + t('part {number} of {parts}', { number, parts: screens });
  const more = t('Read on');
  const nextLeaf = t(next && chapterEnd ? 'Next chapter' : 'Next page');
  const backLabel = t('Turn back');
  const forwardLabel = atEnd ? nextLeaf : more;
  return (
    <div className="dmb-turn">
      <button
        type="button"
        className="dmb-button"
        disabled={screen === 0 && !previous}
        aria-label={backLabel}
        title={iconOnly ? backLabel : undefined}
        onClick={back}
      >
        {iconOnly ? (
          <span className="glyph dmb-turn-arrow dmb-turn-arrow--back" aria-hidden="true" />
        ) : (
          <Glyph name="chevron-left" />
        )}
      </button>
      <p className="dmb-turn-count">
        <TurnLabel
          label={screens > 1 ? folio + part(screen + 1) : folio}
          reserve={folio + part(screens)}
        />
      </p>
      {!iconOnly && chapterEnd && (
        <button
          type="button"
          className="dmb-button"
          disabled={!atEnd}
          aria-hidden={!atEnd || undefined}
          onClick={path}
        >
          {t('The path')}
        </button>
      )}
      <button
        type="button"
        className="dmb-button dmb-button--main"
        disabled={atEnd && !next}
        aria-label={iconOnly ? forwardLabel : undefined}
        title={iconOnly ? forwardLabel : undefined}
        onClick={forward}
      >
        {iconOnly ? (
          <span className="glyph dmb-turn-arrow" aria-hidden="true" />
        ) : (
          <>
            <TurnLabel label={forwardLabel} reserve={atEnd ? more : nextLeaf} />
            <Glyph name="chevron-right" />
          </>
        )}
      </button>
    </div>
  );
}
