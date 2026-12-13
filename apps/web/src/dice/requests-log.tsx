import type { CheckRequestView, EntityRef } from '@ltw/contracts';
import { StatusPanel, useT } from '@ltw/ui';
import { useId } from 'react';

import type { WorldApi } from '../api/client.ts';
import { PlayerActionGlyph } from '../visual/glyph.tsx';
import { Medallion } from '../visual/medallion.tsx';
import { checkWords } from './checks.ts';
import { CheckIcon, checkAbility } from './check-icon.tsx';
import { CheckPortrait } from './check-recipients.tsx';
import { AnswerCheck } from './own-dice.tsx';
import { RerollCheck } from './reroll.tsx';
import { useDiceTable } from './table.tsx';
import {
  purposeWords,
  resultWords,
  rollerWords,
  rollMarks,
  subjectWords,
  sumWords,
  tableResult,
} from './words.ts';

function RequestCheck({ request }: { readonly request: CheckRequestView }) {
  const t = useT();
  const { check, mode } = request;
  return (
    <span className="dice-request-check" data-ability={checkAbility(check)}>
      <CheckIcon check={check} />
      <span>
        {checkWords(t, check, mode)}
        {request.private && <span className="muted">{`\u00a0· ${t('in private')}`}</span>}
      </span>
    </span>
  );
}

/**
 * The DM's requests (Stage 510): for a player, the checks the DM asks of its character, each with
 * its Roll; for the DM, the latest requests with who answered and whether the DC was met.
 */
export function Requests({
  master,
}: {
  readonly master?:
    { readonly api: WorldApi; readonly characters: readonly EntityRef[] } | undefined;
}) {
  const t = useT();
  const table = useDiceTable();
  const ids = useId();
  if (!table || table.requests.status !== 'ready') return null;
  const { requests } = table.requests.value;
  const characterId = table.characterId;
  if (!table.isDm) {
    if (requests.length === 0 || characterId === null) return null;
    return (
      <section className="sheet-section dice-asked" aria-labelledby={`${ids}-title`}>
        <h3 id={`${ids}-title`}>{t('The DM asks')}</h3>
        <ul className="dice-requests">
          {requests.map((request) => (
            <li key={request.requestId} className="dice-request is-open">
              <RequestCheck request={request} />
              <AnswerCheck request={request} />
            </li>
          ))}
        </ul>
      </section>
    );
  }
  if (!master || requests.length === 0) return null;
  const characters = new Map(master.characters.map((character) => [character.entityId, character]));
  return (
    <section className="sheet-section dice-asked" aria-labelledby={`${ids}-title`}>
      <h3 id={`${ids}-title`}>{t('Requests')}</h3>
      <ul className="dice-requests">
        {requests.map((request) => {
          const character = characters.get(request.characterId);
          return (
            <li key={request.requestId} className={`dice-request is-${request.status}`}>
              <div className="dice-request-recipient">
                {character ? (
                  <CheckPortrait api={master.api} character={character} />
                ) : (
                  <Medallion image={null} kind="character" size="sm" tone="party" />
                )}
                <div className="dice-request-what">
                  <strong>{character?.name ?? t('Someone at the table')}</strong>
                  <RequestCheck request={request} />
                  {request.dc !== undefined && (
                    <span className="muted">{t('DC {dc}', { dc: request.dc })}</span>
                  )}
                </div>
              </div>
              {request.status === 'open' ? (
                <span className="dice-request-state">
                  <span className="muted">{t('Waiting for the roll')}</span>
                  <button
                    type="button"
                    disabled={table.busy}
                    onClick={() => void table.cancel(request.requestId)}
                  >
                    {t('Withdraw')}
                  </button>
                </span>
              ) : request.status === 'cancelled' ? (
                <span className="dice-request-state muted">{t('Withdrawn')}</span>
              ) : (
                <span className="dice-request-state">
                  <strong>{request.total}</strong>
                  {request.success !== undefined && (
                    <span
                      className={`dice-plate-result is-${request.success ? 'success' : 'failure'}`}
                    >
                      {request.success ? t('Success') : t('Failure')}
                    </span>
                  )}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The latest rolls this perspective may see, newest first. */
export function RollLog() {
  const t = useT();
  const table = useDiceTable();
  const ids = useId();
  if (!table) return null;
  if (table.feed.status !== 'ready') {
    return (
      <StatusPanel
        state={table.feed.status === 'error' ? 'error' : 'loading'}
        label={table.feed.status === 'error' ? table.feed.message : t('Loading the rolls…')}
      />
    );
  }
  const rolls = [...table.feed.value.rolls]
    .filter((roll) => !table.flying.has(roll.rollId))
    .reverse();
  return (
    <section className="sheet-section dice-log" aria-labelledby={`${ids}-title`}>
      <h3 id={`${ids}-title`}>{t('Recent rolls')}</h3>
      {rolls.length === 0 ? (
        <p className="muted">{t('No dice have been rolled yet.')}</p>
      ) : (
        <ol className="dice-log-list">
          {rolls.map((entry) => (
            <li
              key={entry.rollId}
              className={`dice-log-entry${entry.hidden ? ' is-hidden' : ''}${entry.rerolled ? ' is-rerolled' : ''}`}
            >
              <p className="dice-log-who">
                <strong>{rollerWords(t, entry.roller, entry.subject)}</strong>
                <span>{subjectWords(t, entry.subject)}</span>
                {entry.hidden && <span className="dice-log-hidden">{t('Hidden')}</span>}
                {rollMarks(t, entry, table.isDm).map((mark) => (
                  <span key={mark} className="dice-log-mark">
                    {mark}
                  </span>
                ))}
              </p>
              {entry.groups.map((group, index) => {
                const result = resultWords(t, group);
                return (
                  <p key={index} className="dice-log-line">
                    <span className="muted">{purposeWords(t, group)}</span>
                    <span>{sumWords(group)}</span>
                    {result && (
                      <span
                        className={`dice-plate-result is-${group.critical ? 'critical' : (group.result ?? '')}`}
                      >
                        {result}
                      </span>
                    )}
                  </p>
                );
              })}
              {tableResult(entry) !== null && (
                <p className="dice-log-line dice-table-result">{tableResult(entry)}</p>
              )}
              {!table.isDm && entry.rollId === table.rerollable && <RerollCheck entry={entry} />}
              {table.isDm && entry.entered && !entry.confirmed && (
                <button
                  type="button"
                  className="dice-log-confirm"
                  disabled={table.busy}
                  onClick={() => void table.confirm(entry.rollId)}
                >
                  <PlayerActionGlyph name="confirm" />
                  {t('Confirm: the dice showed this')}
                </button>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
