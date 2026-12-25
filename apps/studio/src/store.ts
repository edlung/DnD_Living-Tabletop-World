import { mkdir, readdir, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';

import { readText, Turns, writeWhole } from './files.ts';
import { hashOf, HERO_ID, newId, newKey } from './secrets.ts';
import { NO_TRIES, type HeroRecord } from './types.ts';

/**
 * The heroes the studio made: a file each, and their pictures beside them. A hero nobody finished is dropped
 * after a month; a seated one stays, since its pictures are looked up by every device of its table.
 */
const DAY = 86_400_000;
export const UNFINISHED_DAYS = 30;
/** Invitations of one code that nobody has begun yet. */
export const MOST_OPEN = 12;
export const PICTURE = /^(?:p[1-9]|face)(?:\.t)?\.webp$|^mini\.webp$/;

export class HeroStore {
  readonly #dir: string;
  readonly #turns = new Turns();
  constructor(dir: string) {
    this.#dir = dir;
  }
  #file = (id: string): string => join(this.#dir, 'heroes', `${id}.json`);
  #pictures = (id: string): string => join(this.#dir, 'pictures', id);

  async ready(now = Date.now()): Promise<void> {
    await mkdir(join(this.#dir, 'heroes'), { recursive: true });
    await mkdir(join(this.#dir, 'pictures'), { recursive: true });
    await this.sweep(now);
    // Whatever was being made when the studio stopped was lost with it.
    for (const hero of await this.all())
      if (Object.values(hero.jobs).some((job) => job.state === 'busy'))
        await this.change(hero.id, (was) => ({
          ...was,
          jobs: Object.fromEntries(
            Object.entries(was.jobs).map(([kind, job]) => [
              kind,
              job.state === 'busy' ? { state: 'failed' as const, at: now } : job,
            ]),
          ),
        }));
  }

  async all(): Promise<HeroRecord[]> {
    const names = await readdir(join(this.#dir, 'heroes'));
    const found = await Promise.all(
      names
        .filter((name) => name.endsWith('.json'))
        .map((name) => this.get(name.slice(0, -'.json'.length))),
    );
    return found.filter((hero) => hero !== null);
  }

  async sweep(now = Date.now()): Promise<void> {
    for (const hero of await this.all())
      if (hero.stand !== 'seated' && now - hero.changed > UNFINISHED_DAYS * DAY)
        await this.drop(hero.id);
    // A picture that came after its hero was let go.
    for (const id of await readdir(join(this.#dir, 'pictures')))
      if (!(await this.get(id)))
        await rm(join(this.#dir, 'pictures', id), { recursive: true, force: true });
  }

  async get(id: string): Promise<HeroRecord | null> {
    if (!HERO_ID.test(id)) return null;
    const text = await readText(this.#file(id));
    return text ? (JSON.parse(text) as HeroRecord) : null;
  }

  /** A new hero for a table; the pen is said once, to whoever invites. */
  async add(
    code: string,
    book: string,
    table: string,
    now = Date.now(),
  ): Promise<{ hero: HeroRecord; pen: string }> {
    const pen = newKey();
    const hero: HeroRecord = {
      ...{ id: newId(), book, table, code, pen: hashOf(pen), made: now, changed: now },
      ...{ stand: 'making', who: null, portraits: [], chosen: null, story: null },
      ...{ figure: false, woven: null, from: {}, tries: NO_TRIES, jobs: {}, word: '', seat: '' },
    };
    await writeWhole(this.#file(hero.id), JSON.stringify(hero));
    return { hero, pen };
  }

  /** Changes a hero, one change at a time; null when there is none, or the change was refused. */
  change(
    id: string,
    work: (hero: HeroRecord) => HeroRecord | null,
    now = Date.now(),
  ): Promise<HeroRecord | null> {
    return this.#turns.take(id, async () => {
      const was = await this.get(id);
      const next = was && work(was);
      if (!next) return null;
      const kept = { ...next, changed: now };
      await writeWhole(this.#file(id), JSON.stringify(kept));
      return kept;
    });
  }

  drop(id: string): Promise<void> {
    return this.#turns.take(id, async () => {
      if (!HERO_ID.test(id)) return;
      await rm(this.#file(id), { force: true });
      await rm(this.#pictures(id), { recursive: true, force: true });
    });
  }

  async keepPicture(id: string, name: string, bytes: Uint8Array): Promise<void> {
    if (!HERO_ID.test(id) || !PICTURE.test(name)) throw new Error('studio: no such picture');
    await mkdir(this.#pictures(id), { recursive: true });
    await writeWhole(join(this.#pictures(id), name), bytes);
  }

  async picture(id: string, name: string): Promise<Uint8Array | null> {
    if (!HERO_ID.test(id) || !PICTURE.test(name)) return null;
    return readFile(join(this.#pictures(id), name)).catch(() => null);
  }
}
