import { useEffect, useState, type RefObject } from 'react';

export interface ScrollEdges {
  /** Content hides beyond the start (left, or top) edge. */
  readonly before: boolean;
  /** Content hides beyond the end (right, or bottom) edge. */
  readonly after: boolean;
}

/**
 * Whether a box that scrolls sideways (or, on `y`, up and down) has more beyond either edge, for an
 * edge fade that says so (a cut without one reads as the end). Measured on scroll, on resize and
 * whenever `content` — a key of what the box holds — changes.
 */
export function useScrollEdges(
  ref: RefObject<HTMLElement | null>,
  content: string,
  axis: 'x' | 'y' = 'x',
): ScrollEdges {
  const [edges, setEdges] = useState<ScrollEdges>({ before: false, after: false });
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const measure = () => {
      const [start, size, whole] =
        axis === 'x'
          ? [box.scrollLeft, box.clientWidth, box.scrollWidth]
          : [box.scrollTop, box.clientHeight, box.scrollHeight];
      const before = start > 1;
      const after = start + size < whole - 1;
      setEdges((shown) =>
        shown.before === before && shown.after === after ? shown : { before, after },
      );
    };
    measure();
    box.addEventListener('scroll', measure, { passive: true });
    // A player can resize a background tab while the TV is in front; observers resume at paint.
    window.addEventListener('resize', measure);
    document.addEventListener('visibilitychange', measure);
    // The box, and what it holds: content read after it opened grows inside an unchanged box.
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    for (const child of box.children) observer.observe(child);
    return () => {
      box.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      document.removeEventListener('visibilitychange', measure);
      observer.disconnect();
    };
  }, [ref, content, axis]);
  return edges;
}
