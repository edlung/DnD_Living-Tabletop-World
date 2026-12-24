# ADR 0123: a hero chooses how they grow, and a stranger has a path

- Status: proposed by the session under the owner's «Продолжаем развивать проект» of 2026-12-24; his to overrule.
- Date: 2026-12-24

## Context

The books begin at the third level and end at the fifth (ADR 0103), and since ADR 0122 heroes go on from there. At the fourth level,
and at several later ones, the SRD gives every class a feat: Ability Score Improvement, or another one. The client left it out: a
table had to reckon it on paper, and the sheet on the phone was wrong from then on.

ADR 0122 let a table seat heroes no book knows. Each hero of a book has two personal paths and a word to give every companion
(ADR 0114); a stranger beside them had neither.

## Decision: the choice of a level

1. **A rise is part of the hero's kept state** (`Kept.rises`, beside the coins and the finds): the level it came with, the class it was
   chosen for, when it was written, and either points of abilities or a feat. It travels as the rest does: the phone's copy in the
   master's book, the code, the state file, the next book.
2. **The sheet is worked out, not written.** `rises.ts` lays the rises over the sheet at its level: abilities up to 20, hit points for
   Constitution at every level already gained, the armour class by the build's own armour, skills, initiative. A lower level or
   another class sets them aside, and they are there again on the way back.
3. **What is offered is the SRD's**: two points or one and one, and four feats: Alert, Skilled, Grappler, Savage Attacker. The draft is
   the class's main ability, so a newcomer agrees with one press, and the page says what becomes of the numbers before it is
   pressed: «Сила 18: бонус +3 → +4».
4. **The phone asks its player, the master stands in.** The question stays on the first page until it is answered and never blocks
   the game. The master sees who has not chosen, and chooses for whoever has no phone. One level of one class has one choice; of two
   words about it the newer holds, whoever wrote it, and the rest of the hero's state is not touched by the master's.
5. **Fights are not counted again.** One point of a modifier is less than the count's own error (ADR 0104).

## Decision: a path for whoever the book does not know

1. **Six stories, two paths each, and twelve words for two heroes** are the client's own texts (`growth/tales.ts`, `growth/given-words.ts`),
   written by the library's rules (`docs/CAMPAIGN_TEXT_STANDARD.md` §10) for any age, trade and world. The master chooses what the
   story is about on the hero's page, with the player; a hero from another book gets one nobody at the table has.
2. **They are laid beside the book's** in `Campaign.growth` (`growth/strangers.ts`) wherever a table's own heroes join a campaign, so the
   phone, the pages, the evening's end and the paper need to know nothing of strangers.
3. **No scene is named.** The book cannot know where a stranger's deed belongs; the master reads what kind of scene to look for
   (`GrowthPath.anywhere`), on the hero's spread and at the evening's opening.

## Decision: a word from another device waits

A page drawn anew by another device's word (`redraw.ts`) waits while a slip is open, a die is in the air or somebody is writing. Before
this a level raised by the master closed the slip the player was writing on.

## What it does not do

«Magic Initiate» is not offered: it needs a list to choose spells from and a free cast a day for heroes who have no spells. The epic
boons of the nineteenth level are not offered either; an ordinary rise stands in their place.
