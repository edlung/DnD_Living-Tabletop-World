import type { CampaignBookPage } from '@ltw/contracts';
import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import { runsOf, type TextRun } from './model.ts';

/**
 * A leaf's text in screens that turn (docs/adr/0074-dm-book.md §3.6): the text is cut into
 * sentences, and as many as fit the page's height are shown. On a narrow screen, where the page
 * grows with its text, everything is one screen. Words that open something are buttons.
 */
export interface Passage {
  /** Words to read aloud are set as a quotation. */
  readonly aloud: boolean;
  readonly text: string;
}

const SENTENCE = /[^.!?…]+(?:[.!?…]+["»”)]*|$)\s*/gu;
const sentencesOf = (text: string) =>
  text.match(SENTENCE)?.filter((part) => part.trim() !== '') ?? [text];

interface Unit {
  readonly passage: number;
  readonly aloud: boolean;
  readonly text: string;
}
function unitsOf(passages: readonly Passage[]): Unit[] {
  return passages.flatMap((passage, index) =>
    passage.text.split(/\n{2,}/u).flatMap((paragraph, part) =>
      sentencesOf(paragraph).map((text) => ({
        // A paragraph of a passage is its own block.
        passage: index * 1000 + part,
        aloud: passage.aloud,
        text,
      })),
    ),
  );
}

/** Units grouped back into paragraphs, each with its runs. */
function blocksOf(units: readonly Unit[]) {
  const blocks: { key: number; aloud: boolean; text: string }[] = [];
  for (const unit of units) {
    const last = blocks.at(-1);
    if (last?.key === unit.passage) last.text += unit.text;
    else blocks.push({ key: unit.passage, aloud: unit.aloud, text: unit.text });
  }
  return blocks;
}

function Blocks({
  units,
  render,
}: {
  readonly units: readonly Unit[];
  readonly render: (text: string) => ReactNode;
}) {
  return (
    <>
      {blocksOf(units).map((block) =>
        block.aloud ? (
          <blockquote key={block.key}>
            <p>{render(block.text.trim())}</p>
          </blockquote>
        ) : (
          <p key={block.key}>{render(block.text.trim())}</p>
        ),
      )}
    </>
  );
}

/** Lay out each continuation at the top of a fresh leaf, including its paragraph insets. */
function startsIn(probe: HTMLElement, room: number): number[] {
  const unitsIn = (element: HTMLElement) => [
    ...element.querySelectorAll<HTMLElement>('[data-unit]'),
  ];
  const exceeds = (mark: HTMLElement) => mark.offsetTop + mark.offsetHeight > room;
  if (!unitsIn(probe).some(exceeds)) return [0];

  // Work on a temporary copy: resizing the observed source here would schedule another fit.
  const copy = probe.cloneNode(true) as HTMLElement;
  probe.after(copy);
  try {
    const marks = unitsIn(copy);
    const starts = [0];
    let from = 0;
    for (let i = 1; i < marks.length; i++) {
      const mark = marks[i];
      if (!mark || !exceeds(mark)) continue;
      starts.push(i);
      for (const consumed of marks.slice(from, i)) {
        const paragraph = consumed.parentElement;
        consumed.remove();
        if (paragraph && !paragraph.firstElementChild)
          (paragraph.closest('blockquote') ?? paragraph).remove();
      }
      copy.removeAttribute('data-opening');
      from = i;
    }
    return starts;
  } finally {
    copy.remove();
  }
}

export function PageText({
  passages,
  page,
  screen,
  onScreens,
  onOpen,
  openKey,
}: {
  readonly passages: readonly Passage[];
  /** The page whose links the text carries; null for a chapter's opening. */
  readonly page: CampaignBookPage | null;
  /** The screen of the text shown, from 0. */
  readonly screen: number;
  /** Told how many screens the text takes at this size. */
  readonly onScreens: (count: number) => void;
  readonly onOpen: (opens: NonNullable<TextRun['opens']>, opener: HTMLElement) => void;
  /** The key of what is open now, to mark its words. */
  readonly openKey: string | null;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  const units = unitsOf(passages);
  const signature = units.map((unit) => unit.text).join('\u0001');
  // Where each screen starts, as an index into the units.
  const [starts, setStarts] = useState<readonly number[]>([0]);
  const measured = useRef('');
  const fit = useCallback(() => {
    const box = frame.current;
    const probe = measure.current;
    if (!box || !probe) return;
    const room = box.clientHeight;
    const style = getComputedStyle(box);
    const dimensions = [
      signature,
      room,
      probe.clientWidth,
      probe.clientHeight,
      style.fontSize,
      style.overflowY,
    ].join('|');
    if (measured.current === dimensions) return;
    measured.current = dimensions;
    const next = room < 80 || style.overflowY === 'visible' ? [0] : startsIn(probe, room);
    setStarts((current) =>
      current.length === next.length && current.every((at, i) => at === next[i]) ? current : next,
    );
    onScreens(next.length);
  }, [signature, onScreens]);
  // The ribbon and type-size controls can change the available room in this commit.
  // Settle the text and its counter before WebKit paints it or captures it for a turn.
  useLayoutEffect(fit);
  useLayoutEffect(() => {
    const box = frame.current;
    const probe = measure.current;
    if (!box || !probe) return;
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    // A font that arrives late changes the copy's height, not the frame's.
    watch.observe(probe);
    return () => {
      watch.disconnect();
    };
  }, [fit]);

  const shown = Math.min(screen, starts.length - 1);
  const from = starts[shown] ?? 0;
  const visible = units.slice(from, starts[shown + 1] ?? units.length);
  const linked = (text: string) =>
    page === null
      ? text
      : runsOf(page, text).map((run, index) =>
          run.opens ? (
            <button
              // Runs of one text never reorder: their place is their identity.
              key={index}
              type="button"
              className="dmb-link"
              aria-expanded={openKey === run.opens.key}
              onClick={(event) => {
                if (run.opens) onOpen(run.opens, event.currentTarget);
              }}
            >
              {run.text}
            </button>
          ) : (
            run.text
          ),
        );
  return (
    <div className="dmb-text-frame">
      <div
        ref={frame}
        className="dmb-text"
        data-opening={shown === 0 || undefined}
        data-screens={starts.length}
      >
        <Blocks units={visible} render={linked} />
      </div>
      {/* Always measure the full passage with its opening initial, even while reading its last lines. */}
      <div ref={measure} className="dmb-text dmb-measure" data-opening aria-hidden="true" inert>
        {blocksOf(units).map((block) => {
          const own = units
            .map((unit, index) => ({ unit, index }))
            .filter(({ unit }) => unit.passage === block.key);
          const marks = own.map(({ unit, index }) => (
            <span key={index} data-unit={index}>
              {linked(unit.text)}
            </span>
          ));
          return block.aloud ? (
            <blockquote key={block.key}>
              <p>{marks}</p>
            </blockquote>
          ) : (
            <p key={block.key}>{marks}</p>
          );
        })}
      </div>
    </div>
  );
}
