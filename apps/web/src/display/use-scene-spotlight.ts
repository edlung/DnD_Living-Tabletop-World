import type { CastResponse, SpotlightGesture } from '@ltw/contracts';
import { useCallback, useContext, useRef } from 'react';
import type { WorldApi } from '../api/client.ts';
import { LiveRefreshContext } from '../api/live-context.ts';
import { useResource } from '../api/resource.ts';
import { useRereadOn } from '../world/use-world-data.ts';

/** Only an explicit tap in the scene or a conversation. Other sheets have no publisher. */
export function useSceneSpotlight(api: WorldApi, characterId: string | null) {
  const load = useCallback(
    (signal: AbortSignal) =>
      characterId ? api.get<CastResponse>('display/cast', signal, false) : Promise.resolve(null),
    [api, characterId],
  );
  const { resource, reread } = useResource('scene-director:' + (characterId ?? ''), load);
  useRereadOn(useContext(LiveRefreshContext), reread);
  const cast = resource.status === 'ready' ? resource.value : null;
  const pending = useRef(Promise.resolve());
  return (kind: SpotlightGesture['kind'], targetId: string) => {
    if (!characterId || !cast?.publishingPlay) return;
    const body: SpotlightGesture = { kind, characterId, targetId, revision: cast.revision };
    pending.current = pending.current
      .then(async () => {
        await api.post('display/scene-gesture', body, AbortSignal.timeout(3000));
      })
      .catch(() => undefined);
  };
}
