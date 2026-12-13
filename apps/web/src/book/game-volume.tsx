import { StatusPanel, useT } from '@ltw/ui';

import { Sheet } from '../shell/sheet.tsx';
import type { Shell, SheetId } from '../shell/use-shell.ts';
import { ReadingBar } from './reading-bar.tsx';
import type { DmBook } from './use-book.ts';

export function gameSurface(bound: boolean, sheet: SheetId | null, battle: boolean) {
  if (!bound) return undefined;
  if (sheet === 'places') return 'atlas';
  return battle && sheet === null ? 'battle' : 'book';
}

/** Keep the binding on screen while the campaign text is being read. */
export function BookFlyleaf({ book, shell }: { readonly book: DmBook; readonly shell: Shell }) {
  const t = useT();
  return (
    <Sheet
      id="book"
      title={t('Book')}
      glyph="chapter"
      open={shell.sheet === 'book'}
      fullBook={shell.masterEdition}
      onClose={shell.closeSheet}
    >
      {book.status === 'ready' ? (
        <p className="muted-line">{t('This campaign has no book to read here.')}</p>
      ) : (
        <StatusPanel
          state={book.status}
          label={
            book.status === 'error'
              ? t('Could not open the campaign book.')
              : t('Opening the campaign book…')
          }
          onRetry={book.reread}
        />
      )}
    </Sheet>
  );
}

/** Home pages supply their own bookmarks. Every other page uses the same binding. */
export function VolumeNavigation({
  home,
  shell,
}: {
  readonly home: 'book' | 'player-book' | null;
  readonly shell: Shell;
}) {
  const t = useT();
  return (
    <>
      {home && shell.sheet !== home && (
        <ReadingBar
          page={t('Book')}
          home={{
            id: 'dock-' + home,
            label: t(home === 'player-book' ? 'Player’s book' : 'Book'),
            open: () => {
              shell.openSheet(home);
            },
          }}
        />
      )}
    </>
  );
}
