import type {
  BookPlace,
  EntityRef,
  OpenedBook,
  PreparedEncounterListResponse,
} from '@ltw/contracts';
import { useT } from '@ltw/ui';
import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';

import type { WorldApi } from '../api/client.ts';
import { useResource } from '../api/resource.ts';
import { Sheet } from '../shell/sheet.tsx';
import type { Shell } from '../shell/use-shell.ts';
import { Glyph } from '../visual/glyph.tsx';
import { CampaignThemeContext } from '../visual/campaign-themes/index.ts';
import { StoryHeading, rememberedSize } from './story-heading.tsx';
import { TurnControls } from './turn-controls.tsx';
import { usePageSwipe } from './page-swipe.ts';
import { BookMarks } from './bookmarks.tsx';
import { BookFlyleaf } from './game-volume.tsx';
import { needsPageTurn, turnFolio } from './volume-turn.tsx';
import { useCard } from './cards.tsx';
import {
  leafAt,
  leavesOf,
  placeAfterTurn,
  placeWithChapter,
  placeWithNote,
  placeWithRibbon,
  type Leaf,
} from './model.ts';
import { encounterOf, momentId, momentsOf, type Moment } from './moments.ts';
import { PageText, type Passage } from './page-text.tsx';
import { CastToScreen } from './actions.tsx';
import { ChapterPath } from './path.tsx';
import { LeafPicture } from './illustrated-leaf.tsx';
import { Brief, MomentCard } from './side.tsx';
import type { DmBook } from './use-book.ts';

/**
 * The DM's book (docs/adr/0074-dm-book.md §3): the campaign's story as a spread — the text on the
 * left page, the picture and "how we play this" on the right — with bookmarks to the sections the
 * dock holds and the path through the chapters. It reads; it changes nothing in the world. The
 * DM's place in it (the ribbon, played chapters, notes) is the DM's own, kept beside the world.
 */
export function BookSheet({
  api,
  shell,
  book,
  directory,
}: {
  readonly api: WorldApi;
  readonly shell: Shell;
  readonly book: DmBook;
  readonly directory: readonly EntityRef[];
}) {
  const open = shell.sheet === 'book';
  const { reread } = book;
  // Opening the book asks for it again: the clues the table found since may open a chapter.
  const wasOpen = useRef(open);
  useEffect(() => {
    if (open && !wasOpen.current) reread();
    wasOpen.current = open;
  }, [open, reread]);
  useEffect(() => {
    if (open && shell.masterEdition && book.status === 'ready' && !book.opened)
      shell.dismissSheet();
  }, [open, shell, book.status, book.opened]);
  if (!book.opened) return <BookFlyleaf book={book} shell={shell} />;
  return (
    <OpenBook
      api={api}
      shell={shell}
      book={book}
      opened={book.opened}
      directory={directory}
      open={open}
    />
  );
}

function OpenBook({
  api,
  shell,
  book,
  opened,
  directory,
  open,
}: {
  readonly api: WorldApi;
  readonly shell: Shell;
  readonly book: DmBook;
  readonly opened: OpenedBook;
  readonly directory: readonly EntityRef[];
  readonly open: boolean;
}) {
  const t = useT();
  const { place, setPlace } = book;
  const lighthouse = useContext(CampaignThemeContext) === 'lighthouse';
  const load = useCallback(
    (signal: AbortSignal) =>
      api.get<PreparedEncounterListResponse>('encounters/prepared', signal, false),
    [api],
  );
  const prepared = useResource('book-prepared-encounters', load);
  const encounters = prepared.resource.status === 'ready' ? prepared.resource.value.encounters : [];

  const [reading, setReading] = useState<string | null>(null);
  const [screen, setScreen] = useState(0);
  const [screens, setScreens] = useState(1);
  const [moment, setMoment] = useState<Moment | null>(null);
  const [visibleLeaf, setVisibleLeaf] = useState<'story' | 'guide'>('story');
  const [view, setView] = useState<'spread' | 'path'>('spread');
  const [size, setSize] = useState(rememberedSize);
  const [said, setSaid] = useState('');
  // The place before the last turn moved the ribbon: the turn can be taken back.
  const [undo, setUndo] = useState<BookPlace | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  // Asked to focus the page's title after it is drawn (a chapter opened, the ribbon moved by hand).
  const [toTitle, setToTitle] = useState(0);
  const opener = useRef<HTMLElement | null>(null);
  const side = useRef<HTMLDivElement>(null);
  const spread = useRef<HTMLDivElement>(null);
  const swipe = usePageSwipe();

  const content = opened.content;
  const leaves = leavesOf(content);
  const leaf = leafAt(leaves, reading ?? place.ribbon);
  useLayoutEffect(() => {
    if (lighthouse && spread.current) spread.current.scrollTop = 0;
  }, [lighthouse, leaf?.key, visibleLeaf, view]);
  const encounterBy = (key: string) => encounterOf(encounters, opened.ids.encounters[key]);
  const heroes = directory.filter((entity) => entity.kind === 'character');
  const card = useCard(content, moment, leaf?.chapter.key ?? '', encounterBy, {
    api,
    heroes,
    // The fight is the product's own screen: the book steps aside for the battlefield.
    onFightStarted: shell.dismissSheet,
  });
  const wasCard = useRef(false);
  useEffect(() => {
    const heading = side.current?.querySelector<HTMLElement>('h3');
    if (moment !== null) {
      heading?.focus({ preventScroll: true });
      // Stacked pages: the card may be under the fold.
      heading?.scrollIntoView({ block: 'nearest' });
    } else if (wasCard.current) {
      // Back to the words the card was opened from; the brief's heading when they are gone.
      if (opener.current?.isConnected) opener.current.focus({ preventScroll: true });
      else heading?.focus({ preventScroll: true });
    }
    wasCard.current = moment !== null;
  }, [moment]);
  useEffect(() => {
    if (toTitle > 0) title.current?.focus({ preventScroll: true });
  }, [toTitle]);

  if (!leaf) return null;
  const nameOf = (key: string) =>
    directory.find((entity) => entity.entityId === opened.ids.entities[key])?.name ??
    content.people.find((person) => person.key === key)?.name ??
    key;
  const ribbon = leafAt(leaves, place.ribbon);
  const atRibbon = ribbon?.key === leaf.key;
  const shownScreen = Math.min(screen, screens - 1);
  const go = (to: Leaf, at: 'start' | 'end') => {
    setVisibleLeaf('story');
    setReading(to.key);
    setScreen(at === 'start' ? 0 : Number.MAX_SAFE_INTEGER);
    setMoment(null);
    setUndo(null);
    setSaid(
      to.page
        ? t('Page: {title}', { title: to.page.title })
        : t('Chapter {number}: {title}', { number: to.chapter.number, title: to.chapter.title }),
    );
  };
  const next = leaves[leaf.index + 1];
  const previous = leaves[leaf.index - 1];
  const turnOn = () => {
    if (shownScreen < screens - 1) {
      setScreen(shownScreen + 1);
      setSaid(t('Part {number} of {parts}', { number: shownScreen + 2, parts: screens }));
      return;
    }
    if (!next) return;
    const after = placeAfterTurn(place, leaves, leaf, next);
    go(next, 'start');
    if (after !== place) {
      setPlace(() => after);
      setUndo(place);
    }
  };
  const turnBack = () => {
    if (shownScreen > 0) {
      setScreen(shownScreen - 1);
      setSaid(t('Part {number} of {parts}', { number: shownScreen, parts: screens }));
    } else if (previous) go(previous, 'end');
  };
  const openMoment = (target: Moment, from: HTMLElement) => {
    turnFolio(() => {
      opener.current = from;
      setVisibleLeaf('guide');
      setMoment(target);
      setSaid(t('Opened on the right page'));
    });
  };
  const closeMoment = () => {
    turnFolio(() => {
      if (opener.current?.closest('.dmb-left')) setVisibleLeaf('story');
      setMoment(null);
    }, 'back');
  };
  const passages: Passage[] = leaf.page
    ? [{ aloud: leaf.page.voice === 'players', text: leaf.page.text }]
    : [{ aloud: true, text: leaf.chapter.readAloud }];
  const lines = momentsOf(content, leaf, (key) => encounterBy(key)?.title ?? t('Fight'));
  const chapterHeading = t('Chapter {number}', { number: leaf.chapter.number });
  const trail =
    lighthouse && !leaf.page ? chapterHeading : `${chapterHeading} · ${leaf.chapter.title}`;
  const pages = leaf.chapter.pages.length;
  const pageNumber = leaf.page ? leaf.chapter.pages.indexOf(leaf.page) + 1 : 0;
  const castLocation = (entityId: string) =>
    directory.some((entity) => entity.entityId === entityId && entity.kind === 'location') ? (
      <CastToScreen key={entityId} api={api} entityId={entityId} />
    ) : null;
  const locationId = opened.ids.entities[leaf.page?.place ?? leaf.chapter.place];
  const picture = (
    <LeafPicture
      key={leaf.key}
      api={api}
      leaf={leaf}
      family={lighthouse}
      subject={card?.subject ?? null}
      entityOf={(key) => opened.ids.entities[key]}
      nameOf={nameOf}
      open={card !== null}
      under={castLocation}
    />
  );
  return (
    <Sheet
      id="book"
      title={lighthouse ? t('DM’s book') : content.title}
      glyph={lighthouse ? 'chapter' : 'perform'}
      open={open}
      fullBook={lighthouse}
      onClose={shell.closeSheet}
    >
      <div
        className="dmb"
        data-page-turn={
          lighthouse && open
            ? [
                leaf.index,
                shownScreen,
                Number(view === 'path'),
                Number(visibleLeaf === 'guide'),
              ].join('|')
            : undefined
        }
        data-size={size}
        data-view={view}
        data-leaf={visibleLeaf}
      >
        <BookMarks
          view={view}
          leaf={visibleLeaf}
          onLeaf={(to) => {
            if (needsPageTurn(visibleLeaf, to))
              turnFolio(
                () => {
                  setVisibleLeaf(to);
                },
                to === 'story' ? 'back' : 'forward',
              );
          }}
          shell={shell}
          onView={(to) => {
            if (needsPageTurn(view, to))
              turnFolio(
                () => {
                  setView(to);
                  if (to === 'path') setMoment(null);
                },
                to === 'spread' ? 'back' : 'forward',
              );
          }}
        />
        <p className="visually-hidden" role="status">
          {said}
        </p>
        {book.unsaved && (
          <p className="dmb-unsaved" role="alert">
            {t('Your place in the book is not saved yet — it will be with the next change.')}
          </p>
        )}
        {view === 'path' ? (
          <ChapterPath
            book={content}
            place={place}
            found={new Set(opened.found)}
            placeName={nameOf}
            onRead={(to) => {
              turnFolio(() => {
                go(to, 'start');
                setView('spread');
                setToTitle((value) => value + 1);
              }, 'back');
            }}
            onRibbon={(to) => {
              setPlace((current) => placeWithRibbon(current, to));
            }}
            onPlayed={(chapter, played) => {
              setPlace((current) => placeWithChapter(current, chapter, played));
            }}
            onMap={() => {
              shell.openSheetFromBook('places');
            }}
          />
        ) : (
          <div
            ref={spread}
            className="dmb-spread"
            {...(lighthouse &&
              swipe((back) => {
                const compact = matchMedia('(max-width:900px), (max-height:540px)').matches;
                if (compact && visibleLeaf === (back ? 'guide' : 'story'))
                  turnFolio(
                    () => {
                      setVisibleLeaf(back ? 'story' : 'guide');
                    },
                    back ? 'back' : 'forward',
                  );
                else if (back ? shownScreen > 0 || previous : shownScreen + 1 < screens || next)
                  turnFolio(
                    () => {
                      if (back) {
                        turnBack();
                        if (compact) setVisibleLeaf('guide');
                      } else turnOn();
                    },
                    back ? 'back' : 'forward',
                  );
              }))}
          >
            <article className="dmb-page dmb-left" aria-label={t('The story')}>
              <p className="dmb-eyebrow">
                <span>{trail}</span>
                <span>{nameOf(leaf.page?.place ?? leaf.chapter.place)}</span>
              </p>
              <StoryHeading
                key={'title-' + leaf.key}
                headingRef={title}
                title={leaf.page?.title ?? leaf.chapter.title}
                size={size}
                onSize={setSize}
              />
              <p className="dmb-voice">
                {leaf.page === null
                  ? t('Read aloud')
                  : leaf.page.voice === 'players'
                    ? t('Can be read aloud')
                    : t('For the DM: tell it in your own words')}
                {leaf.page?.aftermath === true && ` · ${t('The DM’s notes after the scene')}`}
              </p>
              <PageText
                key={leaf.key}
                passages={passages}
                page={leaf.page}
                screen={screen}
                onScreens={setScreens}
                openKey={moment && 'key' in moment ? moment.key : null}
                onOpen={(opens, from) => {
                  openMoment({ kind: opens.kind, key: opens.key }, from);
                }}
              />
              <p className="dmb-ribbon">
                {atRibbon ? (
                  <>
                    <span className="dmb-ribbon-here">
                      <Glyph name="bookmark" />
                      {undo ? t('The ribbon moved here') : t('The party is here')}
                    </span>
                    {undo && (
                      <button
                        type="button"
                        className="dmb-button"
                        onClick={() => {
                          setPlace(() => undo);
                          setUndo(null);
                          setToTitle((value) => value + 1);
                        }}
                      >
                        {t('Take the ribbon back')}
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <span>
                      {ribbon?.page
                        ? t('The ribbon: {title}', { title: ribbon.page.title })
                        : t('The ribbon: chapter {number}', {
                            number: ribbon?.chapter.number ?? 1,
                          })}
                    </span>
                    <button
                      type="button"
                      className="dmb-button"
                      onClick={() => {
                        if (ribbon) go(ribbon, 'start');
                        setToTitle((value) => value + 1);
                      }}
                    >
                      {t('To the ribbon')}
                    </button>
                    <button
                      type="button"
                      className="dmb-button"
                      onClick={() => {
                        setPlace((current) => placeWithRibbon(current, leaf));
                        setToTitle((value) => value + 1);
                      }}
                    >
                      <Glyph name="bookmark" />
                      {t('Lay the ribbon here')}
                    </button>
                  </>
                )}
              </p>
              <TurnControls
                screen={shownScreen}
                screens={screens}
                page={pageNumber}
                pages={pages}
                previous={Boolean(previous)}
                next={Boolean(next)}
                chapterEnd={next?.chapter.key !== leaf.chapter.key}
                iconOnly={lighthouse}
                back={() => {
                  turnFolio(turnBack, 'back');
                }}
                forward={() => {
                  turnFolio(turnOn);
                }}
                path={() => {
                  setView('path');
                  setMoment(null);
                }}
              />
            </article>
            <aside
              ref={side}
              tabIndex={lighthouse ? -1 : undefined}
              className="dmb-page dmb-right"
              aria-label={t('The right page')}
            >
              {lighthouse && (
                <p className="family-running-title master-running">{t('Behind the screen')}</p>
              )}
              {(!lighthouse || card) && picture}
              {card ? (
                <MomentCard
                  key={moment ? momentId(moment) : 'card'}
                  card={card}
                  onBack={closeMoment}
                />
              ) : (
                <Brief
                  book={content}
                  leaf={leaf}
                  lines={lines}
                  heroes={heroes}
                  illustration={lighthouse && picture}
                  screenAction={lighthouse && locationId ? castLocation(locationId) : null}
                  note={place.notes[leaf.key] ?? ''}
                  onNote={(note) => {
                    setPlace((current) => placeWithNote(current, leaf.key, note));
                  }}
                  onOpen={openMoment}
                />
              )}
            </aside>
          </div>
        )}
      </div>
    </Sheet>
  );
}
