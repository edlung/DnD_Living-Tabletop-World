import type { RollEntry } from '@ltw/contracts';
import { useContext, useEffect, useState } from 'react';
import { CampaignThemeContext } from '../visual/campaign-themes/index.ts';
import { RollPlayback } from './roll-playback.tsx';
import { useDiceTable } from './table.tsx';

/** The player's or DM's own queue. The landing joins their log and is announced once. */
export function DiceStage({ onAnnounce }: { readonly onAnnounce: (entry: RollEntry) => void }) {
  const table = useDiceTable();
  const lighthouse = useContext(CampaignThemeContext) === 'lighthouse';
  const [queue, setQueue] = useState<readonly RollEntry[]>([]);
  useEffect(() => {
    if (!table || !table.fresh.length || (lighthouse && table.busy)) return;
    const own = (r: RollEntry) =>
      table.localThrows.has(r.rollId) ||
      (r.rollId.startsWith('world:') && r.roller?.entityId === table.characterId);
    if (lighthouse && table.fresh.some(own)) {
      // Make room for the player's throw. Every earlier spectator result still reaches the log.
      const waiting = [...queue, ...table.fresh];
      for (const roll of waiting.filter((r) => !own(r) && table.flying.has(r.rollId))) {
        table.land(roll.rollId);
        onAnnounce(roll);
      }
      setQueue(waiting.filter(own));
    } else setQueue((queued) => [...queued, ...table.fresh]);
    table.takeFresh();
  }, [table?.fresh, table?.busy, lighthouse]);
  const entry = queue[0] ?? null;
  const trigger = entry ? table?.localThrows.get(entry.rollId) : undefined;
  const ownAction =
    entry?.rollId.startsWith('world:') && entry.roller?.entityId === table?.characterId;
  return (
    <RollPlayback
      entry={entry}
      watching={trigger === undefined && !ownAction}
      returnTo={trigger ?? null}
      isDm={table?.isDm ?? false}
      onLanded={(entry) => {
        table?.land(entry.rollId);
        onAnnounce(entry);
      }}
      onDone={(entry) => {
        setQueue((queued) => queued.filter((item) => item.rollId !== entry.rollId));
      }}
    />
  );
}
