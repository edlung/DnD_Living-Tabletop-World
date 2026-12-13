import {
  ABILITIES,
  CREATION_STEPS,
  countAbilityDice,
  type CreationShow,
  type ShownAbilityThrow,
  type ShownCreationPage,
} from '@ltw/contracts';
import { readableLabel, useT } from '@ltw/ui';
import { useEffect, useRef, useState } from 'react';
import { AbilityDiceTray } from '../builder/ability-dice-tray.tsx';
import { ThrowResult } from '../builder/ability-throw-result.tsx';
import { ABILITY_NAMES, skillName } from '../character/words.ts';

const plateNames = [
  'grimoire',
  'compass',
  'dice',
  'inkwell',
  'satchel',
  'lantern',
  'shield',
] as const;
const plate = (step: number) =>
  new URL(
    `../visual/campaign-themes/lighthouse/plates/${plateNames[step] ?? 'grimoire'}.webp`,
    import.meta.url,
  ).href;

function ScoreBank({ rolls, totals }: { rolls: ShownAbilityThrow[]; totals?: number[] }) {
  const t = useT();
  return (
    <ol className="tv-score-bank" aria-label={t('Ability rolls')}>
      {ABILITIES.map((_, i) => {
        const row = rolls.find((r) => r.index === i);
        const value = totals?.[i] ?? (row ? countAbilityDice(row.faces).total : undefined);
        return (
          <li key={i} data-empty={value === undefined || undefined}>
            {value ?? '·'}
          </li>
        );
      })}
    </ol>
  );
}

/** Keep one GPU tray warm across the six rolls. A new receipt starts it only once. */
function TvRoll({
  roll,
  seat,
  previous,
  onDone,
}: {
  roll: ShownAbilityThrow | undefined;
  seat: string;
  previous: ShownAbilityThrow[];
  onDone: (id: string) => void;
}) {
  const t = useT();
  const receipt = useRef(roll);
  if (receipt.current?.id !== roll?.id) receipt.current = roll;
  const current = receipt.current;
  const [landed, setLanded] = useState('');
  const active = current && current.id !== landed ? current : null;
  const finish = useRef(onDone);
  finish.current = onDone;
  useEffect(() => {
    if (!current || current.id !== landed) return;
    const timer = window.setTimeout(() => {
      finish.current(current.id);
    }, 2400);
    return () => {
      clearTimeout(timer);
    };
  }, [current, landed]);
  return (
    <section
      className={current ? 'creation-tv tv-throw' : undefined}
      hidden={!current}
      aria-label={t('Ability rolls')}
      data-throw-id={current?.id}
      data-landed={(!!current && !active) || undefined}
    >
      {current && (
        <header>
          <div>
            <p className="tv-creation-by">{t('At the table · {name}', { name: seat })}</p>
            <h1>{t('Throw {n} of 6', { n: current.index + 1 })}</h1>
          </div>
          <ScoreBank rolls={active ? previous : [...previous, current]} />
        </header>
      )}
      <AbilityDiceTray
        spectator
        active={active}
        last={active ? undefined : current?.faces}
        onLand={() => {
          if (current) setLanded(current.id);
        }}
      />
      {current && (
        <footer role="status">
          {active ? <span>{t('Rolling four dice…')}</span> : <ThrowResult faces={current.faces} />}
        </footer>
      )}
    </section>
  );
}

function Folio({
  page,
  seat,
  rolls,
  hero,
  finalStats,
}: {
  finalStats: CreationShow['finalStats'];
  page: ShownCreationPage | null;
  seat: string;
  rolls: ShownAbilityThrow[];
  hero: string | null;
}) {
  const t = useT();
  const step = hero ? 6 : (page?.step ?? 0);
  const scores = finalStats?.scores ?? page?.scores;
  const title = hero || page?.name || t('New hero');
  const identity = [page?.species, page?.className].filter(Boolean).join(' · ');
  const rows = page
    ? [
        [t('Class'), page.className],
        [t('Species'), [page.species, page.lineage].filter(Boolean).join(' · ')],
        [t('Background'), page.background],
        ...(step === 1
          ? [
              [t('Languages'), page.languages.join(', ')],
              [t('Origin feat'), page.originFeat],
            ]
          : []),
      ].filter((row) => row[1])
    : [];
  const training = page
    ? [
        [t('Class skills'), page.skills.map((s) => skillName(t, s)).join(', ')],
        [t('Expertise'), page.expertise.map((s) => skillName(t, s)).join(', ')],
        [
          t('Class choices'),
          [...page.training, ...(page.order ? [t(readableLabel(page.order))] : [])].join(', '),
        ],
      ].filter(([, value]) => value)
    : [];
  const list = step === 4 ? page?.equipment : page?.spells;
  return (
    <section
      className="creation-tv tv-folio"
      aria-label={t('Character creation on TV')}
      data-step={step}
      data-finished={!!hero || undefined}
    >
      <div className="tv-spread">
        <header className="tv-cover">
          <img src={plate(step)} alt="" />
          <div>
            <p className="tv-creation-by">{t('At the table · {name}', { name: seat })}</p>
            <h1>{title}</h1>
            {identity && <p>{identity}</p>}
          </div>
        </header>
        <article className="tv-parchment">
          <p className="tv-leaf-number">
            {hero
              ? t('Character created')
              : t('Step {step} of {steps}', { step: step + 1, steps: CREATION_STEPS.length })}
          </p>
          <h2>{hero ? t('Welcome to the party') : t(CREATION_STEPS[step] ?? 'Class')}</h2>
          {(step === 0 || step === 1 || step === 6) &&
            (rows.length ? (
              <dl className="tv-identity">
                {rows.map(([key, value]) => (
                  <div key={key}>
                    <dt>{key}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              !hero && <p>{t('The player is choosing…')}</p>
            ))}
          {scores && (step === 2 || step === 6) && (
            <>
              {step === 2 && page?.method === 'rolled' && (
                <ScoreBank rolls={rolls} totals={page.totals} />
              )}
              <dl
                className="tv-abilities"
                aria-label={t(finalStats ? 'Abilities' : 'Base ability scores')}
              >
                {ABILITIES.map((a) => (
                  <div key={a}>
                    <dt>{t(ABILITY_NAMES[a])}</dt>
                    <dd>{scores[a] ?? '—'}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
          {finalStats && (
            <p>
              {t('Hit points')} · <strong>{finalStats.hp}</strong>
            </p>
          )}
          {step === 3 &&
            (training.length ? (
              <dl className="tv-identity">
                {training.map(([key, value]) => (
                  <div key={key}>
                    <dt>{key}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p>{t('The player is choosing…')}</p>
            ))}
          {step >= 4 &&
            step <= 5 &&
            (list?.length ? (
              <ul className="tv-choices">
                {list.map((value, i) => (
                  <li key={i}>{value}</li>
                ))}
              </ul>
            ) : (
              <p>{t(step === 5 ? 'No spells selected' : 'The player is choosing…')}</p>
            ))}
        </article>
      </div>
    </section>
  );
}

/** Consume authorized receipts once. A changed DM cast unmounts the whole queue immediately. */
export function CreationTelevision({
  show,
  revision,
  campaign,
  fresh,
  onFinished,
}: {
  show: CreationShow;
  revision: number;
  campaign: string;
  fresh: boolean;
  onFinished: (revision: number) => void;
}) {
  const t = useT();
  const storage = 'ltw.creation-screen.' + campaign;
  const [played, setPlayed] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storage) ?? 'null') as {
        revision: number;
        played: string[];
      } | null;
      if (saved?.revision === revision && Array.isArray(saved.played)) return saved.played;
    } catch {
      /* Storage is optional on a paired screen. */
    }
    return !fresh && show.done ? show.rolls.map((r) => r.id) : [];
  });
  // A returning TV can have heard only the first few throws when the player finishes the sixth.
  const [dismissed, setDismissed] = useState(
    !fresh && show.done && show.rolls.every((r) => played.includes(r.id)),
  );
  const next = show.rolls.find((r) => !played.includes(r.id));
  const hasPending = next !== undefined;
  const hero = show.done && show.mode === 'whole' ? show.heroName : null;
  useEffect(() => {
    try {
      sessionStorage.setItem(storage, JSON.stringify({ revision, played }));
    } catch {
      /* Playback still works in memory. */
    }
  }, [played, revision, storage]);
  useEffect(() => {
    if (!hero || hasPending || dismissed) return;
    const timer = window.setTimeout(() => {
      setDismissed(true);
    }, 3500);
    return () => {
      clearTimeout(timer);
    };
  }, [hero, hasPending, dismissed]);
  const [joining, setJoining] = useState(
    fresh && show.mode === 'whole' && !show.page && !show.done,
  );
  const pageReady = !!show.page || show.done;
  useEffect(() => {
    if (!joining) return;
    if (pageReady) {
      setJoining(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setJoining(false);
    }, 3500);
    return () => {
      clearTimeout(timer);
    };
  }, [joining, pageReady]);
  const needsTray = show.mode === 'rolls' || show.page?.step === 2 || show.rolls.length > 0;
  const finished = show.done && (dismissed || (!hasPending && !hero));
  useEffect(() => {
    if (finished) onFinished(revision);
  }, [finished, onFinished, revision]);
  if (finished) return null;
  return (
    <>
      {joining && !pageReady && !next && (
        <aside className="tv-creator-joining" role="status">
          <span>{t('Character creation')}</span>
          <strong>{show.seatName}</strong>
        </aside>
      )}
      {needsTray && (
        <TvRoll
          roll={next}
          previous={show.rolls.filter((r) => played.includes(r.id))}
          seat={show.seatName}
          onDone={(id) => {
            setPlayed((ids) => [...ids, id]);
          }}
        />
      )}
      {!next && show.mode === 'whole' && (hero || (!show.done && show.page)) && (
        <Folio
          finalStats={show.finalStats}
          hero={hero}
          page={show.page}
          rolls={show.rolls}
          seat={show.seatName}
        />
      )}
    </>
  );
}
