import { describe, expect, it } from 'vitest';

import { HeroStore } from './store.ts';
import { SECRET, STORY, studio, WHO } from './testing.ts';
import { TRIES } from './types.ts';

const begun = async (stand: Parameters<typeof studio>[0] = {}) => {
  const s = await studio(stand);
  const { hero } = await s.store.add(s.code, 'little-book', 'little-book');
  await s.store.change(hero.id, (was) => ({ ...was, who: WHO }));
  return { ...s, id: hero.id };
};
const taken = async (stand: Parameters<typeof studio>[0] = {}) => {
  const s = await begun(stand);
  await s.maker.begin(s.id, 'portrait');
  await s.settled(s.id);
  await s.store.keepPicture(
    s.id,
    'face.webp',
    (await s.store.picture(s.id, 'p1.webp')) ?? new Uint8Array(),
  );
  await s.store.change(s.id, (was) => ({ ...was, story: STORY, stand: 'taken' }));
  return s;
};

describe('making a hero', () => {
  it('paints in the hand of the book’s own heroes, and pays what it cost', async () => {
    const s = await begun();
    await s.maker.begin(s.id, 'portrait');
    const hero = await s.settled(s.id);
    expect(hero).toMatchObject({ portraits: [1], chosen: 1, tries: { portrait: 1 } });
    expect(s.seen.images[0]?.references).toHaveLength(1);
    expect(s.seen.images[0]?.prompt).toContain('OTHER heroes of this same book');
    expect(await s.store.picture(s.id, 'p1.t.webp')).not.toBeNull();
    expect(await s.ledger.spent()).toBe(50_000);
  });

  it('tells no secret of the book to anything a player starts', async () => {
    const s = await begun();
    await s.maker.begin(s.id, 'portrait');
    await s.maker.begin(s.id, 'story');
    await s.settled(s.id);
    const asked = JSON.stringify([s.seen.images.map((x) => x.prompt), s.seen.texts]);
    expect(asked).toContain('Варит суп для всех');
    expect(asked).not.toContain(SECRET);
    expect(asked).not.toContain('Эльса');
    expect(asked).not.toContain('люк');
  });

  it('writes the paths from the whole book, for the scenes it has', async () => {
    const s = await taken();
    await s.maker.begin(s.id, 'paths');
    await s.maker.begin(s.id, 'figure');
    const hero = await s.settled(s.id);
    expect(s.seen.texts[0]?.long).toContain(`${SECRET} Рады`);
    expect(hero.figure).toBe(true);
    expect(hero.woven?.paths.map((x) => Object.keys(x.deedAt))).toEqual([
      ['a1', 'b1'],
      ['a2', 'a5'],
    ]);
    expect(new Set(hero.woven?.paths.map((x) => x.key)).size).toBe(2);
    for (const { key } of hero.woven?.paths ?? []) expect(key).toMatch(/^[a-z][a-z0-9-]{1,39}$/);
  });

  it('does not begin a thing twice, before its turn, or more often than it may', async () => {
    const s = await begun();
    const twice = await Promise.all([
      s.maker.begin(s.id, 'portrait'),
      s.maker.begin(s.id, 'portrait'),
    ]);
    expect(twice.filter(Boolean)).toHaveLength(1);
    expect(await s.maker.begin(s.id, 'paths')).toBeNull();
    expect(await s.maker.begin(s.id, 'figure')).toBeNull();
    for (let i = 1; i < TRIES.portrait; i += 1) {
      await s.settled(s.id);
      expect(await s.maker.begin(s.id, 'portrait')).not.toBeNull();
    }
    await s.settled(s.id);
    expect(await s.maker.begin(s.id, 'portrait')).toBeNull();
    expect(s.seen.images).toHaveLength(TRIES.portrait);
  });

  it('gives a try back when nothing was spent on it, and keeps what the hero had', async () => {
    let refuse = false;
    const s = await begun({
      write: () =>
        Promise.resolve(
          refuse
            ? { kind: 'refused', micros: 0 }
            : { kind: 'written', value: STORY, micros: 20_000 },
        ),
    });
    await s.maker.begin(s.id, 'story');
    await s.settled(s.id);
    refuse = true;
    await s.maker.begin(s.id, 'story');
    const hero = await s.settled(s.id);
    expect(hero.jobs.story?.state).toBe('refused');
    expect(hero.tries.story).toBe(1);
    expect(hero.story?.tie).toBe('rada');
  });

  it('counts a call whole when nobody knows what it cost', async () => {
    const s = await begun({ paint: () => Promise.resolve({ kind: 'failed', micros: null }) });
    await s.maker.begin(s.id, 'portrait');
    const hero = await s.settled(s.id);
    expect(hero).toMatchObject({ jobs: { portrait: { state: 'failed' } }, tries: { portrait: 1 } });
    expect(await s.ledger.spent()).toBe(400_000);
  });

  it('asks no provider past the month’s limit or the code’s number', async () => {
    const poor = await begun({ limit: 10 });
    await poor.maker.begin(poor.id, 'portrait');
    expect((await poor.settled(poor.id)).jobs.portrait?.state).toBe('limit');
    expect(poor.seen.images).toHaveLength(0);

    const s = await begun();
    await s.codes.allow(s.code, 1);
    await s.codes.count(s.code, 'somebody-else');
    await s.maker.begin(s.id, 'portrait');
    const hero = await s.settled(s.id);
    expect(hero).toMatchObject({ jobs: { portrait: { state: 'code' } }, tries: { portrait: 0 } });
    expect(s.seen.images).toHaveLength(0);
  });

  it('takes a picture with a background for no figure', async () => {
    const s = await taken();
    const { images } = s.seen;
    expect(images).toHaveLength(1);
    const flat = await taken({
      paint: async () => {
        const bytes = (await s.store.picture(s.id, 'p1.webp')) ?? new Uint8Array();
        return { kind: 'image', bytes, micros: 1 };
      },
    });
    await flat.maker.begin(flat.id, 'figure');
    expect(await flat.settled(flat.id)).toMatchObject({
      figure: false,
      jobs: { figure: { state: 'failed' } },
    });
  });

  it('writes no word of a player or a book into the log', async () => {
    const s = await taken();
    await s.maker.begin(s.id, 'paths');
    await s.settled(s.id);
    expect(JSON.stringify(s.log)).not.toMatch(/[а-яё]/i);
  });

  it('does not leave a hero waiting for a studio that was started anew', async () => {
    const s = await begun({ paint: () => new Promise(() => undefined) });
    await s.maker.begin(s.id, 'portrait');
    const again = new HeroStore(s.dir);
    await again.ready();
    expect((await again.get(s.id))?.jobs.portrait?.state).toBe('failed');
  });

  it('counts a try that was paid for, also when the picture could not be used', async () => {
    const s = await begun({
      paint: () =>
        Promise.resolve({ kind: 'image', bytes: new Uint8Array([1, 2, 3]), micros: 50_000 }),
    });
    for (let i = 0; i < TRIES.portrait; i += 1) {
      expect(await s.maker.begin(s.id, 'portrait')).not.toBeNull();
      await s.settled(s.id);
    }
    expect(await s.maker.begin(s.id, 'portrait')).toBeNull();
    expect(s.seen.images).toHaveLength(TRIES.portrait);
    expect(await s.ledger.spent()).toBe(TRIES.portrait * 50_000);
  });

  it('uses up no hero of a code in a month without money, and says which of the two it was', async () => {
    const poor = await begun({ limit: 10 });
    await poor.maker.begin(poor.id, 'portrait');
    await poor.settled(poor.id);
    expect((await poor.codes.all())[0]?.used).toEqual([]);
    const s = await begun();
    await s.codes.allow(s.code, 1);
    await s.codes.count(s.code, 'somebody-else');
    await s.maker.begin(s.id, 'story');
    expect((await s.settled(s.id)).jobs.story?.state).toBe('code');
    // The money that was held for it is free again.
    expect(await s.ledger.spent()).toBe(0);
  });

  it('never leaves a job busy that nobody works at', async () => {
    const s = await begun();
    await s.store.change(s.id, (was) => ({ ...was, jobs: { portrait: { state: 'busy', at: 1 } } }));
    const hero = await s.store.get(s.id);
    expect(hero && s.maker.seen(hero).jobs.portrait?.state).toBe('failed');
    expect(await s.maker.begin(s.id, 'portrait')).not.toBeNull();
    const working = await s.store.get(s.id);
    expect(working && s.maker.seen(working).jobs.portrait?.state).toBe('busy');
    expect(await s.settled(s.id)).toMatchObject({ portraits: [1] });
  });

  it('lays nothing on a hero that has another face or story by now', async () => {
    const s = await taken();
    await s.maker.begin(s.id, 'paths');
    // The master hands the hero back, and the player mends the story, before the paths are written.
    await s.store.change(s.id, (was) => ({
      ...was,
      story: was.story && { ...was.story, story: `${was.story.story} И ещё одно.` },
    }));
    const hero = await s.settled(s.id);
    expect(hero.woven).toBeNull();
    expect(hero.jobs.paths?.state).toBe('failed');
  });
});
