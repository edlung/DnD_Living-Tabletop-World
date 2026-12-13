import type { HeroEdition } from '@ltw/contracts';
import type {
  CharacterCreatedResponse,
  CharacterOptionsResponse,
  CharacterPreviewResponse,
  ChoiceProblem,
  CommandRejected,
} from '@ltw/contracts';
import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError, type WorldApi } from '../api/client.ts';
import {
  EMPTY_DRAFT,
  choicesOf,
  previewChoices,
  reviseDraft,
  type Draft,
} from './builder-draft.ts';
export type { Draft } from './builder-draft.ts';

/**
 * The character builder's state (docs/adr/0056-characters-from-the-srd.md §2): what the campaign
 * offers, the choices made so far, the server's preview of them — its problems by field — and
 * the character made. The client proposes; the World Engine builds.
 */
export interface Builder {
  readonly options: CharacterOptionsResponse | null;
  readonly failed: boolean;
  readonly draft: Draft;
  readonly update: (change: Partial<Draft>) => void;
  readonly preview: CharacterPreviewResponse | null;
  readonly previewState: 'incomplete' | 'checking' | 'ready' | 'error';
  readonly retry: () => void;
  /** The problems of a field and the fields under it ("equipment" holds "equipment.picks"). */
  readonly problemsOf: (field: string) => readonly ChoiceProblem[];
  readonly make: (
    name: string,
    forPlayerOf: string | null,
    edition?: HeroEdition,
  ) => Promise<string | null>;
  readonly making: boolean;
  readonly uncertain: boolean;
  readonly refused: readonly ChoiceProblem[] | string | null;
}

export function useBuilder(api: WorldApi, open: boolean): Builder {
  const [options, setOptions] = useState<CharacterOptionsResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [check, setCheck] = useState<{
    draft: Draft;
    result: CharacterPreviewResponse | null;
  } | null>(null);
  const [revision, setRevision] = useState(0);
  const [making, setMaking] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [refused, setRefused] = useState<readonly ChoiceProblem[] | string | null>(null);
  const requestId = useRef(crypto.randomUUID());
  const submitting = useRef(false);
  const lastAllocation = useRef<Draft['abilities']['allocation']>(undefined);
  const current = check?.draft === draft ? check : null;
  const preview = current?.result ?? null;
  const previewState = current
    ? preview
      ? 'ready'
      : 'error'
    : choicesOf(draft)
      ? 'checking'
      : 'incomplete';
  const retry = () => {
    setFailed(false);
    setCheck(null);
    setRevision((value) => value + 1);
  };

  useEffect(() => {
    if (!open || options) return;
    const controller = new AbortController();
    api
      .get<CharacterOptionsResponse>('character-options', controller.signal, false)
      .then((value) => {
        if (!controller.signal.aborted) {
          setOptions(value);
          setFailed(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => {
      controller.abort();
    };
  }, [api, open, options, revision]);

  // The preview follows the choices, a moment after the last change.
  useEffect(() => {
    const choices = previewChoices(draft);
    if (!open || choices === null) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      api
        .post<CharacterPreviewResponse>('characters/preview', { choices }, controller.signal)
        .then((result) => {
          if (!controller.signal.aborted) setCheck({ draft, result });
        })
        .catch(() => {
          if (!controller.signal.aborted) setCheck({ draft, result: null });
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [api, draft, open, revision]);

  const update = useCallback(
    (change: Partial<Draft>) => {
      if (!options || submitting.current || uncertain) return;
      const ability = change.abilities;
      if (ability?.allocation) lastAllocation.current = ability.allocation;
      const patch =
        ability?.method === 'rolled' && !ability.allocation && lastAllocation.current
          ? { ...change, abilities: { ...ability, allocation: lastAllocation.current } }
          : change;
      setDraft((before) => reviseDraft(before, patch, options));
      setRefused(null);
    },
    [options, uncertain],
  );

  const problemsOf = useCallback(
    (field: string) =>
      (preview?.problems ?? []).filter(
        (problem) => problem.field === field || problem.field.startsWith(`${field}.`),
      ),
    [preview],
  );

  const make = useCallback(
    async (
      name: string,
      forPlayerOf: string | null,
      edition?: HeroEdition,
    ): Promise<string | null> => {
      const choices = choicesOf(draft);
      if (!choices || (!uncertain && !preview?.sheet) || !name.trim() || submitting.current)
        return null;
      submitting.current = true;
      setRefused(null);
      setMaking(true);
      try {
        const answer = await api.post<CharacterCreatedResponse | CommandRejected>(
          'characters',
          {
            requestId: requestId.current,
            name,
            ...(edition ? { edition } : {}),
            choices,
            ...(forPlayerOf === null ? {} : { forPlayerOf }),
          },
          new AbortController().signal,
        );
        setUncertain(false);
        requestId.current = crypto.randomUUID();
        if ('characterId' in answer) {
          lastAllocation.current = undefined;
          setDraft(EMPTY_DRAFT);
          setCheck(null);
          return answer.characterId;
        }
        const problems = (answer.details as { problems?: ChoiceProblem[] } | undefined)?.problems;
        setRefused(problems ?? answer.message);
        return null;
      } catch (error) {
        const unknown = !(error instanceof ApiError && error.status >= 400 && error.status < 500);
        setUncertain(unknown);
        setRefused(
          unknown
            ? 'The reply was interrupted. Retry the same creation to get your character.'
            : 'The character could not be made. Try again.',
        );
        if (!unknown) requestId.current = crypto.randomUUID();
        return null;
      } finally {
        submitting.current = false;
        setMaking(false);
      }
    },
    [api, draft, preview, uncertain],
  );

  return {
    options,
    failed,
    draft,
    update,
    preview,
    previewState,
    retry,
    problemsOf,
    make,
    making,
    uncertain,
    refused,
  };
}
