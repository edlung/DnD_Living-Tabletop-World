import { anyone, placeName, thingOf, type Campaign } from '../data.ts';
import type { Cell } from '../fight/rules.ts';
import type { TvView } from '../link.ts';
import { evening } from '../words.ts';
import { TOLD_MARKS } from '../dm/told.ts';

/** What the DM's board draws over the map (ADR 0078 §1, §6); the TV gets none of it. */
export interface BoardMarks {
  /** Squares the chosen figure can move to, and squares its attack reaches. */
  readonly move?: readonly Cell[];
  readonly reach?: readonly Cell[];
  /** Figures that can be picked as the target now. */
  readonly targets?: readonly string[];
  readonly picked?: string | null;
}

/** A few words for what the table sees now: the evening's log keeps them. */
export function viewLabel(campaign: Campaign, view: TvView): string {
  switch (view.kind) {
    case 'black':
      return 'Экран погашен';
    case 'cover':
      return 'Обложка кампании';
    case 'seats':
      return 'Карты героев';
    case 'title':
      return evening(view.chapter);
    case 'scene':
      return placeName(campaign, view.place);
    case 'portrait':
      return anyone(campaign, view.person)?.name ?? 'Портрет';
    case 'item':
      return thingOf(campaign, view.item)?.name ?? 'Находка';
    case 'map':
      return 'Карта мира';
    case 'handout':
      return campaign.handouts.find((x) => x.key === view.handout)?.title ?? 'Раздатка';
    case 'told':
      return TOLD_MARKS[view.mark];
    case 'fight':
      return `Бой, раунд ${String(view.fight.round)}`;
  }
}
