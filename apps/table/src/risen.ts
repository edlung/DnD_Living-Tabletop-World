import type { Hero } from './data.ts';
import { atLevel } from './levels.ts';
import { buildOf } from './own-heroes.ts';
import { readRises, risesNow, withRises, type Rise } from './rises.ts';

/**
 * The hero at a level, grown by what was chosen on the way there (ADR 0123). The sheet underneath
 * stays with the hero as `bare`, so another choice begins from it and not from the last one.
 */
export function grownTo<H extends Hero>(hero: H, at: number, kept: readonly Rise[] = []): H {
  const { bare, ...rest } = hero;
  // They may come from a file somebody opened or a book kept by an older client.
  const rises = kept.length ? readRises(kept) : kept;
  const sheet = atLevel(bare ?? hero.sheet, at);
  if (!risesNow(sheet, rises).length) return { ...rest, sheet } as unknown as H;
  const build = hero.own?.build ?? buildOf(hero);
  return { ...rest, bare: sheet, sheet: withRises(sheet, rises, build) } as unknown as H;
}
