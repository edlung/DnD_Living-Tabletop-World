import type { Campaign, Hero } from './data.ts';
import { inGroup } from './groups.ts';
import { giveName, nameFromLink } from './hero-names.ts';
import { buildFromLink, classOnDevice, withClass } from './hero-class.ts';
import { rememberHero } from './my-heroes.ts';
import { readOwnCode, withOwn, type OwnCode } from './own-code.ts';
import { BookAway, bookIds, listBooks, openBook, type ShelfBook } from './packs/library.ts';
import { bareBook, decodeHeroCode, heroFromCode } from './player/hero-code.ts';
import { joinRoom } from './remote/room.ts';
import { store } from './html.ts';
import { grownTo } from './risen.ts';
import { readStoryPart, readStorySeat, storyOnPhone, type StoryWord } from './story/seat.ts';

/**
 * What an address of the table names: a screen of a book — `#dm-<book>`, `#tv-<book>`, `#player-<book>[-<hero>]`,
 * `#print-<book>` — or a hero's code.
 */
export interface Route {
  readonly screen: string;
  readonly campaign: string | null;
  readonly rest: string;
  readonly book?: ShelfBook;
}

export async function route(fragment: string): Promise<Route> {
  const hash = decodeURIComponent(fragment.replace(/^#/, ''));
  // Longest first: one book's id may begin another's.
  const books = (await listBooks()).sort((a, b) => b.id.length - a.id.length);
  for (const screen of ['dm', 'tv', 'player', 'print']) {
    for (const book of books) {
      const id = book.id;
      const prefix = `${screen}-${id}`;
      if (!hash.startsWith(prefix)) continue;
      // `.<n>` after the book: one of its groups of players (offline Stage 1600, ADR 0098).
      const after = /^(?:\.([1-9]\d?))?(?:-(.*))?$/s.exec(hash.slice(prefix.length));
      if (after)
        return { screen, campaign: inGroup(id, Number(after[1] ?? 0)), rest: after[2] ?? '', book };
    }
  }
  // A story of the master's own on another device: the screen is told of it by the book (ADR 0124).
  const told = /^tv-(mine-[a-z0-9]{4,20}(?:\.[1-9]\d?)?)$/.exec(hash)?.[1];
  if (told) return { screen: 'tv', campaign: told, rest: '' };
  return { screen: 'start', campaign: null, rest: '' };
}

export interface CodedHero {
  readonly campaign: Campaign;
  readonly hero: Hero;
  readonly level: number;
  /** The name the table gave, or the book's own. */
  readonly name: string;
}

type Read = ReturnType<typeof heroFromCode>;
/** A written hero by the campaign it is from, in a story the phone has no book of. */
async function heroOfSeat(story: StoryWord, key: string): Promise<Read> {
  const campaign = await storyOnPhone(story, openBook);
  const hero = campaign.heroes.find((x) => x.key === key);
  if (!hero) throw new BookAway(story.from);
  return { campaign: { ...campaign, heroes: [hero] }, hero };
}
async function heroOfSheet(sheet: string, story: StoryWord | null): Promise<Read> {
  const code = await decodeHeroCode(sheet);
  const book = (await bookIds()).includes(code.book.id) ? await openBook(code.book.id) : null;
  const read = heroFromCode(code, book);
  // The sheet is the code's own; only the book round it is the master's story.
  if (!story) return read;
  const { noDeathSaves } = read.campaign;
  return {
    hero: read.hero,
    campaign: {
      ...(await storyOnPhone(story, openBook)),
      ...(noDeathSaves ? { noDeathSaves } : {}),
      heroes: [read.hero],
    },
  };
}

/** The player's hero from a code, in the phone's copy of the book when it has one. */
export async function heroOfCode(text: string, room: string | null): Promise<CodedHero> {
  // `<code>.<level>` when the table has levelled up since the code was printed (offline Stage 1310).
  // After the level, the name the table gave the hero (offline Stage 1490).
  // Last, the book's group of players this code was shown for (offline Stage 1600).
  // Last, the class the table chose (offline Stage 1680).
  const [sheetCode = '', levelText, nameText, groupText, buildText, storyText] = text.split('.');
  // A card of the TV in a story of the master's own (ADR 0124).
  const seat = readStorySeat(sheetCode);
  if (seat && 'own' in seat) {
    const { story, own: hero, world } = seat;
    const { accent, lettering, noDeathSaves } = await storyOnPhone(story, openBook);
    const said = { ...story, accent, lettering, mine: { wears: story.wears, from: story.from } };
    return ownOfCode(
      {
        book: { ...said, ...(noDeathSaves ? { noDeathSaves } : {}) },
        world,
        own: hero,
        start: null,
      },
      ...([room, Number(levelText ?? 0) || 0, nameText, groupText] as const),
    );
  }
  const own = readOwnCode(sheetCode);
  if (own) return ownOfCode(own, room, Number(levelText ?? 0) || 0, nameText, groupText);
  const read = seat
    ? await heroOfSeat(seat.story, seat.hero)
    : await heroOfSheet(sheetCode, readStoryPart(storyText));
  // What the book told this phone (offline Stage 1730) before what the code was shown with.
  const told = classOnDevice(read.campaign.id, read.hero.key);
  const chosen = told ?? buildFromLink(buildText);
  const hero = chosen?.build
    ? withClass(read.campaign, read.hero, chosen.build, chosen.magic ?? true)
    : read.hero;
  const group = /^[1-9]\d?$/.test(groupText ?? '') ? Number(groupText) : 0;
  const campaign = group
    ? { ...read.campaign, id: inGroup(read.campaign.id, group) }
    : read.campaign;
  if (room) joinRoom(campaign.id, room);
  const named = nameFromLink(nameText);
  if (named) giveName(campaign.id, hero.key, named, hero.name);
  const name = named ?? hero.name;
  rememberHero({
    campaign: campaign.id,
    hero: hero.key,
    name,
    book: campaign.title,
    link: location.hash.slice(1),
  });
  return { campaign, hero, level: Number(levelText ?? 0) || 0, name };
}

/** A hero of the table's own (ADR 0122): the sheet is made here, by the book or by what the code says of it. */
async function ownOfCode(
  code: OwnCode,
  room: string | null,
  level: number,
  nameText: string | undefined,
  groupText: string | undefined,
): Promise<CodedHero> {
  const { book: said, world, own, start } = code;
  const known = (await bookIds()).includes(said.id)
    ? await openBook(said.id).catch(() => null)
    : null;
  const group = /^[1-9]\d?$/.test(groupText ?? '') ? Number(groupText) : 0;
  // A card of the TV names the book only: without it there is nothing to make the sheet by.
  if (!known && !world) throw new BookAway(said.id);
  const { id, title = '', accent = '#c9a45c', lettering = '', noDeathSaves, mine } = said;
  const bare = mine
    ? { ...(await storyOnPhone({ id, title, ...mine }, openBook)), heroes: [] }
    : bareBook({ id, title, accent, lettering });
  const table: Campaign = {
    ...(known ?? { ...bare, magic: world?.magic === true }),
    ...(noDeathSaves ? { noDeathSaves } : {}),
    id: inGroup(id, group),
  };
  const campaign = await withOwn(table, own, known ? undefined : (world ?? undefined));
  const hero = campaign.heroes.find((x) => x.key === own.key);
  if (!hero) throw new Error('own hero');
  if (room) joinRoom(campaign.id, room);
  const named = nameFromLink(nameText);
  if (named) giveName(campaign.id, hero.key, named, hero.name);
  const name = named ?? hero.name;
  // What the hero came with is theirs on a phone that has not seen them yet.
  const key = `hero:${campaign.id}:${hero.key}`;
  if (start && !store.get<unknown>(key, null)) {
    const { max } = grownTo(hero, level, start.rises).sheet.hitPoints;
    store.set(key, { ...start, hp: max, max });
  }
  rememberHero({
    ...{ campaign: campaign.id, hero: hero.key, name, book: campaign.title },
    link: location.hash.slice(1),
  });
  return { campaign, hero, level, name };
}

/**
 * Why a book did not open (offline Stage 1440), and what to do about it. Without a network a book
 * the device did not keep cannot open.
 */
export function failure(error: unknown, screen: string): { why: string; how: string } {
  if (!(error instanceof BookAway))
    return {
      why: 'Что-то пошло не так. Обновите страницу; если не помогло — вернитесь на полку.',
      how: '',
    };
  return {
    why: 'Сейчас нет сети, а эта книга не сохранена на этом устройстве.',
    how:
      screen === 'player'
        ? 'Попросите у мастера QR-код героя: лист по коду открывается и без книги.'
        : 'Когда будет интернет, раскройте книгу на полке и нажмите «Сохранить для игры без интернета»: тогда она откроется и без сети.',
  };
}
