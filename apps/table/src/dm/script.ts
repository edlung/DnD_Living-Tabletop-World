import type { Campaign, Step } from '../data.ts';
import { playedOf } from './played.ts';

/**
 * Whether a scene was played through (playtest finding 6, the evening's scene list): its last
 * step is ticked, or every step but the «по ситуации» ones.
 */
export function scenePlayed(
  campaign: Campaign,
  page: string,
  steps: readonly Step[],
  opening: string | undefined,
): boolean {
  if (!steps.length) return false;
  const done = playedOf(campaign, page);
  const first = opening ? 1 : 0;
  const end = steps.findIndex((step) => step.kind === 'end');
  if (end >= 0 && done.includes(end + first)) return true;
  return (
    (!opening || done.includes(0)) &&
    steps.every((step, i) => step.optional === true || done.includes(i + first))
  );
}
