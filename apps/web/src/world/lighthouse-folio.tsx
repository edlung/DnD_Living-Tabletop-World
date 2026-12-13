import type { EncounterView, EntityKind, PlayerAssetView } from '@ltw/contracts';
import { useT } from '@ltw/ui';
import { useId, useRef, useState } from 'react';

import type { WorldApi } from '../api/client.ts';
import { usePageSwipe } from '../book/page-swipe.ts';
import { ReadingBar } from '../book/reading-bar.tsx';
import { needsPageTurn, turnFolio } from '../book/volume-turn.tsx';
import { BuilderDialog } from '../builder/builder-dialog.tsx';
import { Requests } from '../dice/requests-log.tsx';
import { useDiceTable } from '../dice/table.tsx';
import { handoutElementId } from '../handouts/handouts.tsx';
import { Sheet } from '../shell/sheet.tsx';
import { focusOn, type SheetId, type Shell } from '../shell/use-shell.ts';
import { Glyph, PlayerActionGlyph } from '../visual/glyph.tsx';
import type { GlyphName } from '../visual/ui-kit-names.ts';
import { PartyRail } from './party-rail.tsx';
import { JournalQuests } from './journal-quests.tsx';
import { LighthouseDock } from './lighthouse-dock.tsx';
import { useApprovedImage } from '../visual/approved-images.ts';
import { LighthouseProfile } from './lighthouse-profile.tsx';

export interface PlayerBookSeat {
  readonly campaignId: string;
  readonly campaignName: string;
  readonly onCreated: (characterId: string) => void;
}

const leaves = [
  ['hero', 'My hero', 'character'],
  ['place', 'Place', 'place'],
  ['journal', 'Field journal', 'journal'],
] as const;
export type PlayerPage = (typeof leaves)[number][0];

function lastLeaf(key: string): PlayerPage {
  try {
    const saved = sessionStorage.getItem(key);
    if (saved === 'party' || saved === 'adventure') return 'place';
    return leaves.find(([id]) => id === saved)?.[0] ?? 'hero';
  } catch {
    return 'hero';
  }
}

interface Link {
  readonly title: string;
  readonly glyph: GlyphName;
  readonly go: () => void;
  readonly sheet?: SheetId;
  readonly count?: number;
}

function Links({ links }: { readonly links: readonly Link[] }) {
  return (
    <ul className="folio-links">
      {links.map((link) => (
        <li key={link.title}>
          <button
            type="button"
            onClick={link.go}
            data-book-sheet={link.sheet}
            data-folio-tool={link.glyph}
          >
            <span className="folio-link-label">
              <PlayerActionGlyph name={link.glyph} />
              {link.title}
            </span>
            {link.count ? (
              <strong className="folio-count">{link.count}</strong>
            ) : (
              <Glyph name="chevron-right" />
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function LighthouseFolio({
  api,
  shell,
  actorId,
  name,
  place,
  seat,
  stageArt,
  stageName,
  battlefield,
  encounter,
  revision,
  onSelect,
  onMeetingSlot,
  onReturn,
}: {
  readonly api: WorldApi;
  readonly shell: Shell;
  readonly actorId: string;
  readonly name: string;
  readonly place: string | undefined;
  readonly seat: PlayerBookSeat;
  readonly stageName: string | null;
  readonly stageArt: PlayerAssetView | null;
  readonly battlefield: boolean;
  readonly encounter: EncounterView | null;
  readonly revision: number;
  readonly onSelect: (id: string, kind: EntityKind) => void;
  readonly onMeetingSlot: (node: HTMLDivElement | null) => void;
  readonly onReturn: () => void;
}) {
  const t = useT();
  const table = useDiceTable();
  const storage = 'ltw.player-book:' + api.campaignId + ':' + actorId;
  const [leaf, setLeaf] = useState<PlayerPage>(() => lastLeaf(storage));
  const [visited, setVisited] = useState<ReadonlySet<PlayerPage>>(() => new Set([leaf]));
  const [making, setMaking] = useState(false);
  const pageId = useId();
  const swipe = usePageSwipe();
  const leavesBox = useRef<HTMLDivElement>(null);
  const open = shell.sheet === 'player-book';
  const ownTurn = encounter?.currentCombatantId === actorId;
  const go = (next: PlayerPage) => {
    if (needsPageTurn(leaf, next)) {
      const index = (page: PlayerPage) => leaves.findIndex(([id]) => id === page);
      turnFolio(
        () => {
          if (leavesBox.current) leavesBox.current.scrollTop = 0;
          setVisited((pages) => (pages.has(next) ? pages : new Set([...pages, next])));
          setLeaf(next);
        },
        index(next) < index(leaf) ? 'back' : 'forward',
      );
    }
    try {
      sessionStorage.setItem(storage, next);
    } catch {
      /* The tab still works without storage. */
    }
  };
  const route = (sheet: SheetId, glyph: GlyphName, title: string, count = 0): Link => ({
    sheet,
    glyph,
    title: t(title),
    count,
    go: () => {
      shell.openSheetFromBook(sheet);
    },
  });
  const showHandout = (id: string) => {
    table?.readHandout(id);
    turnFolio(() => {
      shell.openSheetFromBook('journal');
      requestAnimationFrame(() => {
        const target = document.getElementById(handoutElementId(id));
        if (focusOn(target)) target?.scrollIntoView({ block: 'center' });
      });
    });
  };
  const rules = route('rules', 'rules-reference', 'Rules');
  const chronicle: Link = {
    glyph: 'chronicle',
    title: t('Chronicle'),
    go: () => {
      shell.openChronicle();
    },
  };
  const unread = table?.unreadHandouts ?? [];
  const heading = leaves.find(([id]) => id === leaf);
  return (
    <>
      <Sheet
        id="player-book"
        glyph="chapter"
        title={t('Player’s book')}
        open={open}
        fullBook
        onClose={shell.closeSheet}
      >
        <div
          className="player-folio"
          data-leaf={leaf}
          data-page-turn={leaves.findIndex(([id]) => id === leaf)}
        >
          {open && (
            <ReadingBar page={heading ? t(heading[1]) : t('Book')}>
              <nav className="folio-bookmarks" aria-label={t('Pages of your book')}>
                {leaves.map(([id, label, glyph]) => (
                  <button
                    key={id}
                    id={pageId + '-' + id}
                    type="button"
                    aria-current={leaf === id ? 'page' : undefined}
                    aria-controls={pageId}
                    onClick={() => {
                      go(id);
                    }}
                  >
                    <Glyph name={glyph} />
                    <span>{t(label)}</span>
                  </button>
                ))}
              </nav>
            </ReadingBar>
          )}
          <div
            className="reading-leaves"
            ref={leavesBox}
            {...swipe((back) => {
              const next = leaves[leaves.findIndex(([id]) => id === leaf) + (back ? -1 : 1)];
              if (next) go(next[0]);
            })}
          >
            {open && (
              <div className="folio-notices" aria-live="polite">
                {ownTurn && (
                  <button type="button" className="folio-turn-call" onClick={onReturn}>
                    <Glyph name="encounter" />
                    {t('Your turn · open battlefield')}
                  </button>
                )}
                <Requests />
                {leaf !== 'journal' && <div className="folio-meeting" ref={onMeetingSlot} />}
                {table?.error && <p role="alert">{table.error}</p>}
                {unread.map((item) => (
                  <button
                    key={item.handoutId}
                    type="button"
                    className="folio-new-handout"
                    onClick={() => {
                      showHandout(item.handoutId);
                    }}
                  >
                    <Glyph name="journal" />
                    {t('Read new handout: {title}', { title: item.title })}
                  </button>
                ))}
              </div>
            )}
            {visited.has('hero') && (
              <LighthouseProfile
                hidden={leaf !== 'hero'}
                api={api}
                actorId={actorId}
                revision={revision}
                name={name}
                campaignName={seat.campaignName}
                place={place}
                onCreate={() => {
                  turnFolio(() => {
                    setMaking(true);
                  });
                }}
              />
            )}
            {leaf === 'place' && (
              <section className="folio-portrait-page family-place">
                <p className="family-running-title">{seat.campaignName}</p>
                <SceneRibbon
                  art={stageArt}
                  name={stageName ?? place ?? null}
                  fight={encounter !== null}
                  onOpen={onReturn}
                />
                <Links links={[route('places', 'map', 'World map')]} />
              </section>
            )}
            {leaf === 'journal' && (
              <section className="folio-portrait-page family-journal">
                <p className="family-running-title">{seat.campaignName}</p>
                <h2>{t('Field journal')}</h2>
                <p className="family-byline">{name}</p>
                <Links
                  links={[
                    {
                      glyph: 'bookmark',
                      title: t('My notes'),
                      go: () => {
                        shell.openHero(actorId, 'story');
                      },
                    },
                    route('journal', 'journal', 'Discoveries and handouts'),
                    chronicle,
                  ]}
                />
              </section>
            )}
            <section className="folio-index" id={pageId} aria-labelledby={pageId + '-' + leaf}>
              <p className="family-running-title">{t('Player’s book')}</p>
              <div className="folio-page-heading">
                <h3>
                  {t(leaf === 'hero' ? 'Character sheet' : leaf === 'place' ? 'Party' : 'Quests')}
                </h3>
              </div>
              {leaf === 'hero' && (
                <Links
                  links={[
                    {
                      glyph: 'character',
                      title: t('Overview'),
                      go: () => {
                        shell.openHero(actorId, 'overview');
                      },
                    },
                    {
                      glyph: 'study',
                      title: t('Skills'),
                      go: () => {
                        shell.openHero(actorId, 'skills');
                      },
                    },
                    {
                      glyph: 'cast',
                      title: t('Spells'),
                      go: () => {
                        shell.openHero(actorId, 'spells');
                      },
                    },
                    {
                      glyph: 'pack',
                      title: t('Pack'),
                      go: () => {
                        shell.openHero(actorId, 'inventory');
                      },
                    },
                    rules,
                  ]}
                />
              )}
              {visited.has('place') && (
                <div hidden={leaf !== 'place'}>
                  <PartyRail
                    api={api}
                    encounter={encounter}
                    selectedId={null}
                    inBook
                    onSelect={(id, kind) => {
                      if (id === actorId) shell.openHero(id, 'overview');
                      else onSelect(id, kind);
                    }}
                  />
                </div>
              )}
              {visited.has('journal') && (
                <div hidden={leaf !== 'journal'}>
                  <JournalQuests api={api} revision={revision} />
                  {open && leaf === 'journal' && (
                    <div className="folio-meeting" data-book-leaf="journal" ref={onMeetingSlot} />
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      </Sheet>
      <LighthouseDock
        shell={shell}
        battlefield={battlefield}
        ownTurn={ownTurn}
        onTable={onReturn}
        onHero={() => {
          shell.openHero(actorId, 'overview');
        }}
      />
      <BuilderDialog
        bookNavigation
        api={api}
        open={making}
        onClose={() => {
          turnFolio(() => {
            setMaking(false);
          }, 'back');
        }}
        onMade={(id) => {
          setMaking(false);
          shell.dismissSheet();
          seat.onCreated(id);
        }}
      />
    </>
  );
}

function SceneRibbon({
  art,
  name,
  fight,
  onOpen,
}: {
  readonly art: PlayerAssetView | null;
  readonly name: string | null;
  readonly fight: boolean;
  readonly onOpen: () => void;
}) {
  const t = useT();
  const url = useApprovedImage(art);
  const label = t(fight ? 'Return to the battlefield' : 'Return to the scene');
  return (
    <button type="button" className="folio-scene-ribbon" onClick={onOpen} aria-label={label}>
      {url && <img src={url} alt="" />}
      <span>
        <small>{t(fight ? 'Battlefield' : 'Scene')}</small>
        <strong>{name ?? label}</strong>
      </span>
      <Glyph name="chevron-right" />
    </button>
  );
}
