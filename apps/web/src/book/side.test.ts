import { LanguageProvider } from '@ltw/ui';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import '../i18n/ru-book.ts';
import { book } from './book.fixture.ts';
import { leavesOf } from './model.ts';
import { Brief } from './side.tsx';

function render(index: number, prompts: string[], language: 'ru' | 'en' = 'ru') {
  const leaf = leavesOf(book)[index];
  if (!leaf) throw new Error('Missing test leaf');
  const chapter = {
    ...leaf.chapter,
    spotlight: prompts,
    guide: [{ title: 'Ключ от каюты', text: 'Только если корабль у причала.' }],
  };
  const children = createElement(Brief, {
    book,
    leaf: { ...leaf, chapter },
    lines: [],
    heroes: [],
    screenAction: null,
    note: '',
    onNote: () => {},
    onOpen: () => {},
  });
  return renderToStaticMarkup(createElement(LanguageProvider, { language, children }));
}

describe('private chapter prompts in the DM brief', () => {
  it.each([0, 1])('keeps roles and options reachable on leaf %i, in author order', (index) => {
    const html = render(index, ['Выберите вахту.', 'Имя <капитана>']);
    expect(html).toContain('<summary>Место для каждого</summary>');
    expect(html).toContain('<li>Выберите вахту.</li><li>Имя &lt;капитана&gt;</li>');
    expect(html.match(/Только если корабль у причала\./gu)).toHaveLength(1);
    expect(html).not.toContain('<details open');
  });

  it('has an English label and skips empty role lists', () => {
    expect(render(0, ['One'], 'en')).toContain('<summary>A turn for everyone</summary>');
    expect(render(1, [])).not.toContain('Место для каждого');
  });
});
