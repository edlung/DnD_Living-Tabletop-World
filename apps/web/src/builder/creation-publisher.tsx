import type { CastResponse, CreationPage, CreationPageRequest } from '@ltw/contracts';
import { useT } from '@ltw/ui';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { WorldApi } from '../api/client.ts';
import { LiveRefreshContext } from '../api/live-context.ts';
import { useResource } from '../api/resource.ts';
import { useRereadOn } from '../world/use-world-data.ts';
import { Glyph } from '../visual/glyph.tsx';
import type { Draft } from './builder-draft.ts';

export function CreationPublisher({
  api,
  draft,
  step,
  name,
}: {
  api: WorldApi;
  draft: Draft;
  step: number;
  name: string;
}) {
  const t = useT();
  const read = useCallback(
    (signal: AbortSignal) => api.get<CastResponse>('display/cast', signal, false),
    [api],
  );
  const { resource, reread } = useResource('builder-cast', read);
  useRereadOn(useContext(LiveRefreshContext), reread);
  useEffect(() => {
    const timer = window.setInterval(reread, 1250);
    return () => {
      clearInterval(timer);
    };
  }, [reread]);
  const mode = resource.status === 'ready' ? resource.value.publishingCreation : undefined;
  const revision = resource.status === 'ready' ? resource.value.revision : 0;
  const [writer] = useState(() => crypto.randomUUID());
  const serial = useRef(0);
  const page = useMemo(
    (): CreationPage => ({
      step,
      name: name.trim().slice(0, 120),
      classId: draft.classId,
      speciesId: draft.speciesId,
      backgroundId: draft.backgroundId,
      method: draft.abilities.method,
      ...(draft.abilities.method === 'rolled'
        ? { slots: draft.abilities.allocation?.slots }
        : { base: draft.abilities.base }),
      details: {
        speciesOption: draft.speciesOption,
        originFeat: draft.originFeat,
        languages: draft.languages,
        expertise: draft.expertise,
        tools: draft.tools.filter(Boolean),
        order: draft.order,
        weaponMasteries: draft.weaponMasteries,
        fightingStyle: draft.fightingStyle,
        invocations: draft.invocations,
      },
      skills: [...new Set([...draft.skills, ...draft.moreSkills])],
      equipment: { ...draft.equipment, picks: draft.equipment.picks.filter(Boolean) },
      spells: [
        ...new Set([
          ...draft.cantrips,
          ...draft.spells,
          ...draft.spellbook,
          ...(draft.magicInitiate?.cantrips ?? []),
          ...(draft.magicInitiate?.spell ? [draft.magicInitiate.spell] : []),
        ]),
      ],
    }),
    [draft, step, name],
  );
  const latest = useRef(page);
  latest.current = page;
  const publish = useCallback(
    (value: CreationPage | null) => {
      if (mode !== 'whole') return;
      const body: CreationPageRequest = { revision, writer, serial: ++serial.current, page: value };
      void api
        .post('display/creation-page', body, AbortSignal.timeout(6000))
        .catch(() => undefined);
    },
    [api, mode, revision, writer],
  );
  useEffect(() => {
    const timer = window.setTimeout(() => {
      publish(page);
    }, 180);
    return () => {
      clearTimeout(timer);
    };
  }, [page, publish]);
  useEffect(() => {
    if (mode !== 'whole') return;
    const timer = window.setInterval(() => {
      publish(latest.current);
    }, 5500);
    const close = () => {
      publish(null);
    };
    window.addEventListener('pagehide', close);
    return () => {
      clearInterval(timer);
      window.removeEventListener('pagehide', close);
      close();
    };
  }, [mode, publish]);
  if (!mode) return null;
  return (
    <p className="creation-publisher" role="status">
      <Glyph name="live" />
      {t(
        mode === 'whole'
          ? 'Your character creation is on the TV'
          : 'Your next 4d6 throws are on the TV',
      )}
    </p>
  );
}
