import type { EncounterView } from '@ltw/contracts';
import { useT } from '@ltw/ui';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import type { WorldApi } from '../api/client.ts';
import { BreakReminder } from '../comforts/break-reminder.tsx';
import { playChime } from '../dice/audio.ts';
import { checkWords } from '../dice/checks.ts';
import { AnswerCheck } from '../dice/own-dice.tsx';
import { useDiceSettings } from '../dice/settings.ts';
import { useDiceTable } from '../dice/table.tsx';
import type { ExplorationIntent } from '../exploration/use-action.ts';
import { PauseAsks } from '../pause/pause-asks.tsx';
import { TroubleNotice } from '../report/screen-troubles.tsx';
import { RestBanner } from '../rest/sheet-rest.tsx';
import { nativeHaptic } from '../native/signals.ts';
import { LobbyBanner } from '../session/lobby-banner.tsx';
import { Glyph, PlayerActionGlyph } from '../visual/glyph.tsx';
import { FIGHT_QUIET_ID } from '../world/fight-quiet.ts';
import { useScreenAwake, useTitleCount } from './screen.ts';
import { useSlotRoom } from './slot-room.ts';
import { newWaits, waitsOf, type Wait } from './waits.ts';

/**
 * The companion's alerts (docs/adr/0044-online-play.md §3, plan decision 10): whatever the table
 * waits for from this player — their turn, a reaction, a check the DM asked for, a short rest —
 * rings two soft notes (with the dice's sound on) and vibrates where the device can, the moment it
 * is new; the tab's title counts what still waits; the screen stays awake while a session runs.
 * The questions themselves stay until they are answered: the turn banner and the reaction prompt
 * in the fight, and here, over the stage, one column — the session's lobby or pause, the short
 * rest and each check asked, with its Roll. All of it is read from the server, so a reload or a
 * phone that slept comes back to it.
 */
export function TableAsks({
  promptsOnPage = null,
  tuckMeeting = false,
  meetingSlot,
  api,
  isDm,
  ready,
  actorId,
  encounter,
  sessionOpen,
  locked,
  onRun,
  onOpenSheet,
  onOpenChronicle,
  onOpenBook,
  onReadHandout,
  beside,
}: {
  readonly promptsOnPage?: 'book' | 'dice' | null;
  readonly tuckMeeting?: boolean;
  readonly meetingSlot: HTMLDivElement | null | undefined;
  readonly api: WorldApi;
  readonly isDm: boolean;
  /** The world's views have been read: what waits then is not news. */
  readonly ready: boolean;
  readonly actorId: string | null;
  readonly encounter: EncounterView | null;
  readonly sessionOpen: boolean;
  readonly locked: boolean;
  readonly onRun: (intent: ExplorationIntent) => void;
  readonly onOpenSheet: (characterId: string) => void;
  /** Opens the book at a chapter (the recap's "Read on"). */
  readonly onOpenChronicle: (chronicleId: string) => void;
  /** Opens the campaign's whole book (a finished adventure's card). */
  readonly onOpenBook: () => void;
  /** Opens a handout where it is read (the Journal). */
  readonly onReadHandout: (handoutId: string) => void;
  /** A player's own small button while a game plays ("What can I do?", ADR 0073 §3). */
  readonly beside?: ReactNode;
}) {
  const t = useT();
  const table = useDiceTable();
  const [restsTaken, setRestsTaken] = useState<ReadonlySet<string>>(new Set());
  const requests = table?.requests.status === 'ready' ? table.requests.value.requests : [];
  const waits = isDm
    ? []
    : waitsOf({
        encounter,
        actorId,
        requests,
        rest: table?.rest ?? null,
        restsTaken,
        handouts: table?.unreadHandouts ?? [],
      });
  // First sight is the first real read for this character (a reload, another perspective).
  const characterId = table?.characterId ?? null;
  useWaitSignals(
    waits,
    ready && characterId !== null && table?.requests.status === 'ready',
    characterId,
  );
  useTitleCount(waits.length);
  useScreenAwake(sessionOpen);
  const asked = isDm ? [] : requests.filter((request) => request.status === 'open');
  // On a phone the column stays under the top bar and scrolls (`slot-room.ts`).
  const slot = useRef<HTMLDivElement>(null);
  useSlotRoom(slot);
  const evening = (
    <>
      <LobbyBanner
        api={api}
        actorId={actorId}
        isDm={isDm}
        bookHome={promptsOnPage === 'book'}
        journal={meetingSlot?.dataset['bookLeaf'] === 'journal'}
        lobbyInPanels={meetingSlot !== undefined}
        fightSlot={encounter !== null && !meetingSlot ? FIGHT_QUIET_ID : null}
        onOpenChronicle={onOpenChronicle}
        onOpenBook={onOpenBook}
        beside={beside}
      />
      <RestBanner
        isDm={isDm}
        actorId={actorId}
        fighting={encounter !== null}
        locked={locked}
        onRun={onRun}
        onOpenSheet={(id) => {
          const rest = table?.rest;
          if (rest) setRestsTaken((taken) => new Set([...taken, rest.restId]));
          onOpenSheet(id);
        }}
      />
    </>
  );
  return (
    <div className="rest-banner-slot table-asks" aria-live="polite" ref={slot}>
      {meetingSlot === undefined ? (
        evening
      ) : (
        <MeetingControls page={meetingSlot} tucked={tuckMeeting}>
          {evening}
        </MeetingControls>
      )}
      {/* A player's quiet request for a pause (docs/adr/0073-table-ideas.md §2): the DM's alone. */}
      {isDm && <PauseAsks api={api} />}
      {/* The DM's break reminder (docs/adr/0072-keepsakes.md §3): off unless the DM asked. */}
      {isDm && <BreakReminder api={api} />}
      {/* What this table's screens reported when they broke (docs/adr/0073-table-ideas.md §1). */}
      {isDm && <TroubleNotice api={api} />}

      {!promptsOnPage &&
        table &&
        characterId !== null &&
        asked.map((request) => (
          <div key={request.requestId} className="rest-banner asked-check">
            {/* The mark stays beside the first line of its words. */}
            <p className="asked-check-what">
              <Glyph name="roll" />
              <span className="rest-banner-text">
                {t('The DM asks: {check}', { check: checkWords(t, request.check, request.mode) })}
                {request.private && <span className="muted">{`\u00a0· ${t('in private')}`}</span>}
              </span>
            </p>
            <AnswerCheck request={request} />
          </div>
        ))}
      {promptsOnPage !== 'book' &&
        table?.unreadHandouts.map((handout) => (
          <div key={handout.handoutId} className="rest-banner asked-check">
            <p className="asked-check-what">
              <Glyph name="journal" />
              <span className="rest-banner-text">
                {t('The DM gave you a handout: {title}', { title: handout.title })}
              </span>
            </p>
            <button
              type="button"
              className="primary-button"
              onClick={() => {
                table.readHandout(handout.handoutId);
                onReadHandout(handout.handoutId);
              }}
            >
              <PlayerActionGlyph name="journal" />
              {t('Read')}
            </button>
          </div>
        ))}
    </div>
  );
}

/** Moving the same controls between the stage and the book keeps an evening's unwritten star. */
function MeetingControls({
  tucked,
  page,
  children,
}: {
  readonly page: HTMLDivElement | null;
  readonly tucked: boolean;
  readonly children: ReactNode;
}) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [host] = useState(() => {
    const node = document.createElement('div');
    node.className = 'folio-meeting-controls';
    return node;
  });
  useLayoutEffect(() => {
    if (page) page.append(host);
    else if (!tucked) anchor.current?.after(host);
    return () => {
      host.remove();
    };
  }, [host, page, tucked]);
  return (
    <>
      <span hidden ref={anchor} />
      {createPortal(children, host)}
    </>
  );
}

/**
 * Two soft notes and a buzz when something new waits; what waited at first sight of this
 * character (`scope`) is not news.
 */
function useWaitSignals(waits: readonly Wait[], ready: boolean, scope: string | null): void {
  const settings = useDiceSettings();
  const seen = useRef<{ readonly scope: string | null; readonly keys: ReadonlySet<string> } | null>(
    null,
  );
  const keys = waits.map((wait) => wait.key).join(' ');
  useEffect(() => {
    if (!ready) return;
    const before = seen.current?.scope === scope ? seen.current.keys : null;
    seen.current = { scope, keys: new Set(waits.map((wait) => wait.key)) };
    if (before === null || newWaits(before, waits).length === 0) return;
    if (settings.sound) playChime(settings.volume);
    // The apps vibrate an iPhone too (docs/adr/0070-native-apps.md §5).
    if (!nativeHaptic('alert') && 'vibrate' in navigator) navigator.vibrate([160, 80, 160]);
  }, [keys, ready, scope]);
}
