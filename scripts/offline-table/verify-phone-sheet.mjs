/* global document, innerWidth, innerHeight -- DOM checks in the offline sheet. */
import assert from 'node:assert/strict';
import { expect } from '@playwright/test';

const phones = [
  [320, 480],
  [320, 568],
  [360, 740],
  [375, 667],
  [390, 844],
  [412, 915],
  [430, 932],
  [480, 320],
  [568, 320],
  [640, 360],
  [667, 375],
  [740, 360],
  [844, 390],
  [915, 412],
  [932, 430],
];

async function layouts(page, hero) {
  for (const [width, height] of phones) {
    await page.setViewportSize({ width, height });
    const problems = await page.evaluate(async () => {
      await document.fonts.ready;
      const failures = [];
      const all = (s) => [...document.querySelectorAll(s)];
      const bar = document.querySelector('.sheet-shortcuts').getBoundingClientRect();
      for (const el of all(
        'html,.mast nav,.vitals,.hero-card,.sheet-shortcuts,.abilities,.path-tools',
      )) {
        if (el.scrollWidth > el.clientWidth + 1) failures.push(el.className + ' overflow');
      }
      const controls = all('.sheet-shortcuts button, .mast nav button, .vitals button');
      if (innerWidth <= 430 || innerWidth >= 740) controls.push(...all('[data-ability]'));
      for (const el of controls) {
        const b = el.getBoundingClientRect();
        const bound = el.closest('.sheet-shortcuts') ? innerHeight : bar.top;
        const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        if (
          b.width < 43.9 ||
          b.height < 43.9 ||
          b.top < -1 ||
          b.bottom > bound + 1 ||
          b.left < -1 ||
          b.right > innerWidth + 1 ||
          !el.contains(hit)
        )
          failures.push([el.id || el.innerText || el.title, b.x, b.y, b.width, b.height, bound]);
      }
      return failures;
    });
    assert.deepEqual(
      problems,
      [],
      hero + ' ' + width + '×' + height + ' ' + JSON.stringify(problems),
    );
  }
}

async function panelFits(page, selector) {
  await expect
    .poll(
      () =>
        page.locator(selector).evaluateAll((nodes) => {
          const dialog = document.querySelector('#panel');
          const head = dialog.querySelector('.panel-head').getBoundingClientRect();
          const box = dialog.getBoundingClientRect();
          return (
            nodes.length > 0 &&
            dialog.scrollWidth <= dialog.clientWidth + 1 &&
            nodes.every((node) => {
              const r = node.getBoundingClientRect();
              return (
                r.height > 0 &&
                r.top >= head.bottom - 1 &&
                r.bottom <= box.bottom + 1 &&
                r.left >= box.left - 1 &&
                r.right <= box.right + 1
              );
            })
          );
        }),
      { message: selector },
    )
    .toBe(true);
}

export async function checkPhoneSheet(browser, entry) {
  const context = await browser.newContext({
    offline: true,
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
    viewport: { width: 320, height: 480 },
  });
  const errors = [];
  context.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  context.on('page', (p) => {
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('websocket', (socket) => errors.push(socket.url()));
  });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    const find = (s) => page.locator(s);
    const tap = (s) => find(s).tap();
    const close = () => tap('[data-dismiss]');
    const size = (width, height) => page.setViewportSize({ width, height });
    await page.goto(entry.href);
    await expect(find('.sheet-shortcuts button')).toHaveCount(6);
    for (const [key, name] of [
      ['asya', 'Ася'],
      ['finn', 'Финн'],
      ['tess', 'Тэс'],
    ]) {
      await tap(key === 'asya' ? '[data-first-hero]' : '#choose-hero');
      await panelFits(page, '[data-hero]');
      await tap('[data-hero=' + key + ']');
      await expect(find('h1')).toContainText(name);
      await layouts(page, key);
    }

    await size(390, 844);
    await tap('[data-adjust-hp]');
    await find('.adjust-hp [name=amount]').fill('6');
    await tap('.adjust-hp [type=submit]');
    await expect(find('[data-pocket-hp]')).toHaveText('18/24');
    await tap('[data-phone-skills]');
    await expect(find('[data-skill]')).toHaveCount(18);
    const skills = await find('[data-skill]').evaluateAll((nodes) =>
      nodes.map((el) => {
        const box = el.getBoundingClientRect();
        const bar = document.querySelector('.sheet-shortcuts').getBoundingClientRect();
        return [
          el.querySelector('span').textContent,
          box.top >= 0 && box.bottom <= bar.top && box.height >= 44,
        ];
      }),
    );
    assert.ok(skills.every(([, visible]) => visible));
    const labels = skills.map(([key]) => key);
    assert.deepEqual(
      labels,
      [...labels].sort((a, b) => a.localeCompare(b, 'ru')),
    );
    await tap('[data-skill=investigation]');
    await expect(find('[data-roll-result]')).toHaveAttribute('data-total', /\d+/);
    await expect(find('[data-roll-route]')).toHaveText('Только я');
    await expect(find('.arithmetic')).toContainText('+6');
    await tap('.end-throw');
    await tap('[data-open-weapons]');
    await tap('[data-weapon=rapier]');
    await expect(find('#die-range')).toContainText('d8 +3');
    await close();
    await tap('[data-vitals]');
    await tap('[data-undo-hp]');
    await expect(find('[data-pocket-hp]')).toHaveText('24/24');

    await tap('[data-sheet-dice]');
    for (const [w, h] of [
      [320, 480],
      [480, 320],
      [568, 320],
      [844, 390],
    ]) {
      await size(w, h);
      await panelFits(
        page,
        '#roll-form select[name=skill],.mod-label input,.audience label,.form-note,#roll-form button',
      );
      const input = await find('[name=modifier]').boundingBox();
      const who = await find('.audience').boundingBox();
      assert.ok(
        input.width >= 60 && (input.y + input.height <= who.y || input.x + input.width <= who.x),
      );
    }
    await expect(find('[name=audience]:checked')).toHaveValue('self');
    await close();
    await size(390, 844);
    await tap('[data-phone-kit]');
    for (let i = 1; i <= 6; i++) {
      await tap('[data-section=new]');
      await find('[data-new-item] [name=title]').fill('Парус ' + i);
      await tap('[data-new-item] button');
      await expect(find('[data-stock]')).toHaveCount(i + 1);
    }
    await expect(find('.panel-feedback')).toContainText('Парус 6');
    await expect(find('.pocket-heading .panel-feedback')).toBeInViewport({ ratio: 1 });
    await size(568, 320);
    await tap('[data-section=items]');
    await expect(find('.panel-feedback')).toBeEmpty();
    await panelFits(page, '[data-stock="0"]');
    await tap('[data-section=new]');
    await panelFits(page, '[data-new-item] select,[data-new-item] input,[data-new-item] button');
    await tap('[data-section=trade]');
    await expect(find('[data-exchange]')).toHaveJSProperty('open', true);
    for (const s of ['[name=target]', '[name=stock]', '[name=kind]']) {
      assert.ok((await find(s).boundingBox()).height >= 44);
    }
    await close();
    await tap('[data-phone-notes]');
    const note = find('[data-personal-notes] textarea');
    const line = 'Синий парус · только для Тэс';
    await note.fill(line);
    for (const [w, h] of [
      [390, 844],
      [844, 390],
      [390, 410],
      [320, 480],
      [568, 320],
    ]) {
      await size(w, h);
      await panelFits(page, '[data-personal-notes] textarea,[data-personal-notes] .solid');
      await expect(note).toHaveValue(line);
    }
    await close();
    await expect(find('[data-phone-notes]')).toHaveAttribute('data-draft', '');
    await tap('#choose-hero');
    await panelFits(page, '[data-hero]');
    await tap('[data-hero=finn]');
    await tap('[data-phone-notes]');
    await expect(note).toHaveValue('');
    await close();
    await tap('#choose-hero');
    await tap('[data-hero=tess]');
    await tap('[data-phone-notes]');
    await expect(note).toHaveValue(line);
    await tap('[data-personal-notes] .solid');
    await expect(find('[data-personal-notes] [role=status]')).toHaveText('Сохранено');
    await close();
    await expect(find('[data-phone-notes]')).not.toHaveAttribute('data-draft', '');
    await page.reload();
    await tap('[data-phone-notes]');
    await expect(note).toHaveValue(line);
    await tap('[data-section=items]');
    await expect(find('[data-stock]')).toHaveCount(7);
    assert.equal(context.pages().length, 1);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}
