import { eveningOn, journalOf } from '../../dm/journal.ts';
import type { Desk, Tab } from './desk.ts';

/**
 * The browser's own «Назад» (study of 2026-12-28, proposal 9): from the page behind another bookmark it
 * leads to the page the master came from, as in any book, and only from there to the shelf. One entry of
 * the history stands for «behind another bookmark», whichever of them it is.
 */
const MARK = 'ltwBookmark';
const marked = (): boolean =>
  (history.state as Readonly<Record<string, unknown>> | null)?.[MARK] === true;

export function bindBackWay(
  { campaign, ui }: Desk,
  toTab: (tab: Tab) => void,
): { readonly drawn: () => void; readonly stop: () => void } {
  let from: Tab = 'story';
  /** Another address was asked for: the book still lies there, but its history is over. */
  const address = location.hash;
  /** The entry is taken off by the book itself, not by the master. */
  let ours = false;
  const home = (): boolean =>
    ui.tab === 'story' || (ui.tab === 'gather' && !eveningOn(journalOf(campaign)));
  const drawn = () => {
    if (location.hash !== address) return;
    if (home()) {
      from = ui.tab;
      if (marked() && !ours) {
        ours = true;
        history.back();
      }
    } else if (!marked()) history.pushState({ [MARK]: true }, '');
  };
  const onBack = () => {
    if (ours) {
      ours = false;
      return;
    }
    if (location.hash !== address) return;
    if (!marked() && !home()) toTab(from);
    else if (marked() && home()) drawn();
  };
  window.addEventListener('popstate', onBack);
  return {
    drawn,
    stop: () => {
      window.removeEventListener('popstate', onBack);
    },
  };
}
