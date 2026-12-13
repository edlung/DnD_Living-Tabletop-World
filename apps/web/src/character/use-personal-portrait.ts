import { useEffect, useState } from 'react';
import type { WorldApi } from '../api/client.ts';

/** Authenticated bytes for one private portrait; a change of seat never reuses its previous URL. */
export function usePersonalPortrait(api: WorldApi, id: string | null, kind: 'draft' | 'hero') {
  const [loaded, setLoaded] = useState<{
    api: WorldApi;
    id: string;
    kind: string;
    url: string;
  } | null>(null);
  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    let url: string | undefined;
    api
      .studioPortrait(id, kind, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setLoaded({ api, id, kind, url });
      })
      .catch(() => {});
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [api, id, kind]);
  return loaded && loaded.api === api && loaded.id === id && loaded.kind === kind
    ? loaded.url
    : null;
}
