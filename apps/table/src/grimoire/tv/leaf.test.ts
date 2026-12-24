import { describe, expect, it } from 'vitest';
import type { Campaign } from '../../data.ts';
import { chosen, vignettes } from './leaf-scenes.ts';

const page = (key: string, title: string, place: string) => ({
  key,
  title,
  place,
  readAloud: '',
  text: '',
});
const campaign = {
  chapters: [
    { pages: [page('a', 'Ворота', 'yard'), page('b', 'Тележка', 'yard')] },
    { pages: [page('c', 'Сад', 'garden')] },
  ],
} as unknown as Campaign;
const look = {
  plate: (name?: string) => (name ? `plate-${name}` : null),
  plateOf: () => null,
  place: (key: string) => `place-${key}`,
  placeOfPage: (x: { place: string }) => x.place,
};

describe('the paintings on the leaf of an evening', () => {
  it('are found by the names of scenes in the words, one painting for one place', () => {
    const lines = ['За столом: 2 ч', 'Сцены: Ворота → Тележка → Сад', 'Бои: Щиты'];
    expect(vignettes(campaign, look, lines)).toEqual([
      { src: 'place-yard', names: ['Ворота', 'Тележка'], last: false },
      { src: 'place-garden', names: ['Сад'], last: true },
    ]);
  });
  it('leave out a scene this screen’s book does not know', () => {
    expect(vignettes(campaign, look, ['Сцены: … → Чужая'])).toEqual([]);
  });
  it('keep the first and the last when there are too many', () => {
    expect(chosen([1, 2, 3, 4, 5, 6, 7])).toEqual([1, 3, 5, 7]);
    expect(chosen([1, 2])).toEqual([1, 2]);
  });
});
