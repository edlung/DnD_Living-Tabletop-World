import type { Foe } from '../../data.ts';
import { mapLine, takePerson, takePlace, usedIn, write } from '../../story/edit.ts';
import { takeOut } from '../../story/gone.ts';
import type { FieldPick, FoePick, PersonPick, PlacePick } from '../../story/pickings.ts';
import { MOST_FOES, type OwnBook, type War } from '../../story/types.ts';
import type { Lent } from './library.ts';
import type { Pick } from './state.ts';

/** What is taken from the library becomes the story's own: a copy with its picture's address (ADR 0124). */
/** How somebody speaks, without the lines they had in their own campaign: those name its people and places. */
export function manner(voice: string): string {
  // A word in quotes («друзья») is how they call people; a sentence at the end is what they said there.
  const said = /^(.*?)[\s:,—]*«[^«»]{12,}»[.!?…]*$/su;
  let words = voice.trim();
  for (let found = said.exec(words); found; found = said.exec(words)) words = found[1] ?? '';
  return words && !/[.!?…]$/.test(words) ? `${words}.` : words;
}
const lineKey = (into: string): string => into.split(':')[1] ?? '';
const onWar = (book: OwnBook, into: string, change: (war: War) => War): OwnBook =>
  mapLine(book, lineKey(into), (line) => ({
    ...line,
    war: change(line.war ?? { field: null, foes: [], strength: 'ordinary' }),
  }));

export function take(book: OwnBook, pick: Pick, one: Lent): OwnBook {
  switch (pick.what) {
    case 'place': {
      const { name, img } = one as PlacePick;
      // Another picture for the same place: its name and its words are the master's.
      const again = /^place:(.+):img$/.exec(pick.into)?.[1];
      if (again)
        return {
          ...book,
          places: book.places.map((x) => (x.key === again ? { ...x, img } : x)),
        };
      const [key, next] = takePlace(book, { name, description: '', img });
      return pick.into ? settled(book, write(next, pick.into, key)) : next;
    }
    case 'person': {
      const { name, look, voice, img, mini } = one as PersonPick;
      const said = {
        ...(look ? { look } : {}),
        ...(voice && manner(voice).length > 1 ? { voice: manner(voice) } : {}),
      };
      const [key, next] = takePerson(book, { name, ...said, img, mini });
      return pick.into ? write(next, pick.into, key) : next;
    }
    case 'field': {
      const { name, map, battlefield, party, foes } = one as FieldPick;
      return onWar(book, pick.into, (war) => ({
        ...war,
        field: { name, map, battlefield, party, foes },
      }));
    }
    default: {
      const { book: from, key, name, description, statBlock, token } = one as FoePick;
      const foe: Foe = { key: `${from}-${key}`.slice(0, 70), name, description, statBlock, token };
      return onWar(book, pick.into, (war) => {
        const many = war.foes.reduce((sum, x) => sum + x.count, 0);
        if (many >= MOST_FOES) return war;
        const known = war.foes.some((x) => x.key === foe.key);
        return {
          ...war,
          foes: known
            ? war.foes.map((x) => (x.key === foe.key ? { ...x, count: x.count + 1 } : x))
            : [...war.foes, { ...foe, count: 1 }],
        };
      });
    }
  }
}
/** A place nobody is in any more once another was chosen is laid aside: no screen shows it by chance. */
function settled(was: OwnBook, now: OwnBook): OwnBook {
  const left = was.places.filter(
    (place) => inUse(was, place.key) && !inUse(now, place.key) && !place.description,
  );
  return left.reduce((book, place) => takeOut(book, 'place', place.key), now);
}
const inUse = (book: OwnBook, key: string): boolean =>
  usedIn(book, key).length > 0 || book.nights.some((night) => night.place === key);

/** Something the story has already, laid where the pen is. */
export const again = (book: OwnBook, pick: Pick, key: string): OwnBook =>
  pick.into ? settled(book, write(book, pick.into, key)) : book;
