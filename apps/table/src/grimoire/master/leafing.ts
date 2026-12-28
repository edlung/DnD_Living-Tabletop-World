import { keepPlace } from '../../dm/place.ts';
import { isStory, spreadOf, type Desk, type Tab, type Ui } from './desk.ts';
import { flip } from './flip.ts';
import { TABS } from './leaves.ts';
import { pageWith } from './onward.ts';
import { pageHolding } from './script.ts';
import { openItem } from './story.ts';
import { ahead, tableAt } from './table-at.ts';

/**
 * How the pages go over. A page the master leafs back to lies as it was left, its step open: he looks
 * something up two pages on and comes back to the very place. What is opened by its name (a scene from the
 * contents, the next one by «Дальше») begins as the book has it.
 */
export interface Leafing {
  /** Opens a spread of the story; `then` says what is open on it once its pages are laid out. */
  readonly open: (
    index: number,
    sub?: number,
    forward?: boolean,
    then?: () => Partial<Ui> | null,
  ) => void;
  /** The hands at the foot of a page, the arrow keys. */
  readonly turn: (step: number) => void;
  /** A step of the open scene, over the page's edge when it lies on another page. */
  readonly toStep: (item: number) => void;
  /** The step the game is at, or stopped at. */
  readonly toTable: () => void;
  readonly toTab: (tab: Tab) => void;
}

interface Hands {
  /** Draws the book; `back` when the master comes back to what lies there. */
  readonly draw: (back?: boolean) => void;
  /** Told of every page of the story that was opened. */
  readonly read: () => void;
}

/** What a turned page puts away: a seal's card, the tray of dice, a check that was being written. */
const PUT_AWAY = { item: null, tool: null, dice: false, side: 'l', draft: null } as const;

export function bindLeafing(book: HTMLElement, desk: Desk, { draw, read }: Hands): Leafing {
  const { campaign, leaves, ui } = desk;
  /** The step each page was left open at. */
  const left = new Map<string, number>();
  const pageKey = () => `${String(ui.index)}.${String(ui.sub)}`;
  const leave = () => {
    if (ui.tab === 'story' && !ui.fight && !ui.pen) left.set(pageKey(), openItem(desk));
  };
  /** The page lies as it was left; one never opened, as the book has it. */
  const comeBack = () => {
    ui.item = left.get(pageKey()) ?? null;
  };

  const show = (index: number, sub: number, forward: boolean, back: boolean, then: () => void) => {
    if (!isStory(leaves[index])) return;
    leave();
    flip(book, forward, () => {
      // A fight that goes on waits on its field; the seal «Бой» leads back to it.
      Object.assign(ui, PUT_AWAY, { tab: 'story', index, sub, fight: null } satisfies Partial<Ui>);
      ui.placed = true;
      keepPlace(campaign, leaves, 'page', index);
      keepPlace(campaign, leaves, 'story', index);
      draw(back);
      then();
    });
    read();
  };
  const open: Leafing['open'] = (index, sub = 0, forward = true, then) => {
    show(index, Math.max(0, sub), forward, false, () => {
      const at = then?.();
      if (!at) return;
      Object.assign(ui, at);
      draw();
    });
  };

  return {
    open,
    turn: (step) => {
      const next = ui.sub + step;
      if (next >= 0 && next < spreadOf(desk, ui.index).length) {
        leave();
        flip(book, step > 0, () => {
          Object.assign(ui, PUT_AWAY, { sub: next });
          comeBack();
          draw(true);
        });
        read();
        return;
      }
      show(ui.index + (step > 0 ? 1 : -1), 0, step > 0, true, () => {
        // The scene before is come to from its end.
        if (step < 0) ui.sub = spreadOf(desk, ui.index).length - 1;
        comeBack();
        draw(true);
      });
    },
    toStep: (item) => {
      const page = pageWith(desk, item);
      const go = () => {
        Object.assign(ui, PUT_AWAY, { sub: page, item });
        draw();
      };
      if (page === ui.sub) go();
      else {
        leave();
        flip(book, page > ui.sub, go);
        read();
      }
    },
    toTable: () => {
      const at = tableAt(desk);
      if (!at) return;
      const forward = at.index === ui.index ? !ahead(desk, at) : at.index > ui.index;
      show(at.index, 0, forward, true, () => {
        ui.sub = Math.max(0, pageHolding(spreadOf(desk, at.index), at));
        draw(true);
      });
    },
    toTab: (to) => {
      if (to === ui.tab) return;
      leave();
      const at = (tab: Tab) => TABS.findIndex(([x]) => x === tab);
      flip(book, at(to) > at(ui.tab), () => {
        Object.assign(ui, { tab: to, tool: null, dice: false, side: 'l' });
        draw(true);
      });
    },
  };
}
