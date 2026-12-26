import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import type { Page, Step } from '../../apps/table/src/data.ts';
import { checkWords, sendsToCard } from '../../apps/table/src/dm/check-line.ts';

/**
 * Every book of the library: a «Проверка» step that sends the master to the check's card («Провал —
 * на карточке проверки») finds there what it promised, and a step that says all itself is not said
 * over again (`apps/table/src/dm/check-line.ts`).
 */
const read = (path: string): unknown =>
  JSON.parse(
    readFileSync(new URL(`../../fixtures/campaign-library/${path}`, import.meta.url), 'utf8'),
  );
const { campaigns } = read('index.json') as { campaigns: string[] };
const FAILURE = /(?:^|[.;:!?…]\s+)((?:при )?(?:провал|неудач|неуспе)[^.;:!?…]*)/gi;
const ODDS = /преимуществ|помех/i;

const rollsOf = (page: Page): Step[] => (page.steps ?? []).filter((step) => step.kind === 'roll');
const wordsOf = (page: Page, step: Step): string => {
  const { open, more } = checkWords(page, step);
  return [...open, ...more].map((words) => words.text).join(' ');
};

describe.each(campaigns)('%s', (id) => {
  const book = read(`${id}/book.json`) as { chapters: { number: number; pages: Page[] }[] };
  const scenes = book.chapters.flatMap((chapter) =>
    chapter.pages.map((page, i) => ({ page, at: `${String(chapter.number)}.${String(i + 1)}` })),
  );

  it('sends no step to a card that keeps silent of a failure', () => {
    for (const { page, at } of scenes) {
      const sending = rollsOf(page).filter(sendsToCard);
      for (const step of sending) {
        const { open } = checkWords(page, step);
        const told = open.some((words) => words.tone === 'lost');
        // A line that tells no failure of this roll leaves it to what the scene does next.
        expect(told || Boolean(page.failForward), `${at}: ${step.text ?? ''}`).toBe(true);
      }
      // Every failure the line tells stands on the card of one of the steps, word for word.
      const cards = sending
        .map((step) => wordsOf(page, step))
        .join(' ')
        .toLowerCase();
      if (sending.length)
        for (const [, failure = ''] of (page.check?.line ?? '').matchAll(FAILURE))
          expect(cards, at).toContain(failure.toLowerCase());
    }
  });

  it('hides no advantage and no disadvantage', () => {
    for (const { page, at } of scenes) {
      const rolls = rollsOf(page);
      if (!rolls.length || !ODDS.test(page.check?.line ?? '')) continue;
      const steps = (page.steps ?? []).map((s) => `${s.when ?? ''} ${s.text ?? ''}`).join(' ');
      const cards = rolls.map((step) => wordsOf(page, step)).join(' ');
      expect(ODDS.test(steps) || ODDS.test(cards), at).toBe(true);
    }
  });

  it('repeats nothing under a step that says all itself', () => {
    for (const { page, at } of scenes)
      for (const step of rollsOf(page).filter((x) => !sendsToCard(x))) {
        const { open, more } = checkWords(page, step);
        expect(more, at).toEqual([]);
        for (const words of open) expect(words.text, at).toMatch(ODDS);
      }
  });
});
