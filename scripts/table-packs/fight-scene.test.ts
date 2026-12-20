import { describe, expect, it } from 'vitest';

import { sceneOfFight, type ScenePage } from './fight-scene.ts';

const pages: ScenePage[] = [
  { title: 'Ваш стол на празднике', text: 'Руна разливает чай.', place: 'harbor' },
  { title: 'Три одинаковых звона', text: 'Фонарь повторяет свой путь.', place: 'harbor' },
  {
    title: 'Пристань и маленький выбор',
    text: 'Герои могут выбрать короткую схватку — необязательный бой «Смотрители причала».',
    choices: ['Провести необязательный бой «Смотрители причала»'],
    place: 'harbor',
  },
];
const fight = {
  title: 'Смотрители причала',
  trigger: 'Только если игроки выбрали бой.',
  location: 'harbor',
};

describe('the scene a fight belongs to', () => {
  it('is the scene that names the fight, not the first one at its place', () => {
    expect(sceneOfFight(pages, fight, 1)).toEqual({ scene: 2, rule: 'quoted' });
  });

  it('follows the trigger when it names this evening’s scene', () => {
    const told = { ...fight, trigger: 'Вечер 1, сцена 2. Смотрители поднимают руки.' };
    expect(sceneOfFight(pages, told, 1)).toEqual({ scene: 1, rule: 'trigger' });
    // Another evening's scene, or a scene the evening does not have, says nothing.
    expect(sceneOfFight(pages, told, 4).rule).toBe('quoted');
    const far = { ...fight, trigger: 'Вечер 1, сцена 7.' };
    expect(sceneOfFight(pages, far, 1).rule).toBe('quoted');
  });

  it('prefers a scene titled as the fight, then quotes, then the bare name, then another case', () => {
    const titled: ScenePage[] = [
      { title: 'Дорога', text: 'Впереди горелая роща и бой «Горелая роща».' },
      { title: 'Горелая роща', text: 'Наёмники ждут.' },
    ];
    expect(sceneOfFight(titled, { title: 'Горелая роща' }, 1)).toEqual({ scene: 1, rule: 'title' });
    const bare: ScenePage[] = [
      { title: 'Дорога', text: 'По тропе — горелая роща, стволы как флагштоки.' },
      { title: 'Засада', text: 'Это встреча «Горелая роща».' },
    ];
    expect(sceneOfFight(bare, { title: 'Горелая роща' }, 1)).toEqual({ scene: 1, rule: 'quoted' });
    expect(sceneOfFight([bare[0] as ScenePage], { title: 'Горелая роща' }, 1).rule).toBe('named');
    const cased: ScenePage[] = [
      { title: 'Праздник', text: 'Чай и пирог.' },
      { title: 'Ворота', text: 'Можно сразиться со смотрителями причала.' },
    ];
    expect(sceneOfFight(cased, fight, 1)).toEqual({ scene: 1, rule: 'case' });
  });

  it('falls back to the place, a scene that speaks of a fight, the last scene', () => {
    const silent: ScenePage[] = [
      { title: 'Раз', text: 'Тихо.', place: 'market' },
      { title: 'Два', text: 'Тихо.', place: 'harbor' },
      { title: 'Три', text: 'Тихо.', place: 'market' },
    ];
    expect(sceneOfFight(silent, fight, 1)).toEqual({ scene: 1, rule: 'place' });
    const elsewhere = { ...fight, location: 'forge' };
    expect(sceneOfFight(silent, elsewhere, 1)).toEqual({ scene: 2, rule: 'last' });
    const spoken = [
      silent[0],
      { title: 'Два', text: 'Здесь возможен бой.' },
      silent[2],
    ] as ScenePage[];
    expect(sceneOfFight(spoken, elsewhere, 1)).toEqual({ scene: 1, rule: 'word' });
    expect(sceneOfFight([], fight, 1)).toEqual({ scene: 0, rule: 'last' });
  });
});
