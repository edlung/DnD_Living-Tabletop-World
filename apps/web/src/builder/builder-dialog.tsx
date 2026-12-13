import { useHeroStudio } from './use-hero-studio.ts';
import { HeroStudio } from './hero-studio.tsx';
import { className } from '../character/words.ts';
import { Glyph, PlayerActionGlyph } from '../visual/glyph.tsx';
import type { CharacterOptionsResponse } from '@ltw/contracts';
import { StatusPanel, useT } from '@ltw/ui';
import { useContext, useId, useLayoutEffect, useRef, useState } from 'react';
import { CampaignThemeContext } from '../visual/campaign-themes/index.ts';
import { needsPageTurn, turnFolio } from '../book/volume-turn.tsx';

import type { WorldApi } from '../api/client.ts';
import { IconButton } from '../visual/icon-button.tsx';
import { EquipmentStep, SkillsStep } from './builder-choices.tsx';
import { SpellsStep } from './builder-spells.tsx';
import { AbilitiesStep } from './builder-abilities.tsx';
import { BuilderReview } from './builder-review.tsx';
import { BuilderRetry } from './builder-fields.tsx';
import { ClassStep, OriginStep } from './builder-steps.tsx';
import { useBuilder, type Builder } from './use-builder.ts';

/**
 * The character builder (docs/adr/0056-characters-from-the-srd.md §2): a dialog of steps — class,
 * origin, abilities, skills, equipment, spells — each marked while its choices do not hold, and a
 * last step that names the character and makes it through the World Engine. The DM may make it
 * for the player of a character; a player makes their own.
 */
const STEPS = [
  { title: 'Class', glyph: 'character', fields: ['classId'] },
  {
    title: 'Origin',
    glyph: 'history',
    fields: [
      'speciesId',
      'speciesOption',
      'size',
      'speciesAbility',
      'originFeat',
      'backgroundId',
      'increases',
      'languages',
    ],
  },
  { title: 'Abilities', glyph: 'roll', fields: ['abilities'] },
  {
    title: 'Skills',
    glyph: 'study',
    fields: [
      'skills',
      'moreSkills',
      'expertise',
      'tools',
      'fightingStyle',
      'order',
      'invocations',
      'weaponMasteries',
    ],
  },
  { title: 'Equipment', glyph: 'pack', fields: ['equipment'] },
  { title: 'Spells', glyph: 'cast', fields: ['cantrips', 'spells', 'spellbook', 'magicInitiate'] },
  { title: 'Name and make', glyph: 'add-character', fields: ['sheet'] },
] as const;

export interface BuilderPlayer {
  readonly characterId: string;
  readonly name: string;
}

export function BuilderDialog({
  bookNavigation = false,
  api,
  open,
  onClose,
  onMade,
  players = [],
}: {
  readonly bookNavigation?: boolean;
  readonly api: WorldApi;
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onMade: (characterId: string, name: string) => void;
  /** The DM's: the players' characters, to make one for the same player. */
  readonly players?: readonly BuilderPlayer[];
}) {
  const t = useT();
  const ids = useId();
  const ref = useRef<HTMLDialogElement>(null);
  const builder = useBuilder(api, open);
  const lighthouse = useContext(CampaignThemeContext) === 'lighthouse';
  const [step, setStep] = useState(0);
  // The native picker follows the user's choice immediately, while the old leaf is photographed.
  const [pickedStep, setPickedStep] = useState(0);
  const goToStep = (next: number) => {
    if (!needsPageTurn(pickedStep, next)) return;
    setPickedStep(next);
    turnFolio(
      () => {
        setStep(next);
      },
      next < pickedStep ? 'back' : 'forward',
    );
  };
  const studio = useHeroStudio(api, open && lighthouse && step === STEPS.length - 1);
  const [name, setName] = useState('');
  const [forPlayerOf, setPlayer] = useState('');
  const body = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (body.current) body.current.scrollTop = 0;
  }, [step]);
  const [footer, setFooter] = useState<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  const unfinished = STEPS.flatMap(({ title, fields, glyph }, index) => {
    const missing =
      (index === 0 && !builder.draft.classId) ||
      (index === 1 && (!builder.draft.speciesId || !builder.draft.backgroundId));
    return missing || fields.some((field) => builder.problemsOf(field).length)
      ? [{ index, title, glyph }]
      : [];
  });
  const options = builder.options;
  const currentStep = STEPS[step] ?? STEPS[0];
  const abilities = builder.draft.abilities;
  const assigningRolls =
    step === 2 &&
    abilities.method === 'rolled' &&
    !abilities.allocation?.slots.every((slot) => slot !== null);
  return (
    <dialog
      ref={ref}
      className="guide-dialog builder-dialog"
      data-page-turn={step}
      data-edition={lighthouse ? 'lighthouse' : undefined}
      aria-labelledby={`${ids}-title`}
      onCancel={(event) => {
        event.stopPropagation();
        event.preventDefault();
        if (!builder.making) onClose();
      }}
      onClose={(event) => {
        // React carries a dialog's close up its tree: the character dialog around it stays open.
        event.stopPropagation();
        if (open && event.target === event.currentTarget && !event.currentTarget.open) onClose();
      }}
    >
      <header className="guide-header">
        <h2 id={`${ids}-title`}>
          {lighthouse && <Glyph name="add-character" />}
          {t('Make a character')}
        </h2>
        <IconButton glyph="close" label={t('Close')} disabled={builder.making} onClick={onClose} />
      </header>
      <nav className="builder-nav" aria-label={t('Steps')}>
        <div className="builder-step-picker">
          <Glyph name={currentStep.glyph} />
          <select
            aria-label={t('Go to step')}
            value={pickedStep}
            disabled={builder.making || builder.uncertain}
            onChange={(event) => {
              goToStep(Number(event.target.value));
            }}
          >
            {STEPS.map((one, index) => (
              <option key={one.title} value={index}>
                {index + 1}. {t(one.title)}
                {index !== step && unfinished.some((item) => item.index === index)
                  ? ' ' + t('(to finish)')
                  : ''}
              </option>
            ))}
          </select>
        </div>
        <ol>
          {STEPS.map((one, index) => (
            <li key={one.title}>
              <button
                type="button"
                disabled={builder.making || builder.uncertain}
                aria-current={index === step ? 'step' : undefined}
                className={
                  unfinished.some((item) => item.index === index)
                    ? 'builder-nav-step builder-nav-open'
                    : 'builder-nav-step'
                }
                onClick={() => {
                  goToStep(index);
                }}
              >
                <PlayerActionGlyph name={one.glyph} />
                <span className="builder-nav-number">{index + 1}</span>
                <span className="builder-nav-title">{t(one.title)}</span>
                {unfinished.some((item) => item.index === index) && (
                  <span className="visually-hidden">{t('(to finish)')}</span>
                )}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <section ref={body} className="builder-body" aria-labelledby={`${ids}-step`}>
        <h3
          key={step}
          id={`${ids}-step`}
          className={lighthouse ? 'creation-leaf-title' : 'visually-hidden'}
        >
          {lighthouse && (
            <span aria-hidden="true">{['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][step]}</span>
          )}
          {t(currentStep.title)}
        </h3>
        {!options ? (
          builder.failed ? (
            <BuilderRetry label={t('The choices could not be read.')} onRetry={builder.retry} />
          ) : (
            <StatusPanel state="loading" label={t('Reading the choices…')} />
          )
        ) : step === STEPS.length - 1 ? (
          <BuilderReview
            edition={
              lighthouse &&
              (studio.edition.portraitId ||
                studio.edition.description.trim() ||
                studio.edition.backstory.trim())
                ? studio.edition
                : undefined
            }
            studio={
              lighthouse && (
                <HeroStudio
                  api={api}
                  studio={studio}
                  disabled={builder.making || builder.uncertain}
                  identity={{
                    name,
                    species:
                      options.species.find((s) => s.speciesId === builder.draft.speciesId)?.name ??
                      '',
                    vocation: builder.draft.classId ? className(t, builder.draft.classId) : '',
                    origin:
                      options.backgrounds.find((b) => b.backgroundId === builder.draft.backgroundId)
                        ?.name ?? '',
                  }}
                />
              )
            }
            options={options}
            builder={builder}
            players={players}
            name={name}
            onName={setName}
            forPlayerOf={forPlayerOf}
            onPlayer={setPlayer}
            unfinished={unfinished.filter((item) => item.index !== step)}
            onStep={goToStep}
            finishSlot={bookNavigation ? footer : null}
            onMade={(id, madeName) => {
              studio.reset();
              setName('');
              setPlayer('');
              setPickedStep(0);
              setStep(0);
              onMade(id, madeName);
            }}
          />
        ) : (
          <>
            {open && <Step index={step} options={options} builder={builder} api={api} />}
            {builder.previewState === 'error' && (
              <BuilderRetry
                label={t('Your choices could not be checked.')}
                onRetry={builder.retry}
              />
            )}
          </>
        )}
      </section>
      <footer className="guide-footer">
        <span className="guide-step">
          {t('Step {step} of {steps}', { step: step + 1, steps: STEPS.length })}
        </span>
        <div className="builder-footer-actions" ref={bookNavigation ? setFooter : undefined}>
          <button
            type="button"
            className="secondary"
            disabled={step === 0 || builder.making || builder.uncertain}
            onClick={() => {
              goToStep(step - 1);
            }}
          >
            <PlayerActionGlyph name="chevron-left" />
            {t('Back')}
          </button>
          {step < STEPS.length - 1 && (
            <button
              type="button"
              disabled={builder.making || assigningRolls}
              onClick={() => {
                goToStep(step + 1);
              }}
            >
              {t('Next')}
              <PlayerActionGlyph name="chevron-right" />
            </button>
          )}
        </div>
      </footer>
    </dialog>
  );
}

function Step({
  index,
  options,
  builder,
  api,
}: {
  readonly index: number;
  readonly api: WorldApi;
  readonly options: CharacterOptionsResponse;
  readonly builder: Builder;
}) {
  switch (index) {
    case 0:
      return <ClassStep options={options} builder={builder} />;
    case 1:
      return <OriginStep options={options} builder={builder} />;
    case 2:
      return <AbilitiesStep builder={builder} api={api} />;
    case 3:
      return <SkillsStep options={options} builder={builder} />;
    case 4:
      return <EquipmentStep options={options} builder={builder} />;
    default:
      return <SpellsStep options={options} builder={builder} />;
  }
}
