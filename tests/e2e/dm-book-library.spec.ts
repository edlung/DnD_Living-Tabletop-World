import { expect, test, type Page } from '@playwright/test';

import { expectAccessible } from './support/axe.ts';
import { chooseBookPage, expectFullBook } from './support/lighthouse-reading.ts';
import { closePages, freshPage } from './support/pages.ts';
import {
  SIGN_IN_CAMPAIGNS,
  SIGN_IN_ORIGIN,
  WORDS,
  accessState,
  dmToken,
  joinPath,
} from './support/sign-in.ts';

// Every page of the journey closes with it (`support/pages.ts` says why).
test.afterEach(closePages);

/**
 * The DM's book of a library campaign (docs/adr/0074-dm-book.md §3): a login starts a family
 * campaign and a collection campaign from the hub, and each opens as a book — its chapters on the
 * path, a scene as a page with the people it names and its check, the campaign's own look. No
 * trace or screenshot is kept: the pages show links.
 */
test.use({ baseURL: SIGN_IN_ORIGIN, trace: 'off', screenshot: 'off' });

const LIVE = { timeout: 90_000 };

async function startFromLibrary(dm: Page, title: string) {
  const campaigns = dm.getByRole('button', { name: /^(My campaigns|Мои кампании)$/ });
  if (await dm.locator('.reading-bar').isVisible())
    await dm.locator('.reading-settings summary').click();
  await campaigns.click();
  const library = dm.getByRole('region', { name: 'Campaigns from the library', exact: true });
  const start = library.getByRole('button', { name: `Start «${title}»`, exact: true });
  await expect(start).toBeVisible(LIVE);
  await start.click();
  await expect(dm.locator('.session-shell h1')).toHaveText(title, LIVE);
  await expect(dm.locator('nav.dock')).toBeVisible(LIVE);
}

/** Turns on from a chapter's opening to its first page: long words take several screens. */
async function toFirstPage(dm: Page) {
  const story = dm.getByRole('article', { name: 'Текст', exact: true });
  const controls = story.locator('.dmb-turn');
  const folio = controls.locator('.dmb-turn-count');
  const opening = controls.filter({ hasText: 'Начало главы' });
  await expect(opening).toBeVisible();
  const more = opening.getByRole('button', { name: 'Дальше', exact: true });
  while (await more.isVisible()) {
    const before = await folio.innerText();
    await more.click();
    await expect(folio).not.toHaveText(before);
  }
  await opening.getByRole('button', { name: 'Следующая страница', exact: true }).click();
  await expect(folio).toContainText(/^Страница 1 из \d+/);
}

async function openBook(dm: Page, title: string) {
  const dock = dm.locator('nav.dock');
  const button = dock.getByRole('button', { name: 'Книга', exact: true });
  await expect(button).toBeVisible(LIVE);
  const book = dm.getByRole('region', { name: title, exact: true });
  // The tab remembers an open section: the book may be open already.
  if (!(await book.isVisible())) await button.click();
  await expect(book).toBeVisible();
  return book;
}

test('a family campaign and a collection campaign of the library open as books', async ({
  browser,
}) => {
  test.setTimeout(420_000);
  const words = WORDS.en;
  const dm = await freshPage(browser);
  await dm.goto(joinPath(dmToken(SIGN_IN_CAMPAIGNS.bookLibrary)));
  const invited = accessState(dm, words.invited);
  await invited.getByLabel('Your name at the table', { exact: true }).fill('Mira');
  await invited.getByLabel('Login', { exact: true }).fill('mira-book');
  await invited.getByLabel('Password', { exact: true }).fill('a ribbon between pages');
  await invited.getByRole('button', { name: words.takeSeat, exact: true }).click();
  await expect(dm.locator('nav.dock')).toBeVisible(LIVE);
  // The campaign the invitation leads to is the English Ravenford: it has no book.
  await expect(
    dm.locator('nav.dock').getByRole('button', { name: 'Book', exact: true }),
  ).toHaveCount(0);

  // A family campaign: twelve chapters, a free order the campaign states in its own words.
  await startFromLibrary(dm, 'Маяк Между Ветрами');
  const lighthouse = dm.getByRole('region', { name: 'Книга мастера', exact: true });
  await expect(lighthouse).toBeVisible(LIVE);
  await expectFullBook(lighthouse);
  await expect(lighthouse.locator('[data-master-dock] > .dock-items button')).toHaveCount(4);
  const original = dm.viewportSize();
  await dm.setViewportSize({ width: 320, height: 568 });
  await expectFullBook(lighthouse);
  if (original) await dm.setViewportSize(original);
  const story = dm.getByRole('article', { name: 'Текст', exact: true });
  const side = dm.getByRole('complementary', { name: 'Правая страница' });
  await expect(story).toContainText('Глава 1');
  await expect(story).toContainText('Прочитайте вслух');
  await expect(side).toContainText('Зачем эта глава');
  await expectAccessible(dm, 'a library campaign’s book at its first chapter');
  // A campaign's handout is given from its card as any handout is: the players can read it.
  await side
    .getByRole('button', { name: /Материал$/ })
    .first()
    .click();
  await side.getByRole('button', { name: 'Выдать отряду' }).click();
  await expect(side).toContainText('Выдано: каждый игрок может прочитать.');
  await side.getByRole('button', { name: 'Закрыть карточку' }).click();
  // The Lighthouse keeps its guidance in view. Its private picture opens
  // separately from the existing command to cast the shared location.
  await expect(side.locator('.dmb-plate')).toHaveCount(0);
  await side.getByRole('button', { name: 'Иллюстрация книги', exact: true }).click();
  const zoom = side.locator('dialog[data-private-plate]');
  await expect(zoom.locator('img')).toBeVisible();
  await expect(zoom.getByRole('button', { name: 'Показать на экране стола' })).toHaveCount(0);
  await zoom.getByRole('button', { name: 'Закрыть', exact: true }).click();
  await side.getByRole('button', { name: 'Показать на экране стола' }).click();
  await expect(side).toContainText('Экран стола показывает это.');
  await chooseBookPage(lighthouse, 'Оглавление');
  const path = dm.getByRole('region', { name: 'Оглавление', exact: true });
  await expect(path.getByRole('listitem')).toHaveCount(12);
  await expect(path).toContainText('Острова 3–8 можно посещать в другом порядке');
  await expect(path.getByRole('listitem').nth(0)).toContainText('Отряд здесь');
  await expect(path.getByRole('listitem').nth(1)).toContainText('Следующая по книге');
  // Any chapter opens, and reading it leaves the ribbon where the party is.
  await path.getByRole('button', { name: /^Читать главу 5:/ }).click();
  await expect(story).toContainText('Глава 5');
  await expect(story).toContainText('Закладка: глава 1');
  // A scene is a page: its check, what the players may choose, the people its text names.
  await toFirstPage(dm);
  await expect(side).toContainText('Бросок');
  await expect(side).toContainText('Что могут выбрать игроки');
  await expectAccessible(dm, 'a scene of a library campaign as a page');

  await chooseBookPage(lighthouse, 'Оглавление');
  await path.getByRole('button', { name: /^Читать главу 11:/ }).click();
  await toFirstPage(dm);
  await expect(side).toContainText('с помощью Сл 10');
  const manual = side
    .locator('details')
    .filter({ has: dm.getByText('Попросить бросок', { exact: true }) });
  await manual.locator('summary').click();
  await manual.getByRole('combobox').first().selectOption('ability:str');
  await manual.getByRole('combobox', { name: 'Сл', exact: true }).selectOption('10');
  await manual
    .getByRole('combobox', { name: /^Кого спросить/ })
    .selectOption({ label: 'Тэс Быстрый Стежок' });
  const response = dm.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().includes('/check-requests'),
  );
  await manual.getByRole('button', { name: 'Попросить бросок' }).click();
  const answer = await response;
  expect(answer.status()).toBe(201);
  expect(answer.request().postDataJSON()).toMatchObject({
    check: { kind: 'ability', ability: 'str' },
    dc: 10,
  });

  // A collection campaign: its own book, its own look.
  await startFromLibrary(dm, 'Завещание Пепла');
  await expect(dm.locator('.session-shell')).toHaveAttribute(
    'data-campaign-theme',
    'ash-testament',
  );
  await openBook(dm, 'Завещание Пепла');
  await expect(story).toContainText('Глава 1');
  await expect(side).toContainText('Зачем эта глава');
  await expect(side.locator('figure[data-private-plate] .dmb-plate-frame img')).toBeVisible();
  await expect(side.getByRole('button', { name: 'Показать на экране стола' })).toHaveCount(0);
  await side.getByRole('button', { name: 'Это место', exact: true }).click();
  await expect(side.locator('figure[data-exactness="place"]')).toBeVisible();
  await side.getByRole('button', { name: 'Иллюстрация книги', exact: true }).click();
  await toFirstPage(dm);
  await expect(story).toContainText('Для мастера: расскажите своими словами');
  await expect(side).toContainText('Люди и события');
});
