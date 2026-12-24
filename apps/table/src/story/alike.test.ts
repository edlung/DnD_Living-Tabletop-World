import { describe, expect, it } from 'vitest';

import { askedFor, meant, stemsIn } from './alike.ts';
import { pickingsOf } from './pickings.ts';
import { gull, lighthouse, pier } from './sample.ts';
import { manner } from '../grimoire/pen/take.ts';

const finds = (text: string, words: string, alike = true): boolean =>
  meant(stemsIn(text), askedFor(words), alike);

describe('the library looked through by a word', () => {
  it('finds what is called otherwise', () => {
    expect(finds('Постоялый двор «Сухое крыльцо»', 'таверна')).toBe(true);
    expect(finds('Постоялый двор «Сухое крыльцо»', 'таверна', false)).toBe(false);
    expect(finds('Гончая тумана', 'волк')).toBe(true);
    expect(finds('Чайная под навесом', 'трактир')).toBe(true);
  });
  it('does not take a short word for the beginning of another', () => {
    expect(finds('Крытая лестница', 'лес')).toBe(false);
    expect(finds('Лесная просека', 'лес')).toBe(true);
    expect(finds('Город у залива', 'горы')).toBe(false);
  });
  it('asks for every word', () => {
    expect(finds('Старый мост в тумане', 'мост туман')).toBe(true);
    expect(finds('Старый мост', 'мост туман')).toBe(false);
    expect(finds('Старый мост', '')).toBe(false);
  });
});

describe('what a campaign lends', () => {
  it('is each kind once, with the board’s posts', () => {
    const fight = (key: string, foes: string[]) => ({
      ...{ key, title: 'Туман', location: 'pier', trigger: '', map: pier.map },
      battlefield: pier.battlefield,
      combatants: [
        { entity: 'finn', side: 'party' as const, position: { x: 1, y: 2 } },
        { entity: 'a', side: 'hostile' as const, position: { x: 8, y: 3 } },
      ],
      foes: Object.fromEntries(foes.map((name) => [name, { ...gull, key: name, name }])),
    });
    const lent = pickingsOf({
      ...lighthouse,
      places: {
        pier: { key: 'pier', name: 'Причал', description: '', img: { src: 'packs/x/img/a.webp' } },
        land: { key: 'land', name: 'Острова', description: '', img: null },
      },
      encounters: [fight('mist', ['Чайка 1', 'Чайка 2']), fight('mist-2', ['Краб'])],
    });
    expect(lent.places.map((x) => x.name)).toEqual(['Причал']);
    expect(lent.foes.map((x) => x.name)).toEqual(['Чайка', 'Краб']);
    expect(lent.fields).toHaveLength(1);
    expect(lent.fields[0]).toMatchObject({ name: 'Причал', party: [[1, 2]], foes: [[8, 3]] });
  });
});

describe('a face taken into another story', () => {
  it('brings how they speak and not what they said at home', () => {
    expect(
      manner('Короткие фразы, сравнивает всё с чаем. «Заварим не спеша. Решим — вместе».'),
    ).toBe('Короткие фразы, сравнивает всё с чаем.');
    expect(manner('Громко, всё мерит мёртвыми: «Сначала вспомните, кто остался под Клыком».')).toBe(
      'Громко, всё мерит мёртвыми.',
    );
    expect(manner('Тепло, всех зовёт «друзья» и смеётся первым.')).toBe(
      'Тепло, всех зовёт «друзья» и смеётся первым.',
    );
  });
});
