import { describe, expect, it } from 'vitest';

import { STATE_PREFIX } from '../html.ts';
import { saveGroupState, loadState, peekState, saveState, StateFileError } from './state-file.ts';

/** A `localStorage` stand-in. */
function memory(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    get length() {
      return map.size;
    },
    key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

describe('the table state file', () => {
  it('carries the table keys only, and puts them back', () => {
    const from = memory({
      [`${STATE_PREFIX}page:lighthouse`]: '12',
      [`${STATE_PREFIX}hero:lighthouse:asya`]: '{"hp":20,"slots":[1]}',
      'another-site-key': 'x',
    });
    const file = saveState(from, new Date('2026-11-29T20:00:00Z'));
    expect(Object.keys(file.entries).sort()).toEqual([
      `${STATE_PREFIX}hero:lighthouse:asya`,
      `${STATE_PREFIX}page:lighthouse`,
    ]);
    const to = memory();
    // Looked at first, with nothing written: the DM is asked before the table's state is replaced.
    expect(peekState(JSON.stringify(file))).toEqual({
      count: 2,
      saved: '2026-11-29T20:00:00.000Z',
    });
    expect(to.map.size).toBe(0);
    expect(() => peekState('not json')).toThrow(StateFileError);
    expect(loadState(to, JSON.stringify(file))).toBe(2);
    expect(to.getItem(`${STATE_PREFIX}page:lighthouse`)).toBe('12');
  });

  it('refuses other files and skips foreign or broken entries', () => {
    const to = memory();
    expect(() => loadState(to, 'not json')).toThrow(StateFileError);
    expect(() => loadState(to, '{"kind":"something-else","version":1,"entries":{}}')).toThrow(
      StateFileError,
    );
    const written = loadState(
      to,
      JSON.stringify({
        kind: 'ltw-table-state',
        version: 1,
        saved: '',
        entries: {
          'session-token': '"steal"',
          [`${STATE_PREFIX}page:x`]: 'not json',
          [`${STATE_PREFIX}ribbon:x`]: '3',
        },
      }),
    );
    expect(written).toBe(1);
    expect([...to.map.keys()]).toEqual([`${STATE_PREFIX}ribbon:x`]);
  });
});

it('keeps one group and no device, QR or other group data, merging the destination shelf', () => {
  const key = (s: string) => STATE_PREFIX + s;
  const other = { n: 10, name: 'Чужая', made: 12 };
  const own = { n: 1, name: 'Тест', made: 10 };
  const a = memory({
    [key('journal:demo.1')]: '[]',
    [key('growth:demo.1')]: '{"heroes":{}}',
    [key('given:demo.1')]: '["1:0"]',
    [key('journal:demo.10')]: '["secret"]',
    [key('room:demo.1')]: '"private"',
    [key('joined:demo.1')]: '"secret"',
    [key('groups:demo')]: JSON.stringify({ active: 10, list: [own, other] }),
    [key('myheroes')]: '["private"]',
    [key('notes:demo.1')]: '{}',
    [key('hero:demo.1:finn')]: '{"hp":7}',
    [key('fromdm:demo.1:finn')]: '["письмо"]',
    [key('herocopy:demo.1:finn')]: '{"hp":7}',
    [key('secret:demo.1')]: '"private"',
  });
  const file = saveGroupState(a, 'demo.1');
  const text = JSON.stringify(file);
  expect(text).not.toMatch(/Чужая|private|secret|room:|joined:/);
  expect(text).toContain('письмо');
  const b = memory({ [key('groups:demo')]: JSON.stringify({ active: 10, list: [other] }) });
  loadState(b, text);
  expect(JSON.parse(b.map.get(key('groups:demo')) ?? '{}')).toMatchObject({
    active: 1,
    list: [other, own],
  });
  expect(b.map.get(key('hero:demo.1:finn'))).toBe('{"hp":7}');
  expect(b.map.get(key('journal:demo.1'))).toBe('[]');
  // The heroes' paths and what the table was given belong to the group as well.
  expect(b.map.get(key('growth:demo.1'))).toBe('{"heroes":{}}');
  expect(b.map.get(key('given:demo.1'))).toBe('["1:0"]');
});

it('previews and reports only entries that will actually be restored for this group', () => {
  const text = JSON.stringify({
    kind: 'ltw-table-state',
    version: 1,
    group: 'demo.1',
    entries: {
      [STATE_PREFIX + 'journal:demo.1']: '[]',
      [STATE_PREFIX + 'page:demo.10']: '1',
      [STATE_PREFIX + 'room:demo.1']: '"test"',
      [STATE_PREFIX + 'groups:demo']: '{"list":[{"n":2,"name":"Другая группа"}]}',
    },
  });
  const b = memory();
  const preview = peekState(text);
  const count = loadState(b, text);
  expect([...b.map.keys()]).toEqual([STATE_PREFIX + 'journal:demo.1']);
  expect([preview.count, count]).toEqual([1, 1]);
});
it('rejects invalid groups and unreadable roots before asking for confirmation', () => {
  const file = { kind: 'ltw-table-state', version: 1, entries: {} };
  for (const broken of [
    null,
    { ...file, group: 'demo.100' },
    { ...file, entries: null },
    { ...file, entries: [] },
  ]) {
    expect(() => peekState(JSON.stringify(broken))).toThrow(StateFileError);
  }
});
