# ADR 0124: a story of the master's own

- Status: accepted by the owner's answer «Своя история» of 2026-12-24 (a blank book on the shelf the master writes); the
  details are the session's, his to overrule.
- Date: 2026-12-24

## Context

The client could play the 55 campaigns of the library and packs added from a file. A master with a story of their own could
rename a hero, lay a fight the book does not know (ADR 0121) and write a note in the margin, and nothing more: a pack is made by a
builder in the repository. The library's own riches, 549 painted places, some 530 people with figures, 205 kinds of creatures and 174
battle maps, could only be used inside the campaign they were painted for.

## Decision

1. **A story is a small text, and the client makes of it the same `Campaign` a pack is** (`story/bind.ts`). The master's pages, the TV,
   the phones, the board, the chronicle, the paper, groups, own heroes and the next book read `Campaign` and learn nothing new. The one
   thing they can ask is `campaign.mine`: whose binding it wears and whose heroes go.
2. **It is kept with everything else of the table** (`ownbook:<id>`, `mine-…`), so the state file, the copies and the table under a
   code carry it. It is not a pack in IndexedDB: a pack does not change, a story is written on while it is played.
3. **What is taken from the library is copied when it is taken**: the name, the look, the numbers, and the address of the picture in
   this site's packs. A story opens without any other book's text; its pictures are kept one by one for an evening without a
   network. No picture from a file and no address of another site: the reader (`story/read.ts`) refuses both.
4. **The library is asked through one list** (`packs/pickings.json`, made by the pack builder from the packs it lays out, about 250 KB
   on the way): places, people, creatures, boards. A word finds what is called so, then what is called by another word for the same
   (`story/alike.ts`: «таверна» finds the «трактир» and the «постоялый двор»), then what is only told of so.
5. **It is written on the book's own pages.** The pen is a state of the open book, not another program: the left page is the scene in its
   own letters with places to write in, the right page is what the open line is about. A line is one of six kinds: what happens, who
   speaks, a check, a find, a letter, a fight. What stands in the red frame is said aloud, as in every book. The pen laid down,
   the same page reads as a printed one.
6. **It is saved as it is written, and nothing is lost by one press.** What was taken out lies in the story itself, «Убранное» (the last
   twenty things, `story/gone.ts`), and comes back to its place whenever the master wants it, with whatever was written since left
   as it is. A notice that offers the way back for a few seconds was not enough: the first person who tried lost a scene by it.
   When the browser has no room the master is told: words that were not kept are never shown as kept.
7. **The table's marks follow the text** (`story/follow.ts`). Steps played, notes in the margin and the ribbon are kept by numbers; when a
   scene or a line is written in between, moved or taken out, they are moved with what they belong to. A fight that goes on is not
   changed under the table.
8. **Its fights are always counted at the table**: a field, the creatures, «стычка», «обычный бой» or «тяжёлый бой»; the numbers are
   made by the count of ADR 0104 for whoever sits there, at the level they are now.
9. **It wears a campaign's binding and takes a campaign's heroes**, any two of the library. The heroes are copied without what ties them
   to their story (paths and pacts); whoever else comes, comes as a hero of the table's own (ADR 0122).
10. **Other devices have no such book and are told of it.** A far TV gets with each state a slice (`story/slice.ts`): whose binding,
    whose heroes, and the one thing that lies on the table; so it cannot give away what is to come. A phone gets in the hero's code
    whose story it is and which campaign the hero is from, and opens that one itself; a board tells it its painting and the
    strangers' figures (`remote/field.ts`).
11. **It can be given away** as a file with the story alone, under its own name, and is put on a shelf where stories are begun. On a shelf that has it already it stands beside, never over it: two
    masters' words are never mixed and never lost.

## What it does not do

It has no painted map of the land and no growth paths of its own; pictures of the master's own, a text written by an AI, changing a
library campaign's own words and two devices writing one story at once are not here. A story made on this site is played on a site
with the same library: another shelf shows a picture it does not have as an empty frame.

## Alternatives

- **An editor beside the book** (forms, lists, a preview): more fields on one screen, but a second program to learn, and the owner has
  asked for the book itself since 2026-11-25.
- **A pack file made in the browser**: the pictures would travel inside it, but every change would write tens of megabytes, and the
  story would leave the state file.
- **References instead of copies**: smaller, but a name changed in the library would change a story already told, and an evening
  without a network would need every book it borrowed from.
