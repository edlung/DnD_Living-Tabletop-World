import { expect, test, type Page } from '@playwright/test';

import { importedBook, importedId, putOnShelf } from './imported-book.ts';
import { heroCode, phoneAt, press, still, tab } from './the-book.ts';

/**
 * Heroes who go on (ADR 0122): a story told to its end sends them over the shelf to another book, with
 * their level, purse, finds and what their paths left them; the book rises to them, the table they
 * left stays.
 */
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const CHAPTERS = 12;

/** The lighthouse played to its end: twelve evenings, the fifth level, Finn's purse and path. */
const played = (page: Page): Promise<void> =>
  page.evaluate((chapters) => {
    const DAY = 86_400_000;
    const now = Date.now();
    const set = (key: string, value: unknown) => {
      localStorage.setItem(`ltw-table:${key}`, JSON.stringify(value));
    };
    const lines = Array.from({ length: chapters }, (_, i) => {
      const at = now - (chapters - i) * 7 * DAY;
      return [
        {
          ...{ at, kind: 'scene', text: 'Сцена', leaf: `chapter-${String(i + 1)}`, chapter: i + 1 },
          party: ['finn', 'tess', 'asya', 'mika'],
        },
        { at: at + 3_600_000, kind: 'end', text: 'Вечер закончен', chapter: i + 1 },
      ];
    }).flat();
    set('journal:lighthouse', lines);
    set(
      'played:lighthouse',
      Array.from({ length: chapters }, (_, i) => i + 1),
    );
    set('level:lighthouse', 5);
    set('heroname:lighthouse:tess', 'Тэсса');
    set('herocopy:lighthouse:finn', {
      ...{ level: 5, at: now - DAY },
      state: {
        ...{ hp: 12, max: 49, slots: [], coins: { gp: 40 }, notes: 'Спросить у чайки.' },
        found: [{ id: 'bell', name: 'Медный колокольчик' }],
        lasting: [{ title: 'Держу слово', text: 'Однажды тебе поверят сразу.' }],
        rises: [{ at: 4, of: 'fighter', when: now - DAY, up: { str: 2 } }],
      },
    });
  }, CHAPTERS);

test('a finished story sends its heroes to another book, and it rises to them', async ({
  page,
  browser,
}) => {
  await putOnShelf(page, await importedBook());
  await played(page);
  await page.goto('/#dm-lighthouse');
  await still(page);
  await tab(page, 'contents');
  await press(page, `[data-act="g-evening"][data-n="${String(CHAPTERS)}"]`);
  await page.locator('.tocs li').last().locator('button').click();
  await still(page);
  await expect(page.locator('.closing')).toContainText('История рассказана');
  await press(page, '[data-act="g-go-on"]');
  await expect(page.locator('.case-going')).toContainText('Маяк Между Ветрами');
  await page.locator(`.stand[href="#start-${importedId}"]`).click();
  await press(page, '[data-act="lead"]');

  // One of them stays at home; the others are asked in.
  const coming = page.locator('.past-who li');
  await expect(coming).toHaveCount(4);
  await expect(coming.nth(0)).toContainText('≈ 40 зм');
  await expect(coming.nth(0)).toContainText('«Держу слово»');
  await expect(page.locator('.leaf.r')).toContainText('Придут на 5-м уровне');
  await coming.filter({ hasText: 'Мика' }).locator('button').click();
  await expect(coming.filter({ hasText: 'Мика' })).toContainText('остаётся');
  await press(page, '[data-act="g-past-bring"]');
  await expect(page.locator('.seat-count [aria-pressed="true"]')).toHaveText('3');

  await tab(page, 'heroes');
  const party = page.locator('.leaf.l .facesl li');
  await expect(party).toHaveCount(3);
  await expect(party.nth(0)).toContainText('Финн Меднолист');
  await expect(party.nth(0)).toContainText('5 уровень');
  await expect(party.nth(1)).toContainText('Тэсса');
  await press(page, '.leaf.l [data-act="g-hero"] >> nth=0');
  await expect(page.locator('.hero-page')).toContainText('«Маяк Между Ветрами», 12 вечеров');
  await expect(page.locator('.level-row strong')).toHaveText('5');
  // The book's first rise is two levels higher than it was written.
  await expect(page.locator('.level-row')).toContainText('6-й уровень');
  await tab(page, 'gather');
  await expect(page.locator('.case-going')).toHaveCount(0);

  const phone = await phoneAt(browser, await heroCode(page, 'Финн'), {
    reducedMotion: 'reduce',
  });
  await expect(phone.locator('.p-name')).toContainText('Воин, 5 уровень');
  await expect(phone.locator('.hp-now')).toHaveText('49');
  // What the hero grew by comes along (ADR 0123).
  await expect(phone.locator('.rise-call')).toHaveCount(0);
  await expect(phone.getByRole('button', { name: 'Проверка: Сила' })).toContainText('+4');
  await phone.locator('.p-tabs [data-page="bag"]').click();
  await expect(phone.locator('.coin-gp b')).toHaveText('40');
  await expect(phone.locator('.items-panel')).toContainText('Медный колокольчик');
  await phone.locator('.p-tabs [data-page="diary"]').click();
  // The notes are too long for a code: the book hands them over once the phone is heard.
  await expect(phone.locator('[data-notes]')).toHaveValue('Спросить у чайки.', { timeout: 20_000 });
  const past = phone.locator('.lasting li').first();
  await expect(past).toContainText('Держу слово');
  await past.locator('button').click();
  await expect(past.locator('button')).toHaveAttribute('aria-pressed', 'true');
  await phone.context().close();

  // The table they left is as it was.
  await page.goto('/#dm-lighthouse');
  await still(page);
  await tab(page, 'heroes');
  await expect(page.locator('.leaf.l .facesl li')).toHaveCount(4);
  await expect(page.locator('.leaf.l .facesl li').first()).toContainText('12');
});

test('heroes who set out may stay at home; a book of its own begins with nobody to call', async ({
  page,
}) => {
  await page.goto('/');
  await page.goto('/#dm-lighthouse');
  await still(page);
  await tab(page, 'gather');
  await expect(page.locator('[data-tab="past"]')).toHaveCount(0);
  await played(page);
  await page.evaluate(() => {
    localStorage.setItem('ltw-table:meta:going', JSON.stringify('lighthouse'));
  });
  await page.goto('/#start');
  await press(page, '.case-going [data-act="stay"]');
  await expect(page.locator('.case-going')).toHaveCount(0);
  await expect(page.locator('[data-k="lying"]')).toContainText('На чём остановились');
});
