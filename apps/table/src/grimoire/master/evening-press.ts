import { reopenEvening } from '../../dm/evening-close.ts';
import { WAY_BACK_MS } from '../../dm/journal-ui.ts';
import { dropEvening, evenings, journalOf, putBack } from '../../dm/journal.ts';
import type { Leaf } from '../../dm/leaves.ts';
import { placeOf } from '../../dm/place.ts';
import { rehearsing } from '../../dm/rehearsal.ts';
import { hushToasts, type Toast } from '../../dm/toast.ts';
import { show, type TvView } from '../../link.ts';
import { layOnTable, lies } from './casting.ts';
import { leafAt, type Desk, type Tab } from './desk.ts';
import { beginEvening, firstView, layTonight } from './gather.ts';
import { keepWords, playing } from './table-at.ts';

/**
 * The evening's own presses: it is begun and closed by the master alone, never by a picture that was
 * shown, and each of the three has its way back.
 */
interface Hands {
  readonly say: Toast;
  readonly draw: () => void;
  readonly toTab: (tab: Tab) => void;
  /** The game is at the open step. */
  readonly ribbon: () => void;
  /** The pen is laid down. */
  readonly lay: () => void;
  readonly press: (act: string, leaf: Leaf, at: number) => void;
  /** The same press with no notice of its own. */
  readonly silently: (act: string, at?: number) => void;
}

export function bindEvening(desk: Desk, hands: Hands) {
  const { campaign, leaves, ui } = desk;
  const { say, draw, toTab, silently } = hands;

  const begins = (at?: number) => {
    hands.lay();
    // Begun with the page that lies open, it is played from the very step that is open.
    const here = ui.tab === 'story' && at === ui.index;
    beginEvening(
      desk,
      () => {
        silently('evening-start');
      },
      at,
    );
    if (here) {
      hands.ribbon();
      draw();
      return;
    }
    // An evening begins with its first words, a scene goes on from the step it was left at.
    ui.placed = leafAt(desk).kind === 'chapter';
    if (ui.placed) keepWords(desk, 'ribbon', { i: 0, a: 0 });
    if (ui.tab === 'story') draw();
    else toTab('story');
  };

  let offered = false;
  const cast = (view: TvView) => {
    hands.ribbon();
    layOnTable(desk, view, say);
    // Nothing that is shown begins an evening by itself: the book says so once, and offers it.
    if (offered || playing(desk) || rehearsing(campaign.id)) return;
    if (view.kind === 'told' || view.kind === 'cover' || view.kind === 'black') return;
    offered = true;
    say(
      'Показано столу. Вечер ещё не начат, в летопись это не попадёт.',
      {
        label: 'Начать вечер',
        run: () => {
          begins(ui.tab === 'story' ? ui.index : undefined);
        },
      },
      WAY_BACK_MS,
    );
  };

  /** Closed by a slip: the evening goes on, and what lay on the table before its leaf comes back. */
  const goOnAgain = () => {
    if (!reopenEvening(campaign)) return;
    hushToasts();
    show(campaign.id, firstView(desk));
    draw();
  };

  /** Begun or closed: the page the evening closes on says itself what was done. */
  const end = (act: string) => {
    const last = ui.tab === 'story' && leafAt(desk).kind === 'ending';
    if (last) hands.ribbon();
    // Closed from the chronicle, the evening ends where the table is, not at a page the master looked at.
    const at = ui.tab === 'story' ? ui.index : placeOf(campaign, leaves, 'ribbon');
    if (act === 'evening-end') {
      silently(act, at ?? ui.index);
      // The page the evening closes on says it all itself, the way back too.
      if (!last) {
        layTonight(desk);
        toTab('gather');
        say(
          'Вечер закончен, всё сохранено.',
          { label: 'Вернуть вечер', run: goOnAgain },
          WAY_BACK_MS,
        );
      }
    } else hands.press(act, leafAt(desk), ui.index);
    draw();
  };

  /** An evening that was only tried is taken out of the chronicle; true when there was one. */
  const drop = (): boolean => {
    const gone = evenings(journalOf(campaign)).at(-1);
    const start = gone?.[0]?.at;
    if (!gone || start === undefined) return false;
    dropEvening(campaign, start);
    hushToasts();
    // Its leaf leaves the table with it.
    const lay = lies(desk);
    if (lay.kind === 'told') show(campaign.id, { kind: 'cover' });
    say(
      'Вечер стёрт из летописи.',
      {
        label: 'Вернуть',
        run: () => {
          putBack(campaign, gone);
          if (lay.kind === 'told') show(campaign.id, lay);
          draw();
        },
      },
      WAY_BACK_MS,
    );
    return true;
  };
  return { begins, cast, end, goOnAgain, drop };
}
