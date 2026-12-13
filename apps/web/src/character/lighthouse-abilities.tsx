import type { Ability, CharacterDerived } from '@ltw/contracts';
import { useT } from '@ltw/ui';
import { useId, useState } from 'react';
import { Glyph } from '../visual/glyph.tsx';
import { ABILITY_GLYPHS } from '../visual/glyph-map.ts';
import { RollButton, useRollFor } from './roll-buttons.tsx';
import { ABILITY_NAMES, ABILITY_ORDER, signed } from './words.ts';

/** Six entries fit on one leaf. The selected ability carries its two distinct rolls. */
export function LighthouseAbilities({
  entityId,
  derived,
}: {
  readonly entityId: string;
  readonly derived: CharacterDerived;
}) {
  const t = useT();
  const id = useId();
  const roll = useRollFor(entityId);
  const [ability, setAbility] = useState<Ability>(() =>
    ABILITY_ORDER.reduce<Ability>(
      (best, key) => (derived.abilities[key].score > derived.abilities[best].score ? key : best),
      'str',
    ),
  );
  const selected = derived.abilities[ability];
  const name = t(ABILITY_NAMES[ability]);
  return (
    <section className="hero-section hero-ability-page" aria-labelledby={id}>
      <h3 id={id}>{t('Abilities and saving throws')}</h3>
      <div className="hero-seals" role="radiogroup" aria-labelledby={id}>
        {ABILITY_ORDER.map((key) => (
          <label key={key}>
            <input
              type="radio"
              name={id}
              value={key}
              checked={ability === key}
              onChange={() => {
                setAbility(key);
              }}
            />
            <Glyph name={ABILITY_GLYPHS[key]} />
            <span>{t(ABILITY_NAMES[key])}</span>
            <strong>{signed(derived.abilities[key].modifier)}</strong>
          </label>
        ))}
      </div>
      <div className="hero-ability-reading">
        <div className="ability-script">
          <h4>{name}</h4>
          <p>
            {t('Score')} {selected.score} · {t('Save {bonus}', { bonus: signed(selected.save) })}
            {selected.saveProficient && <> · {t('proficient')}</>}
          </p>
        </div>
        {roll && (
          <div className="ability-throws">
            <RollButton
              text="Check"
              label={t('Roll a {ability} check ({bonus})', {
                ability: name,
                bonus: signed(selected.modifier),
              })}
              onRoll={() => {
                roll({ kind: 'ability', ability });
              }}
            />
            <RollButton
              text="Save"
              label={t('Roll a {ability} saving throw ({bonus})', {
                ability: name,
                bonus: signed(selected.save),
              })}
              onRoll={() => {
                roll({ kind: 'save', ability });
              }}
            />
          </div>
        )}
      </div>
    </section>
  );
}
