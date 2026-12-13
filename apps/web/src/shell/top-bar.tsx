import { useT } from '@ltw/ui';
import { useCallback, useState, type Ref } from 'react';
import { createPortal } from 'react-dom';

import type { LiveStatus } from '../api/live.ts';
import { useReadingSlots } from '../book/reading-slots.tsx';
import { SoundOnButton } from '../audio/sound-on.tsx';
import { GuideButton, GuideDialog } from '../guide/guide.tsx';
import { AccountButton } from '../session/account-menu.tsx';
import { ConnectionBadge } from '../session/live-status.tsx';
import { useSignInKind } from '../session/sign-in-kind.ts';
import { PlayerSettings } from './player-settings.tsx';
import { IconButton } from '../visual/icon-button.tsx';
import { ornamentUrl } from '../visual/ui-kit.ts';

/**
 * The top bar (docs/STAGE_320_DESIGN.md §5.1): the emblem and wordmark, the campaign and the
 * open play session (written in by the world screen, which owns that view), whether this view
 * follows the world live, "Sound on" while the table's sound waits for a press
 * (docs/adr/0059-atmosphere.md §6), the perspective, refresh, the account (my campaigns, or saving
 * the seat to a login: docs/adr/0041-accounts.md) and leave — signing out, for a browser signed in
 * by invitation (docs/adr/0036-production-sign-in.md §7).
 */
export function TopBar({
  campaignName,
  playerEdition = false,
  masterEdition = false,
  status,
  perspective,
  choices,
  dmView,
  dm,
  onPerspective,
  onRefresh,
  onLeave,
  sessionSlot,
}: {
  readonly campaignName: string;
  readonly playerEdition?: boolean;
  readonly masterEdition?: boolean;
  readonly status: LiveStatus;
  readonly perspective: string;
  readonly choices: readonly { readonly value: string; readonly label: string }[];
  readonly dmView: boolean;
  /** The reader runs this campaign: the guide has the DM's pages. */
  readonly dm: boolean;
  readonly onPerspective: (perspective: string) => void;
  readonly onRefresh: () => void;
  readonly onLeave: () => void;
  readonly sessionSlot: Ref<HTMLSpanElement>;
}) {
  const t = useT();
  const signedIn = useSignInKind() === 'session';
  const bookBar = playerEdition || masterEdition;
  const reading = useReadingSlots()?.settings;
  // The first-session guide (ADR 0044 §9): on a phone its button sits on the title's row, so the
  // perspective keeps its room beside the controls.
  const [guide, setGuide] = useState(false);
  const openGuide = useCallback(() => {
    setGuide(true);
  }, []);
  const controls = (
    <div className="session-controls">
      {!bookBar && <ConnectionBadge status={status} />}
      <SoundOnButton className="sound-on-button" />
      <div className="perspective-control">
        <label htmlFor="perspective">{t('Perspective')}</label>
        <select
          id="perspective"
          value={perspective}
          onChange={(event) => {
            onPerspective(event.target.value);
          }}
        >
          {choices.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
        <span className={`perspective-note${dmView ? ' perspective-note--dm' : ''}`}>
          {dmView ? t('DM view · all knowledge') : t('Scoped perspective')}
        </span>
      </div>
      <GuideButton className="guide-button guide-button--controls" onOpen={openGuide} />
      <IconButton glyph="refresh" label={t('Refresh world')} labelled onClick={onRefresh} />
      {signedIn && (!masterEdition || reading) && <AccountButton />}
      <IconButton
        glyph="leave"
        label={signedIn ? t('Sign out') : t('Leave session')}
        labelled
        aria-haspopup={signedIn ? 'dialog' : undefined}
        onClick={onLeave}
      />
    </div>
  );
  const guideDialog = (
    <GuideDialog
      open={guide}
      dm={dm}
      onOpen={openGuide}
      onClose={() => {
        setGuide(false);
      }}
    />
  );
  if (reading && bookBar)
    return (
      <>
        {createPortal(
          <>
            <h1 className="visually-hidden">{campaignName}</h1>
            {masterEdition && status !== 'live' && (
              <div className="reading-connection">
                <ConnectionBadge status={status} />
              </div>
            )}
            <PlayerSettings>{controls}</PlayerSettings>
          </>,
          reading,
        )}
        {guideDialog}
      </>
    );
  return (
    <header className="topbar" data-player-bar={bookBar || undefined}>
      <div className="topbar-brand">
        <img className="topbar-emblem" src={ornamentUrl('emblem')} alt="" />
        {!masterEdition && <span className="topbar-wordmark">{t('Living Tabletop World')}</span>}
      </div>
      <div className="topbar-title">
        <h1>{campaignName}</h1>
        <span className="topbar-session" ref={sessionSlot} />
        {!bookBar && (
          <GuideButton className="guide-button guide-button--title" onOpen={openGuide} />
        )}
      </div>
      {masterEdition && status !== 'live' && <ConnectionBadge status={status} />}
      {masterEdition && signedIn && (
        <div className="master-account">
          <AccountButton />
        </div>
      )}
      {bookBar ? <PlayerSettings>{controls}</PlayerSettings> : controls}
      {guideDialog}
    </header>
  );
}
