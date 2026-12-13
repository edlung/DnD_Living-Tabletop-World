import type { ReactNode } from 'react';
import type { HeroEdition, CharacterOptionsResponse } from '@ltw/contracts';
import { useT } from '@ltw/ui';
import { useId } from 'react';
import { createPortal } from 'react-dom';
import { ABILITY_NAMES, ABILITY_ORDER, className, signed, skillName } from '../character/words.ts';
import { PlayerActionGlyph } from '../visual/glyph.tsx';
import type { GlyphName } from '../visual/ui-kit-names.ts';
import type { BuilderPlayer } from './builder-dialog.tsx';
import { BuilderRetry, Field, Problems } from './builder-fields.tsx';
import type { Builder } from './use-builder.ts';

/** SRD 5.2.1's Starting Equipment at Higher Levels, a guide for the DM. */
const higherLevelGear = (level: number): string =>
  level <= 4
    ? 'one Common magic item'
    : level <= 10
      ? '500 GP plus 1d10 × 25 GP, one Common and one Uncommon magic item'
      : level <= 16
        ? '5,000 GP plus 1d10 × 250 GP, two Common, three Uncommon and one Rare magic item'
        : '20,000 GP plus 1d10 × 250 GP, two Common, four Uncommon, three Rare and one Very Rare magic item';

/** The last step: what the choices make, a name, and the character made. */
export function BuilderReview({
  edition,
  studio,
  finishSlot,
  name,
  onName,
  forPlayerOf,
  onPlayer,
  unfinished,
  onStep,
  options,
  builder,
  players,
  onMade,
}: {
  readonly studio: ReactNode;
  readonly edition: HeroEdition | undefined;
  readonly finishSlot: HTMLDivElement | null;
  readonly name: string;
  readonly onName: (name: string) => void;
  readonly forPlayerOf: string;
  readonly onPlayer: (id: string) => void;
  readonly unfinished: readonly { index: number; title: string; glyph: GlyphName }[];
  readonly onStep: (index: number) => void;
  readonly options: CharacterOptionsResponse;
  readonly builder: Builder;
  readonly players: readonly BuilderPlayer[];
  readonly onMade: (characterId: string, name: string) => void;
}) {
  const t = useT();
  const formId = useId();
  const sheet = builder.preview?.sheet ?? null;
  const problems = builder.preview?.problems ?? [];
  const refused = builder.refused;
  const action = builder.making
    ? 'Making…'
    : builder.uncertain
      ? 'Retry creation'
      : 'Make the character';
  const spellName = (spellId: string) =>
    options.spells.find((spell) => spell.spellId === spellId)?.name ?? spellId;
  const make = (
    <button
      type="submit"
      form={formId}
      aria-label={t(action)}
      disabled={(!sheet && !builder.uncertain) || name.trim() === '' || builder.making}
    >
      <PlayerActionGlyph name={builder.uncertain ? 'refresh' : 'add-character'} />
      <span className="builder-make-label">{t(action)}</span>
      <span className="builder-make-short" aria-hidden="true">
        {t(builder.making ? 'Making…' : builder.uncertain ? 'Try again' : 'Create')}
      </span>
    </button>
  );
  return (
    <form
      className="builder-step"
      id={formId}
      onSubmit={(event) => {
        event.preventDefault();
        const hero = name.trim();
        void builder.make(hero, forPlayerOf || null, edition).then((id) => {
          if (id) onMade(id, hero);
        });
      }}
    >
      <Field label={t('Name')}>
        {(id) => (
          <input
            id={id}
            autoComplete="off"
            disabled={builder.making || builder.uncertain}
            aria-describedby={sheet && !name.trim() ? formId + '-name-hint' : undefined}
            value={name}
            maxLength={120}
            required
            onChange={(event) => {
              onName(event.target.value);
            }}
          />
        )}
      </Field>
      {sheet && !name.trim() && (
        <p className="builder-note muted" id={formId + '-name-hint'}>
          {t('Enter a name to create your character.')}
        </p>
      )}
      {studio}
      {players.length > 0 && (
        <Field label={t('Whose character')}>
          {(id) => (
            <select
              id={id}
              disabled={builder.making || builder.uncertain}
              value={forPlayerOf}
              onChange={(event) => {
                onPlayer(event.target.value);
              }}
            >
              <option value="">{t('Nobody’s yet: invite a player to it')}</option>
              {players.map((player) => (
                <option key={player.characterId} value={player.characterId}>
                  {t('The player of {name}', { name: player.name })}
                </option>
              ))}
            </select>
          )}
        </Field>
      )}
      {sheet ? (
        <dl className="builder-facts builder-summary">
          <dt>{t('Class')}</dt>
          <dd>{sheet.classes.map((entry) => className(t, entry.classId)).join(', ')}</dd>
          <dt>{t('Species')}</dt>
          <dd>
            {options.species.find((entry) => entry.speciesId === builder.draft.speciesId)?.name}
          </dd>
          <dt>{t('Background')}</dt>
          <dd>
            {
              options.backgrounds.find((entry) => entry.backgroundId === builder.draft.backgroundId)
                ?.name
            }
          </dd>
          <dt>{t('Hit points')}</dt>
          <dd>{sheet.hitPoints.max}</dd>
          <dt>{t('Armor Class')}</dt>
          <dd>{t('{ac} before armor is worn', { ac: sheet.armorClass })}</dd>
          <dt>{t('Speed')}</dt>
          <dd>{t('{speed} ft', { speed: sheet.speedFt })}</dd>
          <dt className="builder-detail-fact">{t('Abilities')}</dt>
          <dd>
            {ABILITY_ORDER.map(
              (ability) =>
                `${t(ABILITY_NAMES[ability])} ${String(sheet.abilities[ability])} (${signed(Math.floor((sheet.abilities[ability] - 10) / 2))})`,
            ).join(', ')}
          </dd>
          <dt className="builder-detail-fact">{t('Skills')}</dt>
          <dd>{sheet.skills.proficient.map((skill) => skillName(t, skill)).join(', ')}</dd>
          {sheet.spellcasting.length > 0 && (
            <>
              <dt className="builder-detail-fact">{t('Spells')}</dt>
              <dd>
                {sheet.spellcasting.flatMap((source) => source.spells.map(spellName)).join(', ')}
              </dd>
            </>
          )}
          <dt className="builder-detail-fact">{t('Equipment')}</dt>
          <dd>
            {builder.preview?.items
              .map((item) =>
                item.quantity > 1 ? `${String(item.quantity)} × ${item.name}` : item.name,
              )
              .join(', ')}
          </dd>
        </dl>
      ) : builder.previewState === 'checking' ? (
        <p role="status" className="muted">
          {t('Checking your choices…')}
        </p>
      ) : builder.previewState === 'error' ? (
        <BuilderRetry label={t('Your choices could not be checked.')} onRetry={builder.retry} />
      ) : (
        unfinished.length > 0 && (
          <fieldset className="builder-review-links">
            <legend>{t('Choices to finish')}</legend>
            {unfinished.map(({ index, title, glyph }) => (
              <button
                key={index}
                type="button"
                onClick={() => {
                  onStep(index);
                }}
              >
                <PlayerActionGlyph name={glyph} />
                {t(title)}
              </button>
            ))}
          </fieldset>
        )
      )}
      {options.startingLevel > 1 && (
        <p className="muted builder-note">
          {t(
            'Characters here start at level {level}: once made, take the levels one by one on the sheet.',
            { level: options.startingLevel },
          )}{' '}
          {t('More equipment is the DM’s to give; the SRD suggests {gear}.', {
            gear: t(higherLevelGear(options.startingLevel)),
          })}
        </p>
      )}
      <Problems problems={problems} />
      {refused !== null && (
        <p className="builder-over" role="alert">
          {typeof refused === 'string'
            ? t(refused)
            : refused.map((one) => t(one.message, one.params)).join(' ')}
        </p>
      )}
      {finishSlot ? createPortal(make, finishSlot) : make}
    </form>
  );
}
