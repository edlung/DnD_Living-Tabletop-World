import type { Campaign } from '../data.ts';
import { fold, hasStems } from '../stem.ts';

type Chapter = Campaign['chapters'][number];
type Page = Chapter['pages'][number];
type Clue = Campaign['clues'][number];

/** Everything a scene's page says, folded for a search. */
function said(page: Page): string {
  return fold(
    [
      page.title,
      page.readAloud,
      page.text,
      page.failForward,
      page.check?.line,
      ...(page.steps ?? []).map((step) => step.text),
    ]
      .filter(Boolean)
      .join(' '),
  );
}

/**
 * «Улики здесь» by the scene, not by the place (playtest 2026-12-09, finding 27): a book played in
 * one room showed every clue of the room on each of its scenes. A clue belongs to the scenes whose
 * text names it; one that no scene of the evening names stays with the scenes of its place, so
 * nothing is lost.
 */
export function sceneClues(campaign: Campaign, chapter: Chapter, page: Page): Clue[] {
  const texts = new Map(chapter.pages.map((p) => [p, said(p)]));
  const names = (p: Page, clue: Clue) => hasStems(texts.get(p) ?? '', clue.name, 4);
  return campaign.clues.filter((clue) => {
    if (!chapter.clues.includes(clue.key)) return false;
    const atStep = (p: Page) => p.steps?.some((s) => s.clue === clue.key);
    if (chapter.pages.some(atStep)) return !!atStep(page);
    if (names(page, clue)) return true;
    return clue.place === page.place && !chapter.pages.some((p) => names(p, clue));
  });
}
