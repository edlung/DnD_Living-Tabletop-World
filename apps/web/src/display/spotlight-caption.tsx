import type { PlaySpotlight, PlayerAssetView, SpotlightActionKind } from '@ltw/contracts';
import { useT } from '@ltw/ui';
import { Medallion } from '../visual/medallion.tsx';

const ACTION: Readonly<Record<SpotlightActionKind, string>> = {
  inspect: 'Examining',
  talk: 'Conversation',
  evidence: 'Showing evidence',
  travel: 'Entering a place',
  take: 'Taking an item',
  drop: 'Dropping an item',
  give: 'Passing an item',
  use: 'Using an item',
  equip: 'Equipping an item',
  unequip: 'Removing equipment',
  move: 'Movement',
  attack: 'Attack',
  spell: 'Casting a spell',
  feature: 'Using a feature',
  save: 'Saving throw',
  'death-save': 'Death save',
  'turn-end': 'Turn finished',
  dash: 'Dash',
  disengage: 'Disengage',
  dodge: 'Dodge',
  help: 'Help',
  hide: 'Hide',
  influence: 'Influence',
  ready: 'Ready an action',
  search: 'Search',
  study: 'Study',
  utilize: 'Utilize',
  escape: 'Escape',
  release: 'Release',
  'first-aid': 'First aid',
  mount: 'Mount',
  dismount: 'Dismount',
};

export function SpotlightCaption({
  show,
  image,
}: {
  show: PlaySpotlight;
  image: PlayerAssetView | null;
}) {
  const t = useT();
  return (
    <aside className="display-spotlight" role="status" aria-live="polite" aria-atomic="true">
      <Medallion kind="character" tone="gold" image={image} />
      <div className="display-spotlight-words">
        <small>{t('In the spotlight')}</small>
        <strong>{show.hero.name}</strong>
        {show.action && (
          <span className="spotlight-action">
            {t(ACTION[show.action.kind])}
            {show.action.target && ' · ' + show.action.target}
          </span>
        )}
      </div>
    </aside>
  );
}
