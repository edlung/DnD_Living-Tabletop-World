import { PlayerActionGlyph } from '../visual/glyph.tsx';
import type { EntityRef } from '@ltw/contracts';
import { useT } from '@ltw/ui';
import { useContext, useId, useLayoutEffect, useRef } from 'react';

import type { WorldApi } from '../api/client.ts';
import { CampaignThemeContext } from '../visual/campaign-themes/index.ts';
import { TextSizeChoice } from '../comforts/text-size.tsx';
import { RandomTables } from '../library/random-tables.tsx';
import { Sheet } from '../shell/sheet.tsx';
import type { Shell } from '../shell/use-shell.ts';
import { unlockAudio } from './audio.ts';
import { AskForCheck, CheckRoller } from './check-forms.tsx';
import { Requests, RollLog } from './requests-log.tsx';
import { RollBuilder } from './roll-builder.tsx';
import { changeDiceSettings, useDiceSettings, type DiceSettings } from './settings.ts';
import { useDiceTable } from './table.tsx';

const MOTION_WORDS: Readonly<Record<DiceSettings['motion'], string>> = {
  auto: 'As my system prefers',
  on: 'Always',
  off: 'Never (results only)',
};

function DiceSettingsForm() {
  const t = useT();
  const settings = useDiceSettings();
  const ids = useId();
  return (
    <details className="disclosure dice-settings">
      <summary>
        <PlayerActionGlyph name="settings" />
        {t('This screen: sound, motion, text size')}
      </summary>
      {/* The size of this screen's text (docs/adr/0072-keepsakes.md §3). */}
      <TextSizeChoice id={`${ids}-text`} />
      <label className="dice-toggle">
        <input
          type="checkbox"
          checked={settings.sound}
          onChange={(event) => {
            unlockAudio();
            changeDiceSettings({ sound: event.target.checked });
          }}
        />
        <span>{t('Sound of the dice')}</span>
      </label>
      <label htmlFor={`${ids}-volume`}>{t('Volume')}</label>
      <input
        id={`${ids}-volume`}
        type="range"
        min={0}
        max={100}
        step={5}
        value={Math.round(settings.volume * 100)}
        disabled={!settings.sound}
        onChange={(event) => {
          changeDiceSettings({ volume: Number(event.target.value) / 100 });
        }}
      />
      <label htmlFor={`${ids}-motion`}>{t('Dice rolling across the screen')}</label>
      <select
        id={`${ids}-motion`}
        value={settings.motion}
        onChange={(event) => {
          changeDiceSettings({ motion: event.target.value as DiceSettings['motion'] });
        }}
      >
        {(Object.keys(MOTION_WORDS) as DiceSettings['motion'][]).map((motion) => (
          <option key={motion} value={motion}>
            {t(MOTION_WORDS[motion])}
          </option>
        ))}
      </select>
      {/* The table's sound on this screen (docs/adr/0059-atmosphere.md §1, §3). */}
      <label className="dice-toggle">
        <input
          type="checkbox"
          checked={settings.atmosphere}
          onChange={(event) => {
            unlockAudio();
            changeDiceSettings({ atmosphere: event.target.checked });
          }}
        />
        <span>{t('The table’s sound: ambience and music')}</span>
      </label>
      <label htmlFor={`${ids}-atmosphere`}>{t('Volume of the table’s sound')}</label>
      <input
        id={`${ids}-atmosphere`}
        type="range"
        min={0}
        max={100}
        step={5}
        value={Math.round(settings.atmosphereVolume * 100)}
        disabled={!settings.atmosphere}
        onChange={(event) => {
          changeDiceSettings({ atmosphereVolume: Number(event.target.value) / 100 });
        }}
      />
    </details>
  );
}

/**
 * The Dice sheet (Stage 510): the DM's requests (to answer, or the DM's own to follow), a free
 * roll, a check from the sheet, the DM's ask, the latest rolls and the viewer's sound and motion.
 */
export function DicePanel({
  api,
  shell,
  characters,
}: {
  readonly api: WorldApi;
  readonly shell: Shell;
  readonly characters: readonly EntityRef[];
}) {
  const inPersonBook = useContext(CampaignThemeContext) === 'lighthouse';
  const rollPage = useRef<HTMLDivElement>(null);
  const logPage = useRef<HTMLDivElement>(null);
  const leafIds = useId();
  useLayoutEffect(() => {
    if (inPersonBook && shell.sheet === 'dice' && rollPage.current) {
      const paper = rollPage.current.closest('.sheet-body');
      if (paper) paper.scrollTop = 0;
      rollPage.current.scrollTop = 0;
    }
  }, [inPersonBook, shell.sheet]);
  const t = useT();
  const table = useDiceTable();
  return (
    <Sheet
      id="dice"
      title={t('Dice')}
      glyph="roll"
      open={shell.sheet === 'dice'}
      backToBook={shell.returnsToPlayerBook}
      onClose={shell.closeSheet}
    >
      <div className="dice-panel">
        {inPersonBook && (
          <nav className="dice-page-index" aria-label={t('In this section')}>
            {(
              [
                [rollPage, 'roll', 'Roll dice', '-roll'],
                [logPage, 'history', 'Recent rolls', '-log'],
              ] as const
            ).map(([ref, glyph, label, suffix]) => (
              <button
                key={suffix}
                type="button"
                aria-controls={leafIds + suffix}
                onClick={() => {
                  ref.current?.focus({ preventScroll: true });
                  ref.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
                }}
              >
                <PlayerActionGlyph name={glyph} />
                {t(label)}
              </button>
            ))}
          </nav>
        )}
        <div className="dice-panel-main" id={leafIds + '-roll'} ref={rollPage} tabIndex={-1}>
          <Requests
            master={shell.sheet === 'dice' && table?.isDm ? { api, characters } : undefined}
          />
          <RollBuilder
            api={api}
            characters={characters}
            readyD20={shell.playerEdition}
            bookStyle={inPersonBook}
          />
          <CheckRoller />
          <AskForCheck
            characters={characters}
            portraitApi={inPersonBook && shell.sheet === 'dice' ? api : undefined}
          />
          <RandomTables api={api} />
          {table?.error && (
            <p className="field-error" role="alert">
              {table.error}
            </p>
          )}
        </div>
        <div className="dice-panel-log" id={leafIds + '-log'} ref={logPage} tabIndex={-1}>
          <RollLog />
          {/* Last, beside the rolls: this screen's own sound, motion and text size. */}
          <DiceSettingsForm />
        </div>
      </div>
    </Sheet>
  );
}
