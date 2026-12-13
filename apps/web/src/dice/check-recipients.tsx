import type { EntityRef } from '@ltw/contracts';
import { useT } from '@ltw/ui';

import type { WorldApi } from '../api/client.ts';
import { Glyph } from '../visual/glyph.tsx';
import { Medallion } from '../visual/medallion.tsx';
import { usePortrait } from '../world/use-portrait.ts';

export function CheckPortrait({
  api,
  character,
}: {
  readonly api: WorldApi;
  readonly character: EntityRef;
}) {
  const image = usePortrait(api, character.entityId);
  return <Medallion image={image} kind={character.kind} size="sm" tone="party" />;
}

export function CheckRecipients({
  api,
  characters,
  everyone,
  name,
  chosen,
  onChoose,
}: {
  readonly api: WorldApi;
  readonly characters: readonly EntityRef[];
  readonly everyone: string;
  readonly name: string;
  readonly chosen: string;
  readonly onChoose: (id: string) => void;
}) {
  const t = useT();
  return (
    <fieldset className="dice-recipients">
      <legend>{t('Character')}</legend>
      <div className="dice-recipient-options">
        {characters.map((character) => (
          <label key={character.entityId}>
            <input
              className="visually-hidden"
              type="radio"
              name={name}
              value={character.entityId}
              checked={chosen === character.entityId}
              onChange={() => {
                onChoose(character.entityId);
              }}
            />
            <CheckPortrait api={api} character={character} />
            <span>{character.name}</span>
          </label>
        ))}
        {characters.length > 1 && (
          <label>
            <input
              className="visually-hidden"
              type="radio"
              name={name}
              value={everyone}
              checked={chosen === everyone}
              onChange={() => {
                onChoose(everyone);
              }}
            />
            <Glyph name="party" />
            <span>{t('Everyone at the table')}</span>
          </label>
        )}
      </div>
    </fieldset>
  );
}
