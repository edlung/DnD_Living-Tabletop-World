import { describe, expect, it } from 'vitest';
import type { Campaign } from '../../data.ts';
import { goingOn } from './names.ts';

const book = (text: string, more: object = {}): Campaign =>
  ({
    people: [],
    heroes: [],
    places: {},
    clues: [],
    handouts: [],
    chapters: [{ pages: [{ text }] }],
    ...more,
  }) as unknown as Campaign;

describe('a sentence that goes on inside a line', () => {
  it('loses only the capital of its first letter', () => {
    const plain = book('');
    expect(goingOn(plain, 'Вы подозреваете Софью?')).toBe('вы подозреваете Софью?');
    expect(goingOn(plain, 'Вот листы. Мы видели их.')).toBe('вот листы. Мы видели их.');
    expect(goingOn(plain, 'Кто-нибудь из Меловиц уехал?')).toBe('кто-нибудь из Меловиц уехал?');
    expect(goingOn(plain, '«Парус» в списке?')).toBe('«Парус» в списке?');
    expect(goingOn(plain, 'А')).toBe('а');
    expect(goingOn(plain, '')).toBe('');
  });

  it('keeps a name the book writes with a capital, whatever its ending', () => {
    const told = book('Марк шёпотом повторяет имя Ивоны. У ворот ждёт Лея, а с ней Назар Сомов.');
    expect(goingOn(told, 'Ивона там?')).toBe('Ивона там?');
    expect(goingOn(told, 'Лее отказали?')).toBe('Лее отказали?');
    expect(goingOn(told, 'Назару поверили?')).toBe('Назару поверили?');
    // At the head of a sentence a capital says nothing of the word.
    expect(goingOn(told, 'Марк здесь?')).toBe('марк здесь?');
  });

  it('knows people, heroes and places the text never names inside a sentence', () => {
    const cards = book('Двор пуст.', {
      people: [{ name: 'Рада Лис' }],
      heroes: [{ name: 'Тимур' }],
      places: { ford: { name: 'Меловицы' } },
    });
    expect(goingOn(cards, 'Раде верить?')).toBe('Раде верить?');
    expect(goingOn(cards, 'Тимур прав?')).toBe('Тимур прав?');
    expect(goingOn(cards, 'Меловицы далеко?')).toBe('Меловицы далеко?');
  });

  it('takes a word the book writes small more often for a plain one', () => {
    const camp = book('Мы зовём его Капитан. Там капитан, тут капитан.', {
      places: { house: { name: 'Дом у моста' } },
      clues: [{ statement: 'В доме темно.' }],
    });
    expect(goingOn(camp, 'Капитан может записать всех?')).toBe('капитан может записать всех?');
    expect(goingOn(camp, 'Дом заперт?')).toBe('дом заперт?');
    // The word as it stands decides before its stem: «кораллы» beside a man named Коралл.
    const reef = book('Пришёл Люсьен Коралл. Мы ждём, Коралл молчит. А кораллы поют.');
    expect(goingOn(reef, 'Кораллы помнят?')).toBe('кораллы помнят?');
    expect(goingOn(reef, 'Коралла видели?')).toBe('Коралла видели?');
  });

  it('keeps an abbreviation, and does not take «Сл 14» for a name', () => {
    const rolls = book('Проверка на Сл 14, потом Сл 12, а в конце Сл 10.');
    expect(goingOn(rolls, 'ГЭС остановлена?')).toBe('ГЭС остановлена?');
    expect(goingOn(rolls, 'Слов не нашлось?')).toBe('слов не нашлось?');
  });
});
