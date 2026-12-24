import type { Campaign } from '../../data.ts';
import { drawnFace, meetFaces } from '../../faces.ts';
import { bookOf } from '../../groups.ts';
import type { Company } from '../../link.ts';
import { ownAsHero, ownHeroes } from '../../own-heroes.ts';
import { atTable } from '../../party.ts';

/**
 * The book with whoever sits at the table now. A window of the master's own device reads that from
 * what the table keeps; a screen of another device is told it (`link.ts` `Company`). The face of a
 * hero of the table's own may come from another book of the shelf: `drawn` is called once it is here.
 */
export function seatedAt(book: Campaign, told: Company | null, drawn: () => void): Campaign {
  const own = told?.own ?? ownHeroes(book.id);
  const away = own
    .map((one) => one.face)
    .filter((face) => face.book !== bookOf(book.id) && !drawnFace(face));
  if (away.length)
    void meetFaces(away).then(() => {
      if (away.some((face) => drawnFace(face))) drawn();
    });
  const table = atTable(book);
  if (!told) return table;
  const roster = [
    ...(table.roster ?? table.heroes)
      .filter((hero) => !hero.own)
      .map((hero) => ({ ...hero, name: told.names[hero.key] ?? hero.name })),
    ...own.map((one) => ownAsHero(table, one)),
  ];
  return { ...table, roster, heroes: roster.filter((hero) => told.who.includes(hero.key)) };
}
