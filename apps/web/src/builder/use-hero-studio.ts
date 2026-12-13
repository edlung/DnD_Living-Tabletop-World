import type {
  HeroEdition,
  HeroStudioAvailability,
  HeroStudioReply,
  ManuscriptInput,
  ManuscriptWords,
} from '@ltw/contracts';
import { useEffect, useRef, useState } from 'react';
import { ApiError, type WorldApi } from '../api/client.ts';

type Artist = 'portrait' | 'words';
type Message = 'busy' | 'retry' | 'failed' | 'unavailable' | 'budget' | null;
const newEdition = (): HeroEdition => ({
  creationId: crypto.randomUUID(),
  description: '',
  backstory: '',
});
export function useHeroStudio(api: WorldApi, visible: boolean) {
  const [edition, setEdition] = useState(newEdition);
  const [appearance, setAppearance] = useState('');
  const [idea, setIdea] = useState('');
  const [status, setStatus] = useState<HeroStudioAvailability | null>(null);
  const [loadingFailed, setLoadingFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [suggestion, setSuggestion] = useState<ManuscriptWords | null>(null);
  const [portrait, setPortrait] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<Artist, Message>>({
    portrait: null,
    words: null,
  });
  const pending = useRef(new Map<Artist, { id: string; input: ManuscriptInput }>());
  const running = useRef(new Map<Artist, AbortController>());
  useEffect(() => {
    if (!visible) return;
    const controller = new AbortController();
    setLoadingFailed(false);
    api
      .get<HeroStudioAvailability>('characters/studio', controller.signal, false)
      .then((value) => {
        if (!controller.signal.aborted) setStatus(value);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadingFailed(true);
      });
    return () => {
      controller.abort();
    };
  }, [api, visible, revision]);
  useEffect(
    () => () => {
      for (const c of running.current.values()) c.abort();
    },
    [api],
  );
  const message = (artist: Artist, value: Message) => {
    setMessages((before) => ({ ...before, [artist]: value }));
  };
  async function generate(artist: Artist, input: ManuscriptInput) {
    if (running.current.has(artist)) return;
    const controller = new AbortController();
    running.current.set(artist, controller);
    const click = pending.current.get(artist) ?? { id: crypto.randomUUID(), input };
    pending.current.set(artist, click);
    message(artist, 'busy');
    try {
      const result = await api.post<HeroStudioReply>(
        'characters/studio/' + artist,
        { requestId: click.id, creationId: edition.creationId, input: click.input },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      if (result.status === 'working') {
        message(artist, 'retry');
        return;
      }
      pending.current.delete(artist);
      if (result.status === 'portrait') {
        setPortrait(result.portraitId);
        message(artist, null);
      } else if (result.status === 'words') {
        setSuggestion(result.words);
        message(artist, null);
      } else message(artist, result.status);
    } catch (error) {
      if (!controller.signal.aborted) {
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
          pending.current.delete(artist);
          message(artist, 'failed');
        } else message(artist, 'retry');
      }
    } finally {
      if (running.current.get(artist) === controller) running.current.delete(artist);
    }
  }
  function reset() {
    for (const c of running.current.values()) c.abort();
    pending.current.clear();
    running.current.clear();
    setEdition(newEdition());
    setPortrait(null);
    setSuggestion(null);
    setAppearance('');
    setIdea('');
    setMessages({ portrait: null, words: null });
  }
  return {
    edition,
    setEdition,
    appearance,
    setAppearance,
    idea,
    setIdea,
    status,
    loadingFailed,
    reload: () => {
      setRevision((r) => r + 1);
    },
    messages,
    generate,
    portrait,
    setPortrait,
    suggestion,
    setSuggestion,
    reset,
  };
}
export type HeroStudioDraft = ReturnType<typeof useHeroStudio>;
