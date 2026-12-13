import type { EntityRef, TableKey, TableOfferResponse } from '@ltw/contracts';
import { LanguageProvider, StatusPanel, useT } from '@ltw/ui';
import { useEffect, useId, useState, type SubmitEvent } from 'react';

import { campaignTheme } from '../visual/campaign-themes/index.ts';
import { Glyph, PlayerActionGlyph } from '../visual/glyph.tsx';
import { Field } from './account-forms.tsx';
import type { TableRefusal } from './table-flow.ts';

/**
 * The table's join page (docs/adr/0042-table-display.md §5; docs/adr/0073-table-ideas.md §7): the
 * link's free seats — or first its code, typed — then one chosen, and the person sits down in
 * this browser at once: a guest for an evening invents no login. Who wants one — to come back
 * from another device — says so first, and the chosen seat's invitation then goes to the usual
 * join page.
 */
type Step =
  | { readonly kind: 'code' }
  | { readonly kind: 'reading' }
  | { readonly kind: 'offer'; readonly offer: TableOfferResponse }
  | { readonly kind: 'refused' | 'limited' | 'unreachable' };

export function TableJoin({
  linked,
  onOffer,
  onChoose,
}: {
  /** The page opened with the link's token (no code to type). */
  readonly linked: boolean;
  readonly onOffer: (key: TableKey | null) => Promise<TableOfferResponse | TableRefusal>;
  readonly onChoose: (
    key: TableKey | null,
    character: EntityRef,
    how: 'here' | 'login',
  ) => Promise<'ok' | 'taken' | TableRefusal>;
}) {
  const t = useT();
  const [step, setStep] = useState<Step>(linked ? { kind: 'reading' } : { kind: 'code' });
  const [code, setCode] = useState('');
  const [key, setKey] = useState<TableKey | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // "I want a login": off unless asked for — a guest sits down in this browser.
  const [login, setLogin] = useState(false);

  const read = async (next: TableKey | null) => {
    setStep({ kind: 'reading' });
    const answer = await onOffer(next);
    if (typeof answer === 'string') setStep({ kind: answer });
    else {
      setKey(next);
      setStep({ kind: 'offer', offer: answer });
    }
  };
  useEffect(() => {
    if (linked) void read(null);
    // The link is read once, as the page opens.
  }, []);

  async function typed(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = code.replace(/[\s-]/g, '').toUpperCase();
    if (!/^[A-HJKMNP-Z2-9]{8}$/.test(clean)) {
      setProblem(t('A table code is eight letters and digits, as the screen shows it.'));
      return;
    }
    setProblem(null);
    await read({ code: clean });
  }

  const choose = async (character: EntityRef) => {
    setBusy(true);
    setProblem(null);
    const answer = await onChoose(key, character, login ? 'login' : 'here');
    setBusy(false);
    if (answer === 'ok') return;
    if (answer === 'taken') {
      setProblem(
        t('Someone took {name} a moment ago. Choose another hero.', { name: character.name }),
      );
      await read(key);
      return;
    }
    setStep({ kind: answer });
  };

  if (step.kind === 'reading') {
    return <StatusPanel state="loading" label={t('Reading the table…')} />;
  }
  if (step.kind === 'code') {
    return (
      <form className="account-form" noValidate onSubmit={(event) => void typed(event)}>
        <p>{t('Type the code the table’s screen or the DM shows.')}</p>
        <Field label={t('Table code')} error={problem}>
          {(control) => (
            <input
              {...control}
              value={code}
              onChange={(event) => {
                setCode(event.target.value);
              }}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={12}
            />
          )}
        </Field>
        <div className="action-row">
          <button className="primary-button" type="submit">
            <Glyph name="sign-in" />
            {t('Find the table')}
          </button>
        </div>
      </form>
    );
  }
  if (step.kind !== 'offer') {
    return (
      <div className="account-error" role="alert">
        <p>
          {step.kind === 'limited'
            ? t('Too many tries. Wait a minute, then try again.')
            : step.kind === 'unreachable'
              ? t('The table could not be reached. Check your connection, then try again.')
              : t('This table link is closed or its code is wrong. Ask the DM.')}
        </p>
        <button
          onClick={() => {
            setStep(linked ? { kind: 'reading' } : { kind: 'code' });
            if (linked) void read(null);
          }}
        >
          <PlayerActionGlyph name="refresh" />
          {t('Try again')}
        </button>
      </div>
    );
  }
  const { offer } = step;
  const lighthouse = campaignTheme(offer.campaignName)?.id === 'lighthouse';
  const form = (
    <TableOffer
      offer={offer}
      lighthouse={lighthouse}
      busy={busy}
      problem={problem}
      login={login}
      onLogin={setLogin}
      onChoose={(character) => void choose(character)}
    />
  );
  return lighthouse ? <LanguageProvider language={offer.language}>{form}</LanguageProvider> : form;
}

function TableOffer({
  offer,
  lighthouse,
  busy,
  problem,
  login,
  onLogin,
  onChoose,
}: {
  readonly offer: TableOfferResponse;
  readonly lighthouse: boolean;
  readonly busy: boolean;
  readonly problem: string | null;
  /** The person asked for a login: the seat chosen goes to the join page. */
  readonly login: boolean;
  readonly onLogin: (login: boolean) => void;
  readonly onChoose: (character: EntityRef) => void;
}) {
  const t = useT();
  const id = useId();
  const Heading = lighthouse ? 'h1' : 'h3';
  // This browser may sit at the table already (a guest who scanned the code again): the way back.
  const back = (
    <p className="table-back">
      {t('Already sat down on this device?')} <a href="/">{t('Open the table')}</a>
    </p>
  );
  return (
    <section
      data-seat-edition={lighthouse ? 'lighthouse' : undefined}
      lang={lighthouse ? offer.language : undefined}
      className="table-offer"
      aria-labelledby={`${id}-title`}
    >
      <p className="eyebrow">{offer.campaignName}</p>
      <Heading id={`${id}-title`}>{t('Choose your hero')}</Heading>
      {lighthouse && offer.characters.length > 0 && (
        <p>{t('Choose any available hero. You can also create your own once seated.')}</p>
      )}
      {problem && (
        <p className="account-error" role="alert">
          {problem}
        </p>
      )}
      {offer.characters.length === 0 ? (
        <>
          <p>{t('Every seat at this table is taken. Ask the DM.')}</p>
          {back}
        </>
      ) : (
        <>
          {/* Asked before the heroes: what a press does depends on it. */}
          <label className="table-login">
            <input
              type="checkbox"
              checked={login}
              disabled={busy}
              onChange={(event) => {
                onLogin(event.target.checked);
              }}
            />
            {t('I have a login or want one — to come back from any device')}
          </label>
          <p role="status">
            {login
              ? t('Press a hero: next you sign in or create a login.')
              : t('Press a hero to sit down and play on this device. Nothing to remember.')}
          </p>
          <ul className="table-seats">
            {offer.characters.map((character) => (
              <li key={character.entityId}>
                <button
                  className="table-seat"
                  aria-disabled={busy}
                  aria-label={t('Play {name}', { name: character.name })}
                  onClick={() => {
                    if (!busy) onChoose(character);
                  }}
                >
                  <Glyph name="character" />
                  {character.name}
                </button>
              </li>
            ))}
          </ul>
          {back}
        </>
      )}
    </section>
  );
}
