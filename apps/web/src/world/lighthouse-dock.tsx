import { useT } from '@ltw/ui';
import { createPortal } from 'react-dom';

import { useReadingSlots } from '../book/reading-slots.tsx';
import { useDiceTable } from '../dice/table.tsx';
import type { SheetId, Shell } from '../shell/use-shell.ts';
import { PlayerActionGlyph } from '../visual/glyph.tsx';
import type { GlyphName } from '../visual/ui-kit-names.ts';

interface Action {
  readonly id: string;
  readonly label: string;
  readonly short?: string;
  readonly glyph: GlyphName;
  readonly run: () => void;
  readonly sheet?: SheetId;
  readonly active?: boolean;
  readonly dialog?: boolean;
  readonly count?: number;
  readonly status?: string;
}

export function LighthouseDock({
  shell,
  battlefield,
  ownTurn,
  onTable,
  onHero,
}: {
  readonly shell: Shell;
  readonly battlefield: boolean;
  readonly ownTurn: boolean;
  readonly onTable: () => void;
  readonly onHero: () => void;
}) {
  const t = useT();
  const reading = useReadingSlots()?.dock;
  const table = useDiceTable();
  const requests =
    table?.requests.status === 'ready'
      ? table.requests.value.requests.filter((r) => r.status === 'open').length
      : 0;
  const primary: Action[] = [
    {
      id: 'player-book',
      sheet: 'player-book',
      label: t('Player’s book'),
      short: t('Book'),
      glyph: 'chapter',
      run: () => {
        shell.openSheet('player-book');
      },
    },
    {
      id: 'scene',
      label: t(battlefield ? 'Battlefield' : 'Scene'),
      short: t(battlefield ? 'Battle' : 'Scene'),
      glyph: battlefield ? 'encounter' : 'look',
      active: shell.sheet === null,
      run: onTable,
      ...(ownTurn ? { status: t('Your turn') } : {}),
    },
    {
      id: 'character',
      label: t('Character'),
      short: t('My hero'),
      glyph: 'character',
      dialog: true,
      run: onHero,
    },
    {
      id: 'dice',
      sheet: 'dice',
      label: t('Dice'),
      glyph: 'roll',
      count: requests,
      status: requests ? t('Checks the DM asked for: {count}', { count: requests }) : '',
      run: () => {
        if (shell.sheet === 'dice') shell.closeSheet();
        else if (shell.sheet === 'player-book') shell.openSheetFromBook('dice');
        else shell.openSheet('dice');
      },
    },
  ];
  const button = (item: Action) => (
    <button
      type="button"
      id={'dock-' + item.id}
      className="dock-button"
      aria-label={item.label}
      title={item.label}
      aria-expanded={item.sheet ? shell.sheet === item.sheet : undefined}
      aria-controls={item.sheet ? 'sheet-' + item.sheet : undefined}
      aria-pressed={item.active}
      aria-haspopup={item.dialog ? 'dialog' : undefined}
      aria-describedby={item.status ? 'dock-status-' + item.id : undefined}
      data-waiting={item.status ? '' : undefined}
      onClick={() => {
        item.run();
      }}
    >
      <PlayerActionGlyph name={item.glyph} />
      <span className="dock-label">{item.label}</span>
      <span className="dock-short">{item.short ?? item.label}</span>
      {!!item.count && (
        <b className="player-dock-count" aria-hidden="true">
          {item.count}
        </b>
      )}
      {item.status && (
        <span id={'dock-status-' + item.id} className="visually-hidden">
          {item.status}
        </span>
      )}
    </button>
  );
  const dock = (
    <nav className="dock player-dock" aria-label={t('World tools')}>
      <ul className="dock-items">
        {primary
          .filter(
            (item) =>
              !reading ||
              (shell.sheet === 'player-book' ? item.id === 'dice' : item.id !== 'player-book'),
          )
          .map((item) => (
            <li key={item.id}>{button(item)}</li>
          ))}
      </ul>
    </nav>
  );
  return reading ? createPortal(dock, reading) : dock;
}
