import { beforeEach, describe, expect, it } from 'vitest';

import {
  activeId,
  addGroup,
  bookOf,
  enterGroup,
  groupName,
  groupOf,
  groupOpen,
  groupsOf,
  inGroup,
  keysOfGroup,
  MAX_GROUPS,
  NAME_MAX,
  removeGroup,
  renameGroup,
} from './groups.ts';
import { played } from './shelf-groups.ts';

/** A storage in memory, standing where the browser's is. */
function memory(): Storage {
  const kept = new Map<string, string>();
  return {
    get length() {
      return kept.size;
    },
    key: (index: number) => [...kept.keys()][index] ?? null,
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
    clear: () => {
      kept.clear();
    },
  };
}

beforeEach(() => {
  (globalThis as { localStorage: Storage }).localStorage = memory();
});

describe('a book’s group as a campaign id', () => {
  it('names the first group by the book and a later one by `<book>.<n>`', () => {
    expect(inGroup('marrow-crown', 0)).toBe('marrow-crown');
    expect(inGroup('marrow-crown', 2)).toBe('marrow-crown.2');
    expect(bookOf('marrow-crown.2')).toBe('marrow-crown');
    expect(groupOf('marrow-crown.2')).toBe(2);
    expect(bookOf('marrow-crown')).toBe('marrow-crown');
    expect(groupOf('marrow-crown')).toBe(0);
  });

  it('takes nothing else for a group', () => {
    for (const id of ['lighthouse.0', 'lighthouse.100', 'lighthouse.x', 'lighthouse.', '.2']) {
      expect(bookOf(id)).toBe(id);
      expect(groupOf(id)).toBe(0);
    }
  });
});

describe('the groups a book is led for on this device', () => {
  it('has one first group until the DM begins another', () => {
    expect(groupsOf('lighthouse')).toEqual([{ n: 0, name: '', made: 0 }]);
    expect(activeId('lighthouse')).toBe('lighthouse');
    expect(groupOpen('lighthouse')).toBeNull();
  });

  it('begins a group from the first page and opens it from the shelf', () => {
    expect(addGroup('lighthouse', '  Четверг   вечером ', 5)).toBe('lighthouse.1');
    expect(groupsOf('lighthouse')).toEqual([
      { n: 0, name: '', made: 0 },
      { n: 1, name: 'Четверг вечером', made: 5 },
    ]);
    expect(activeId('lighthouse')).toBe('lighthouse.1');
    expect(groupOpen('lighthouse.1')?.name).toBe('Четверг вечером');
    expect(groupName(groupsOf('lighthouse')[0] ?? { n: 0, name: '', made: 0 })).toBe(
      'Первая группа',
    );
    // Another book knows nothing of it.
    expect(groupsOf('marrow-crown')).toHaveLength(1);
  });

  it('opens next the group the DM’s book was last opened for', () => {
    addGroup('lighthouse', 'Четверг');
    enterGroup('lighthouse');
    expect(activeId('lighthouse')).toBe('lighthouse');
    // A group opened by its address and not yet listed is listed.
    enterGroup('lighthouse.7', 9);
    expect(activeId('lighthouse')).toBe('lighthouse.7');
    expect(groupsOf('lighthouse').map((g) => g.n)).toEqual([0, 1, 7]);
    expect(groupName({ n: 7, name: '', made: 9 })).toBe('Группа 8');
  });

  it('names a group, cutting a name too long', () => {
    addGroup('lighthouse', '');
    renameGroup('lighthouse.1', 'я'.repeat(NAME_MAX + 9));
    expect(groupsOf('lighthouse')[1]?.name).toHaveLength(NAME_MAX);
    renameGroup('lighthouse', 'Дети');
    expect(groupsOf('lighthouse')[0]?.name).toBe('Дети');
  });

  it('stops at the most groups a book holds', () => {
    for (let i = 1; i < MAX_GROUPS; i += 1) expect(addGroup('lighthouse', '')).not.toBeNull();
    expect(addGroup('lighthouse', '')).toBeNull();
    expect(groupsOf('lighthouse')).toHaveLength(MAX_GROUPS);
  });

  it('reads a damaged list as the book’s one group', () => {
    localStorage.setItem(
      'ltw-table:groups:lighthouse',
      '{"list":[{"n":-1},{"n":"x"},7],"active":4}',
    );
    expect(groupsOf('lighthouse')).toEqual([{ n: 0, name: '', made: 0 }]);
    expect(activeId('lighthouse')).toBe('lighthouse');
  });
});

describe('taking a group off the device', () => {
  const keys = [
    'ltw-table:journal:lighthouse',
    'ltw-table:journal:lighthouse.1',
    'ltw-table:journal:lighthouse.12',
    'ltw-table:hero:lighthouse.1:finn',
    'ltw-table:fight:lighthouse.1:4:dock',
    'ltw-table:pagekey:lighthouse.1',
    'ltw-table:groups:lighthouse',
    'ltw-table:journal:lighthouse-two.1',
    'ltw-table:meta:changed',
    'other:lighthouse.1',
  ];

  it('finds the keys with the group’s id as a whole part', () => {
    expect(keysOfGroup(keys, 'lighthouse.1')).toEqual([
      'ltw-table:journal:lighthouse.1',
      'ltw-table:hero:lighthouse.1:finn',
      'ltw-table:fight:lighthouse.1:4:dock',
      'ltw-table:pagekey:lighthouse.1',
    ]);
    // The first group is the book's own id; the list of groups is nobody's.
    expect(keysOfGroup(keys, 'lighthouse')).toEqual(['ltw-table:journal:lighthouse']);
  });

  it('removes its table and leaves the others', () => {
    addGroup('lighthouse', 'Четверг');
    for (const key of keys) if (!key.includes('groups')) localStorage.setItem(key, '1');
    expect(removeGroup('lighthouse.1')).toBe(4);
    expect(localStorage.getItem('ltw-table:journal:lighthouse.1')).toBeNull();
    expect(localStorage.getItem('ltw-table:journal:lighthouse')).toBe('1');
    expect(localStorage.getItem('ltw-table:journal:lighthouse.12')).toBe('1');
    expect(localStorage.getItem('other:lighthouse.1')).toBe('1');
    expect(groupsOf('lighthouse').map((g) => g.n)).toEqual([0]);
    expect(activeId('lighthouse')).toBe('lighthouse');
  });

  it('keeps the book’s last group, and a first group can go while another stays', () => {
    expect(removeGroup('lighthouse')).toBeNull();
    addGroup('lighthouse', 'Четверг');
    localStorage.setItem('ltw-table:journal:lighthouse', '1');
    expect(removeGroup('lighthouse')).toBe(1);
    expect(groupsOf('lighthouse').map((g) => g.n)).toEqual([1]);
    expect(activeId('lighthouse')).toBe('lighthouse.1');
    expect(removeGroup('lighthouse.1')).toBeNull();
    // The next group does not take a removed one's name.
    expect(addGroup('lighthouse', '')).toBe('lighthouse.2');
  });
});

describe('what a group has played', () => {
  const at = Date.UTC(2026, 11, 1, 18);
  it('says so from its journal', () => {
    expect(played([])).toBe('ещё не играли');
    const one = played([{ at, kind: 'scene', text: 'Вечер первый' }]);
    expect(one).toMatch(/^1 вечер, последний \d+ декабря$/);
    const two = played([
      { at: at - 7 * 86_400_000, kind: 'scene', text: 'Вечер первый' },
      { at, kind: 'fight', text: 'Бой' },
    ]);
    expect(two).toMatch(/^2 вечера, последний/);
  });
});
