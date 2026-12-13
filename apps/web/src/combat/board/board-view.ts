import { useCallback, useState, useSyncExternalStore } from 'react';
import type { Grid } from './geometry.ts';

/** Where the board stands tilted by default, and where a phone offers zoom (design §6). */
export const WIDE = '(min-width: 1200px)';
/** A phone, or a phone held wide (some 400 px tall): one column, the flat board. */
export const NARROW = '(max-width: 767px), (max-width: 1199px) and (max-height: 500px)';

const ZOOMS = [0.75, 1, 1.25, 1.5, 2] as const;

export type BoardMode = 'flat' | 'tilted';

/**
 * How the viewer looks at the board (docs/STAGE_320_DESIGN.md §5.5): flat or tilted like a
 * table, and on a phone how closely. Visual state only: it lives in the screen's memory, never
 * in world state or browser storage. Until the viewer chooses, the board is tilted on a wide
 * screen and flat below 1200 px.
 */
export interface BoardView {
  readonly mode: BoardMode;
  /** Relative to the current framing, either the whole board or the handheld viewport. */
  readonly zoom: number;
  readonly narrow: boolean;
  readonly choose: (mode: BoardMode) => void;
  readonly zoomIn: (() => void) | null;
  readonly zoomOut: (() => void) | null;
  readonly fit?: () => void;
  readonly minCell?: number;
  /** A flat handheld map opens framed on the playing area. Fit shows every square. */
  readonly fillViewport?: boolean;
  /** Fit this visible part of the map when the shared screen frames the fighting party. */
  readonly frame?: Grid;
  readonly sideLabels?: boolean;
  /** Stand the public miniatures on an overhead map without tilting the playing surface. */
  readonly standingFigures?: boolean;
  /** The largest square in pixels; the table's screen, seen across a room, allows more. */
  readonly maxCell?: number;
}

export function useMedia(query: string): boolean {
  const subscribe = useCallback(
    (changed: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', changed);
      return () => {
        list.removeEventListener('change', changed);
      };
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** `prefer`: the view a board opens in before anyone chooses — the builder's board is flat. */
export function useBoardView(prefer?: BoardMode, mapFirst = false): BoardView {
  const wide = useMedia(WIDE);
  const narrow = useMedia(NARROW);
  const zoomable = narrow || mapFirst;
  const [chosen, setChosen] = useState<BoardMode | null>(null);
  const [chosenStep, setStep] = useState<number | null>(null);
  const [wholeMap, setWholeMap] = useState(false);
  const step = chosenStep ?? ZOOMS.indexOf(mapFirst && wide ? 1.5 : 1);
  return {
    mode: chosen ?? prefer ?? (wide ? 'tilted' : 'flat'),
    zoom: zoomable ? (ZOOMS[step] ?? 1) : 1,
    narrow,
    choose: setChosen,
    ...(mapFirst && {
      maxCell: 180,
      sideLabels: true,
      fillViewport: !wide && !wholeMap,
      ...(wholeMap && { minCell: 1 }),
      fit() {
        setChosen('flat');
        setWholeMap(true);
        setStep(ZOOMS.indexOf(1));
      },
    }),
    zoomIn:
      zoomable && step < ZOOMS.length - 1
        ? () => {
            setStep(step + 1);
          }
        : null,
    zoomOut:
      zoomable && step > 0
        ? () => {
            setStep(step - 1);
          }
        : null,
  };
}
