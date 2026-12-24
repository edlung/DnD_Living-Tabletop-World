import type { Campaign } from '../../data.ts';

/**
 * A fight is laid in one breath and its figures should stand there at once: on a TV with a slow
 * network a foe was not to be seen while the first turn was already going (2026-12-24). A few
 * seconds after the book has opened, while nothing is asked of the screen, its boards and figures are
 * fetched one by one, so that the browser has them when the fight begins.
 */
export const WARM_MS = 5_000;

export function warmFights(campaign: Campaign): () => void {
  const wanted = new Set<string>();
  for (const fight of campaign.encounters) {
    if (fight.map) wanted.add(fight.map.src);
    for (const foe of Object.values(fight.foes)) if (foe.token) wanted.add(foe.token.src);
  }
  const queue = [...wanted];
  let on = true;
  const next = () => {
    const src = on ? queue.shift() : undefined;
    if (!src) return;
    const image = new Image();
    image.onload = next;
    image.onerror = next;
    image.src = src;
  };
  next();
  return () => {
    on = false;
  };
}
