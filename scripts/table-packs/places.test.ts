import { describe, expect, it } from 'vitest';

import { scenePlace } from './places.ts';

const places = {
  square: { name: 'Рыночная площадь', img: {} },
  kiln: { name: 'Старая печь', img: {} },
};
const page = { title: 'Берег', readAloud: 'Вдали шумит Рыночная площадь.', text: '' };

describe('the place of a scene', () => {
  it('is the one the book names, whatever the words mention', () => {
    expect(scenePlace({ ...page, place: 'kiln' }, places, 'square')).toBe('kiln');
  });
  it('is guessed from the words when the book names none, else the evening’s', () => {
    expect(scenePlace(page, places, 'kiln')).toBe('square');
    expect(scenePlace({ ...page, readAloud: 'Тихо.' }, places, 'kiln')).toBe('kiln');
  });
  it('refuses a place the book does not have', () => {
    expect(() => scenePlace({ ...page, place: 'moon' }, places, 'kiln')).toThrow('moon');
  });
});
