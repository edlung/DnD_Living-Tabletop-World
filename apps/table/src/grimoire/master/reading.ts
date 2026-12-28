import { spreadOf, type Desk } from './desk.ts';
import { pageToOpen } from './onward.ts';
import { pageHolding, type Words } from './script.ts';
import { measure, openItem } from './story.ts';

/**
 * Where the master reads. A turned tablet, another size of the letters or a letter that came late lays the
 * scene's pages out anew, and the page of a number holds other words then. So the words are kept, not the
 * number: the open step and the sentence of it that the page begins with.
 */
interface Held {
  readonly index: number;
  readonly sub: number;
  readonly item: number | null;
  readonly words: Words | null;
}

/** Lays the open spread out for the room its page has, at the words read on it; true when its pages changed. */
export type LayAnew = (story: HTMLElement, touched: boolean) => boolean;

export function bindReading(desk: Desk): LayAnew {
  const { ui } = desk;
  let held: Held | null = null;
  /** What was read when the page was drawn last, unless something else was opened since. */
  const there = (): Words | null =>
    held?.index === ui.index && held.sub === ui.sub && held.item === ui.item ? held.words : null;
  const read = (): Words | null => {
    const i = openItem(desk);
    const kept = there();
    // The words outlive a turn there and back: the wide page that held them begins with others.
    if (kept?.i === i) return kept;
    const part = spreadOf(desk, ui.index)[ui.sub]?.find((part) => part.i === i);
    return part ? { i, a: part.a } : null;
  };
  const hold = (words: Words | null) => {
    held = { index: ui.index, sub: ui.sub, item: ui.item, words };
  };
  return (story, touched) => {
    // Until the first press the book stays at its place while the letters come and shift the pages.
    const words = touched ? there() : null;
    const anew = measure(desk, story);
    if (!anew) {
      hold(read());
      return false;
    }
    const pages = spreadOf(desk, ui.index);
    const page = words ? pageHolding(pages, words) : -1;
    if (words && page >= 0) {
      ui.sub = page;
      // A step the book had opened by itself stays open too: a check may be half written on it.
      if (openItem(desk) !== words.i) ui.item = words.i;
      hold(words);
    } else {
      ui.sub = touched ? Math.min(ui.sub, pages.length - 1) : pageToOpen(desk);
      hold(read());
    }
    return true;
  };
}
