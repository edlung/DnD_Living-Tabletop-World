import type { CampaignBookCheck } from './book.ts';

/** A printed DC can stand on its own. The DM still chooses what a character rolls. */
export function manualCheckDifficulties(check: CampaignBookCheck): number[] {
  if (check.roll !== 'unread' || check.options.length) return [];
  const difficulties = new Set<number>();
  for (const match of check.line.matchAll(/(?:DC|СЛ)\.?\s*(\d{1,2})(?!\d)/giu)) {
    const dc = Number(match[1]);
    if (dc >= 1 && dc <= 40) difficulties.add(dc);
  }
  return [...difficulties];
}
