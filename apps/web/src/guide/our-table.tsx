import { PlayerActionGlyph } from '../visual/glyph.tsx';
import type { LobbyResponse } from '@ltw/contracts';
import { useT } from '@ltw/ui';
import { useCallback, useId } from 'react';

import type { WorldApi } from '../api/client.ts';
import { useResource } from '../api/resource.ts';
import { awaitingResume, usePauseAsk } from '../pause/use-pause-ask.ts';
import { useAgreement } from '../ritual/agreement-words.ts';
import { AgreementPage } from '../ritual/agreement.tsx';

/**
 * "Our table" in the guide (docs/adr/0071-memory-and-ritual.md §4): the table's agreement, always
 * one press away. During play a player can ask the DM privately for a pause, the same request
 * as the one on the player's own screen (docs/adr/0073-table-ideas.md §2).
 */
export function OurTable({ api, dm }: { readonly api: WorldApi; readonly dm: boolean }) {
  const t = useT();
  const { answer } = useAgreement(api);
  const agreement = answer?.agreement ?? null;
  return (
    <>
      {agreement ? (
        <AgreementPage agreement={agreement} />
      ) : (
        <p>
          {dm
            ? t('You have not written the table’s agreement yet: it is in Session.')
            : t('The DM has not written the table’s agreement yet.')}
        </p>
      )}
      {!dm && <GuidePause api={api} />}
    </>
  );
}

function GuidePause({ api }: { readonly api: WorldApi }) {
  const t = useT();
  const privacyId = useId();
  const load = useCallback(
    (signal: AbortSignal) => api.get<LobbyResponse>('lobby', signal).catch(() => null),
    [api],
  );
  const lobby = useResource('our-table-lobby', load, awaitingResume);
  const table = lobby.resource.status === 'ready' ? lobby.resource.value : null;
  const playing = table !== null && table.session !== null && !table.paused;
  const pause = usePauseAsk(api, 'guide');
  const asked = pause.waiting || pause.seen;
  const held = pause.busy || asked;
  return (
    <>
      {playing && !asked && (
        <p id={privacyId}>{t('Only the DM will see your request for a pause.')}</p>
      )}
      <p role="status" className="our-table-asked">
        {pause.seen
          ? t('The DM has seen that you asked for a pause. You can ask again in a minute.')
          : pause.waiting
            ? t('Only the DM was told that you would like a pause.')
            : ''}
      </p>
      {pause.failed && (
        <p role="alert" className="authoring-notice error">
          {t('That did not reach the DM. Say “pause” aloud — that always works.')}
        </p>
      )}
      <div className="action-row">
        {(playing || asked) && (
          <button
            type="button"
            aria-disabled={held}
            aria-describedby={playing && !asked ? privacyId : undefined}
            onClick={() => {
              if (!held) pause.ask();
            }}
          >
            <PlayerActionGlyph name="time" />
            {asked ? t('Pause asked') : t('Ask for a pause')}
          </button>
        )}
      </div>
    </>
  );
}
