import { beforeEach, describe, expect, it, vi } from 'vitest';

import { itemsOf } from '../grimoire/master/script.ts';
import { readField, fieldBody } from '../remote/field.ts';
import { atTable, chooseLevel, tableSizes } from '../party.ts';
import { asCampaign } from './bind.ts';
import * as edit from './edit.ts';
import { addStory, readStoryFile, storyFile } from './file.ts';
import { follow } from './follow.ts';
import { putBack, takeOut } from './gone.ts';
import { dropOwnBook, keepOwnBook, ownBook, ownBooks } from './keep.ts';
import { readOwnBook } from './read.ts';
import { gull, lighthouse, sample } from './sample.ts';
import { readStoryPart, readStorySeat, storyPart, storySeat } from './seat.ts';
import { readSlice, sliceOf } from './slice.ts';
import { isStoryId } from './types.ts';

const map = new Map<string, string>();
beforeEach(() => {
  map.clear();
  vi.stubGlobal('localStorage', {
    get length() {
      return map.size;
    },
    key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
  });
  vi.stubGlobal('window', new EventTarget());
});

describe('a story of the master’s own as a book', () => {
  it('is laid out as every book is, step by step', () => {
    const campaign = asCampaign(sample().book);
    const items = itemsOf(campaign, { kind: 'scene', chapter: 1, page: 0 });
    expect(items.map((x) => x.kind)).toEqual([
      ...['aloud', 'do', 'enter', 'roll', 'clue', 'clue', 'do', 'end'],
    ]);
    // Whoever speaks for the first time is seen first.
    expect(items[2]).toMatchObject({ label: 'Рада', person: 'f-1' });
    expect(items[2]?.passages.map((x) => x.as)).toEqual(['aloud', 'say']);
    expect(items[3]?.passages[0]?.text).toBe(
      'Разглядеть гостя. Мудрость (Внимательность), Сл 12. Не вышло: Он оборачивается.',
    );
    expect(items[3]?.step?.ways).toEqual([
      { check: { kind: 'skill', skill: 'perception' }, dc: 12 },
    ]);
    expect(items.map((x) => x.label).slice(4, 6)).toEqual(['Шапка', 'Записка']);
    expect(items[6]?.passages[0]?.text).toBe('Бой: Чайка ×2.');
    const [chapter] = campaign.chapters;
    expect(chapter).toMatchObject({ number: 1, title: 'Туман', place: 'p-1', people: ['f-1'] });
    expect(chapter?.clues).toHaveLength(1);
    expect(chapter?.handouts).toHaveLength(1);
    expect(campaign.cover?.src).toBe('packs/lighthouse/img/inn.webp');
  });

  it('says of a page nobody wrote that it is not written', () => {
    const made = edit.addScene(sample().book, 'n-1', 's-2');
    const items = itemsOf(asCampaign(made?.[1] ?? sample().book), {
      ...{ kind: 'scene', chapter: 1, page: 1 },
    });
    expect(items).toHaveLength(1);
    expect(items[0]?.passages[0]?.text).toContain('ещё не написана');
  });

  it('counts its fights for whoever sits there, at their level', () => {
    const { book, at } = sample();
    const campaign = asCampaign(book);
    const fight = () =>
      atTable(campaign, ['finn', 'tess', 'asya', 'mika']).encounters.find(
        (e) => e.key === at['fight'],
      );
    expect(tableSizes(campaign)).toEqual([1, 2, 3, 4, 5]);
    const easy = fight();
    expect(easy?.combatants.filter((c) => c.side === 'party')).toHaveLength(4);
    expect(Object.values(easy?.foes ?? {}).map((foe) => foe.name)).toEqual(['Чайка 1', 'Чайка 2']);
    // «Стычка» is short and costs little; no two stand on one square.
    expect(easy?.gauge?.level).toBe(3);
    expect(easy?.gauge?.rounds).toBeLessThan(3);
    expect(new Set(easy?.combatants.map((c) => JSON.stringify(c.position))).size).toBe(6);
    const hits = Object.values(easy?.foes ?? {})[0]?.statBlock.hitPoints.max ?? 0;
    chooseLevel(campaign, 7);
    const later = fight();
    expect(later?.gauge?.level).toBe(7);
    expect(Object.values(later?.foes ?? {})[0]?.statBlock.hitPoints.max ?? 0).toBeGreaterThan(hits);
  });
});

describe('a story written on', () => {
  it('moves, takes out and never uses a key twice', () => {
    const { book, at } = sample();
    const up = edit.moveLine(book, at['say'] ?? '', -1);
    expect(edit.sceneOf(up, 's-2')?.lines[0]?.kind).toBe('say');
    expect(edit.moveLine(book, at['do'] ?? '', -1)).toEqual(book);
    const [key, more] = edit.addScene(book, 'n-1', 's-2') ?? ['', book];
    expect(edit.sceneOf(more, key)?.place).toBe('p-1');
    const less = edit.dropScene(more, key);
    const [again] = edit.addScene(less, 'n-1', 's-2') ?? [''];
    expect(again).not.toBe(key);
    // The last scene and the last evening stay.
    expect(edit.dropScene(less, 's-2')).toBe(less);
    expect(edit.dropNight(less, 'n-1')).toBe(less);
  });

  it('keeps the words of a face that was taken out, and cuts what is too long', () => {
    const { book } = sample();
    const bare = edit.dropPerson(book, 'f-1');
    expect(bare.people).toHaveLength(0);
    expect(edit.sceneOf(bare, 's-2')?.lines.map((x) => x.kind)).not.toContain('say');
    expect(JSON.stringify(bare)).toContain('Мост открыт до полуночи.');
    expect(
      edit.write(book, 'scene:s-2:title', 'я'.repeat(500)).nights[0]?.scenes[0]?.title,
    ).toHaveLength(80);
    expect(edit.write(book, 'scene:s-2:lines', 'x')).toBe(book);
    expect(edit.write(book, 'hero:finn:name', 'x')).toBe(book);
  });

  it('lays what was taken out aside, and back into its place', () => {
    const { book, at } = sample();
    const say = at['say'] ?? '';
    const bare = (one: typeof book) => ({ ...one, gone: undefined });
    const out = takeOut(book, 'line', say);
    expect(out.gone?.[0]).toMatchObject({ what: 'line', name: 'Мост открыт до полуночи.' });
    // Whatever was written since stays.
    const since = edit.write(out, 'scene:s-2:end', 'Другой конец.');
    expect(bare(putBack(since, say))).toEqual(
      bare(edit.write(book, 'scene:s-2:end', 'Другой конец.')),
    );
    const two = edit.addScene(book, 'n-1', 's-2')?.[1] ?? book;
    expect(bare(putBack(takeOut(two, 'scene', 's-2'), 's-2'))).toEqual(bare(two));
    for (const [what, key] of [
      ['person', 'f-1'],
      ['place', 'p-1'],
    ] as const)
      expect(bare(putBack(takeOut(book, what, key), key))).toEqual(bare(book));
    const more = edit.addNight(book)?.[1] ?? book;
    expect(bare(putBack(takeOut(more, 'night', 'n-1'), 'n-1'))).toEqual(bare(more));
    // The last scene of an evening is not taken out, so there is nothing to lay aside.
    expect(takeOut(book, 'scene', 's-2')).toBe(book);
    // It is kept with the story and does not go to another master.
    expect(readOwnBook(JSON.parse(JSON.stringify(out)))).toEqual(out);
    expect(storyFile(out)).not.toContain('gone');
  });

  it('takes the marks of a table along', () => {
    const { book, at } = sample();
    keepOwnBook(book, 2000);
    // «Гаснет свет» and what Рада says were played; a note lies on the scene, the ribbon too.
    map.set('ltw-table:steps-played:mine-test1', '{"s-2":[1,2]}');
    map.set('ltw-table:notes:mine-test1', '{"scene:1:0":"не забыть"}');
    map.set('ltw-table:ribbonkey:mine-test1', '"scene:1:0"');
    const first = edit.addScene(book, 'n-1', null)?.[1] ?? book;
    const next = edit.dropLine(edit.write(first, 'scene:s-2:aloud', ''), at['do'] ?? '');
    follow(book, next);
    expect(map.get('ltw-table:steps-played:mine-test1')).toBe('{"s-2":[0]}');
    expect(map.get('ltw-table:notes:mine-test1')).toBe('{"scene:1:1":"не забыть"}');
    expect(map.get('ltw-table:ribbonkey:mine-test1')).toBe('"scene:1:1"');
  });
});

describe('a story kept and given away', () => {
  it('lies on the device and goes with everything its table kept', () => {
    const { book } = sample();
    expect(keepOwnBook(book, 2000)).toBe(true);
    expect(ownBooks().map((x) => x.id)).toEqual(['mine-test1']);
    expect(ownBook('mine-test1.2')?.title).toBe('Мост');
    map.set('ltw-table:journal:mine-test1.2', '[]');
    map.set('ltw-table:journal:lighthouse', '[]');
    dropOwnBook('mine-test1');
    expect([...map.keys()].filter((key) => !key.includes('meta:'))).toEqual([
      'ltw-table:journal:lighthouse',
    ]);
  });

  it('says when the browser had no room', () => {
    vi.stubGlobal('localStorage', {
      length: 0,
      key: () => null,
      getItem: () => null,
      setItem: () => {
        throw new Error('full');
      },
    });
    expect(keepOwnBook(sample().book)).toBe(false);
  });

  it('stands beside one that is there already, and never over it', () => {
    const { book } = sample();
    const file = readStoryFile(storyFile(book));
    if (!file) throw new Error('file');
    expect(addStory(file)).toMatchObject({ had: false, book: { id: 'mine-test1' } });
    expect(addStory(file)?.had).toBe(true);
    keepOwnBook(edit.write(book, 'scene:s-2:title', 'Другое'), 3000);
    const beside = addStory(file);
    expect(beside?.had).toBe(false);
    expect(beside?.book.title).toBe('Мост, из файла');
    expect(isStoryId(beside?.book.id ?? '')).toBe(true);
    expect(ownBooks()).toHaveLength(2);
    expect(readStoryFile('{"kind":"ltw-table-state"}')).toBeNull();
    expect(readStoryFile('не история')).toBeNull();
  });

  it('is read field by field', () => {
    const { book } = sample();
    expect(readOwnBook(JSON.parse(JSON.stringify(book)))).toEqual(book);
    const bad = JSON.parse(JSON.stringify(book)) as Record<string, unknown> & {
      places: { img: { src: string } }[];
      people: { mini: { src: string } }[];
      company: { heroes: { sheet: unknown }[] };
    };
    const [place] = bad.places;
    const [person] = bad.people;
    if (place) place.img.src = 'https://elsewhere.example/a.webp';
    if (person) person.mini.src = 'packs/lighthouse/img/../../../secret.webp';
    const read = readOwnBook(bad);
    expect(read?.places[0]?.img).toBeNull();
    expect(read?.people[0]?.mini).toBeNull();
    for (const hero of bad.company.heroes) hero.sheet = { classes: 'many' };
    expect(readOwnBook(bad)).toBeNull();
    expect(readOwnBook({ ...book, id: 'lighthouse' })).toBeNull();
    expect(readOwnBook({ ...book, v: 2 })).toBeNull();
  });
});

describe('a story on another device', () => {
  it('tells a far screen what lies on the table and nothing else', () => {
    const { book, at } = sample();
    const campaign = asCampaign(book);
    const told = [
      sliceOf(campaign, { kind: 'scene', place: 'p-1' }),
      sliceOf(campaign, { kind: 'portrait', person: 'f-1' }),
      sliceOf(campaign, { kind: 'title', chapter: 1 }),
      sliceOf(campaign, { kind: 'handout', handout: at['letter'] ?? '' }),
      sliceOf(campaign, { kind: 'cover' }),
    ];
    const words = JSON.stringify(told);
    for (const secret of ['Чёрный ход', 'Ждёт сына', 'Её носил', 'Сл 12', 'Гаснет', 'Чайка'])
      expect(words).not.toContain(secret);
    expect(JSON.stringify(told[0])).not.toContain('Не пейте');
    expect(told[0]?.places[0]?.name).toBe('Трактир');
    for (const slice of told)
      expect(readSlice(JSON.parse(JSON.stringify(slice)), 'mine-test1')).toEqual(slice);
    expect(readSlice(told[0], 'mine-other')).toBeNull();
    expect(sliceOf(lighthouse, { kind: 'cover' })).toBeNull();
  });

  it('names its board and the strangers on it for a phone', () => {
    const { book, at } = sample();
    const fight = asCampaign(book).encounters.find((e) => e.key === at['fight']);
    const body = fieldBody(
      {
        ...{ encounter: at['fight'] ?? '', round: 1, turn: 0 },
        fighters: [
          {
            ...{ id: 'finn', name: 'finn', side: 'party', img: null, x: 1, y: 2, init: 9 },
            ...{ hp: 9, maxHp: 9, ac: 12, kind: 'hero' },
          },
          {
            ...{ id: `${gull.key}#2`, name: 'Чайка 2', side: 'hostile', x: 8, y: 3, init: 3 },
            ...{ img: gull.token?.src ?? null, hp: 9, maxHp: 9, ac: 12, kind: 'foe' },
          },
        ],
      },
      ...([[10, 8], ['finn'], [], () => null, fight?.map?.src] as const),
    );
    const read = readField(JSON.parse(JSON.stringify(body)) as Record<string, unknown>);
    expect(read?.map).toBe('packs/lighthouse/img/pier.webp');
    expect(read?.faces).toEqual({ [gull.key]: gull.token?.src });
    expect(readField({ ...body, map: 'https://elsewhere.example/a.png' })?.map).toBeUndefined();
  });

  it('gives a phone the hero by the campaign they are from', () => {
    const campaign = asCampaign(sample().book);
    const story = { id: 'mine-test1', title: 'Мост', wears: 'lighthouse', from: 'lighthouse' };
    expect(readStoryPart(storyPart(campaign))).toEqual(story);
    const [finn] = campaign.heroes;
    if (!finn) throw new Error('finn');
    expect(readStorySeat(storySeat(campaign, finn))).toEqual({ story, hero: 'finn' });
    const own = {
      ...{ key: 'own-1', name: 'Рыжая Соня', build: 'bard-minstrel' },
      face: { book: 'lighthouse', hero: 'mika' },
    };
    expect(readStorySeat(storySeat(campaign, { ...finn, own }))).toMatchObject({
      ...{ story, own },
      world: { level: 3, plain: false },
    });
    expect(readStorySeat('bm90LWpzb24')).toBeNull();
    expect(readStoryPart(undefined)).toBeNull();
  });
});
