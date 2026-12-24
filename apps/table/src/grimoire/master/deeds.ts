import { encounterOf, local } from '../../dm/fight-store.ts';
import { startFight } from '../../dm/fight.ts';
import { declareRest } from '../../dm/hand-ui.ts';
import type { TvView } from '../../link.ts';
import { pressBrawl } from './brawl.ts';
import { throwAgain } from './check.ts';
import type { Desk } from './desk.ts';
import { markPlayed } from './onward.ts';

/** The great deeds under the seals that are more than a leaf turned: a rest, a fight, the road on. */
interface Hands {
  readonly cast: (view: TvView) => void;
  readonly say: (text: string) => void;
  readonly ribbon: () => void;
}

/** True when the book is to be drawn again, null when the press is not one of these. */
export function pressDeed(
  desk: Desk,
  act: string,
  data: DOMStringMap,
  { cast, say, ribbon }: Hands,
  place: string | null,
): boolean | null {
  const { campaign, look, ui } = desk;
  const brawl = pressBrawl(desk, act, data);
  if (brawl === true) return true;
  switch (brawl ? 'g-war' : act) {
    case 'g-rest': {
      const camp = look.camp();
      if (camp && place) cast({ kind: 'scene', place, plate: camp });
      void declareRest(campaign, data['long'] === '1' ? 'long' : 'short').then(say);
      return true;
    }
    case 'g-throw-again':
      throwAgain(desk, data['key'] ?? '');
      return true;
    case 'g-goon':
      if (place) cast({ kind: 'scene', place });
      ui.tool = null;
      return true;
    case 'g-war': {
      const key = brawl ?? data['key'] ?? '';
      const encounter = encounterOf(campaign, key);
      if (!encounter) return false;
      if (!local(campaign, encounter).ended) startFight(campaign, key);
      ribbon();
      // Laid out from the step it is, the step is played.
      if (data['step']) markPlayed(desk);
      Object.assign(ui, {
        fight: key,
        item: null,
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
