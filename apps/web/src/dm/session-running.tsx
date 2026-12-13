import { useT } from '@ltw/ui';
import { useId, useRef, useState } from 'react';

import type { WorldApi } from '../api/client.ts';
import { Previously, usePreviously } from '../chronicle/previously.tsx';
import { BreakChoice } from '../comforts/break-reminder.tsx';
import { Glyph } from '../visual/glyph.tsx';
import { CloseEvening } from './close-evening.tsx';
import type { EveningResult, EveningStep } from './evening.ts';

/**
 * The session that plays, on the DM's Session sheet (docs/adr/0043-dm-screen.md §6): its pause and
 * its end. Ending it closes the evening (`close-evening.tsx`, docs/adr/0071-memory-and-ritual.md
 * §1.3). While the Chronicle is cast the panel holds "Previously…" for the DM to read aloud.
 */
export function Running({
  api,
  title,
  sessionId,
  paused,
  locked,
  revision,
  locationId,
  step,
  onPause,
  onStep,
  onClosed,
}: {
  readonly api: WorldApi;
  readonly title: string;
  readonly sessionId: string;
  readonly paused: boolean;
  readonly locked: boolean;
  readonly revision: number;
  /** Where the DM looks: its scene tells the world's time. */
  readonly locationId: string | null;
  /** The closing's step that runs; null when none does. */
  readonly step: EveningStep | null;
  readonly onPause: (paused: boolean) => void;
  readonly onStep: (step: EveningStep) => void;
  /** The closing ran: what it did, also when a step stopped it. */
  readonly onClosed: (result: EveningResult) => void;
}) {
  const t = useT();
  const ids = useId();
  const [ending, setEnding] = useState(false);
  const pause = useRef<HTMLButtonElement>(null);
  const previous = usePreviously(api, true, revision);
  return (
    <section className="tool-group session-running" aria-labelledby={`${ids}-title`}>
      <h3 id={`${ids}-title`}>
        <Glyph name="chapter" />
        {title}
      </h3>
      {paused && <p role="status">{t('Paused')}</p>}
      {previous.chapter && (
        <details>
          <summary>{t('Previously…')}</summary>
          <Previously
            api={previous.api}
            chapter={previous.chapter}
            heading="h4"
            className="previously--aloud"
          />
        </details>
      )}
      <div className="action-row">
        <button
          ref={pause}
          type="button"
          disabled={locked}
          onClick={() => {
            onPause(!paused);
          }}
        >
          <Glyph name={paused ? 'confirm' : 'time'} />
          {paused ? t('Resume the game') : t('Pause the game')}
        </button>
        <button
          type="button"
          aria-expanded={ending}
          onClick={() => {
            setEnding(!ending);
          }}
        >
          <Glyph name="leave" />
          {t('End the session')}
        </button>
      </div>
      <BreakChoice id={`${ids}-break`} />
      {ending && (
        <CloseEvening
          api={api}
          title={title}
          sessionId={sessionId}
          locked={locked}
          revision={revision}
          locationId={locationId}
          step={step}
          onStep={onStep}
          onKeepPlaying={() => {
            setEnding(false);
          }}
          onClosed={onClosed}
        />
      )}
    </section>
  );
}
