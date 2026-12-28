import { encounterOf, keepBefore, local } from '../../dm/fight-store.ts';
import { startFight } from '../../dm/fight.ts';
import { declareRest } from '../../dm/hand-ui.ts';
import { nightBefore } from '../../dm/hero-bag.ts';
import type { Toast } from '../../dm/toast.ts';
import type { TvView } from '../../link.ts';
import { pressBrawl } from './brawl.ts';
import { lies, takeBack } from './casting.ts';
import { throwAgain } from './check.ts';
import type { Desk } from './desk.ts';
import { markPlayed } from './onward.ts';
import { openItem } from './story.ts';

/** The great deeds under the seals that are more than a leaf turned: a rest, a fight, the road on. */
interface Hands {
  readonly cast: (view: TvView) => void;
  readonly say: Toast;
  readonly ribbon: () => void;
  readonly redraw: () => void;
}

/** True when the book is to be drawn again, null when the press is not one of these. */
export function pressDeed(
  desk: Desk,
  act: string,
  data: DOMStringMap,
  { cast, say, ribbon, redraw }: Hands,
  place: string | null,
): boolean | null {
  const { campaign, look, ui } = desk;
  const brawl = pressBrawl(desk, act, data);
  if (brawl === true) return true;
  switch (brawl ? 'g-war' : act) {
    case 'g-rest': {
      const camp = look.camp();
      if (camp && place) cast({ kind: 'scene', place, plate: camp });
      const long = data['long'] === '1';
      const back = nightBefore(campaign);
      void declareRest(campaign, long ? 'long' : 'short').then((words) => {
        // A night called by mistake gives the wounds back.
        const undo = () => {
          back();
          redraw();
        };
        say(
          words,
          long ? { label: 'Вернуть, как было', run: undo } : undefined,
          long ? 15_000 : 6000,
        );
        redraw();
      });
      return true;
    }
    case 'g-throw-again':
      throwAgain(desk, data['key'] ?? '');
      return true;
    case 'g-goon':
      // The night goes, and what lay on the table before it comes back.
      if (ui.before) takeBack(desk);
      else if (place) cast({ kind: 'scene', place });
      ui.tool = null;
      return true;
    case 'g-war': {
      const key = brawl ?? data['key'] ?? '';
      const encounter = encounterOf(campaign, key);
      if (!encounter) return false;
      // The scene first, then its fight: so the chronicle has them too.
      ribbon();
      const state = local(campaign, encounter);
      const lay = lies(desk);
      // What the table looked at waits for the end of the fight.
      if (!state.started && lay.kind !== 'fight') keepBefore(campaign.id, lay);
      if (!state.ended) startFight(campaign, key);
      // Laid out from the step it is, the step is played; any other waits open until the field is put away.
      const at = data['step'] ? null : openItem(desk);
      if (data['step']) markPlayed(desk);
      Object.assign(ui, {
        fight: key,
        item: at,
        tool: null,
        tab: 'story',
        side: 'l',
        draft: null,
      });
      return true;
    }
    default:
      return null;
  }
}
