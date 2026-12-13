import type { EntityRef } from '@ltw/contracts';
import { useT } from '@ltw/ui';

import type { WorldApi } from '../api/client.ts';
import { Glyph } from '../visual/glyph.tsx';
import { CheckPortrait } from './check-recipients.tsx';
import { IllustratedSelect, type IllustratedOption } from './illustrated-select.tsx';

export function AudienceSelect({
  api,
  characters,
  illustrated,
  isDm,
  id,
  value,
  onChange,
}: {
  readonly api: WorldApi;
  readonly characters: readonly EntityRef[];
  readonly illustrated: boolean;
  readonly isDm: boolean;
  readonly id: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
}) {
  const t = useT();
  const options: IllustratedOption[] = [
    { value: 'table', label: t('Everyone at the table'), icon: <Glyph name="party" /> },
    ...(isDm
      ? [
          { value: 'hidden', label: t('Only me'), icon: <Glyph name="secret" /> },
          ...characters.map((character) => ({
            value: `to:${character.entityId}`,
            label: t('{name} and me', { name: character.name }),
            icon: <CheckPortrait api={api} character={character} />,
          })),
        ]
      : [{ value: 'dm', label: t('Only the DM and me'), icon: <Glyph name="secret" /> }]),
  ];
  return (
    <div className="dice-audience">
      <label id={`${id}-label`} htmlFor={id}>
        {t('Who sees it')}
      </label>
      {illustrated && typeof HTMLElement.prototype.showPopover === 'function' ? (
        <IllustratedSelect id={id} value={value} onChange={onChange} groups={[{ options }]} />
      ) : (
        <select
          id={id}
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
          }}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
