# ADR 0122: a hero of the table's own, and heroes who go on to the next book

- Status: accepted by the owner's «Да, делай» of 2026-12-24 (both functions); the details are the session's, his to
  overrule.
- Date: 2026-12-24

## Context

A hero has belonged to a book. A table could rename a hero and give another class, but nobody could sit down as somebody
the book does not know, a fifth player had no seat at the three books for eight-year-olds, and a story
told to its end left its heroes behind: the next book began with strangers.

## Decision

1. **An own hero is a build, not a sheet.** What the table keeps (`ownheroes:<table>`) is a name, a few words, a build of the
   client's table (`builds/`), a face, and what came along from another story. The sheet is made by the book it is played in:
   its first level, its armour's names, spells only where the world has magic. Every hero of the library is
   exactly one of the 36 builds, so a hero of any book can be told the same way.
2. **It sits among the book's heroes.** `atTable` puts own heroes behind the book's in the roster; the fight, the phones, the TV,
   the chronicle and the paper read `campaign.heroes` and learn nothing new. The key is `own-<n>`, never used twice.
3. **A face is a hero's of the library.** `{ book, hero }`: painted already, with a figure for the table. No new art and no
   picture from a file.
4. **The table can grow to eight.** Beyond the sizes a book is written for, its largest party's fights are used, the
   newcomers stand by the others, and every fight is counted again (ADR 0104) for whoever sits there.
5. **The code carries the hero.** The master's own screen shows a code with the whole sheet, made on the device, so a phone
   needs neither a network nor the book. The card on the TV is read from a sofa: it carries the build, the name and the
   face, and the phone makes the same sheet from them.
6. **Going on is a copy.** The heroes of a finished table are written into the next book's own list with their level, coins,
   finds, notes and what a path left them (ADR 0114: its technique, or its echo once it was handed on). The table they
   left stays as it was. Their purse and notes come as the book's copy of the hero (ADR 0088), which a phone
   that has nothing takes.
7. **The next book is lifted.** Heroes who come above a book's first level lift it by the difference (`lift:<table>`): its
   fights are counted and its rises said that many levels higher. A master who lowers the table's level lowers the lift.
8. **A fight goes on when somebody sits down in the middle of it.** A fight is kept by the number of heroes; it moves to the
   new number, without whoever got up, and a newcomer joins with «Добавить бойца».
9. **A smaller book is offered to a larger table.** The shelf shows a book for four to five players too, after those
   written for five, and says that whoever is over sits down with a hero of their own.
10. **Letting go is told and can be regretted.** The book tells the phones who its own heroes are, also when none is left; the
    last one let go stays aside and comes back under the same key.

## What it does not do

An own hero has no path and no pact of the book's: those are written about people the book knows. A world without magic gives a wizard no spells, as it gives none to its own. The count of
fights was made for levels three to five: far above them it is coarser, and nobody has played it there.
