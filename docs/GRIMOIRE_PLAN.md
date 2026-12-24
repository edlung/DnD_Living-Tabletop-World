# The Master's Book: moving the new design into the game

Owner, 2026-12-22: a completely new web version of the design, old design work struck out, native
apps out of scope, in the manner of D&D. Owner, 2026-12-23, his brief for the eighth variant:
«Книга мастера для мастера, на личных телефонах персонаж игрока, на тв - сцены, бой и так далее,
чтобы максимально походило на реальную настольную игру. Стиль - готик дарк фэнтэзи.» Asked «Берём
„Книгу мастера“ за основу новой веб-версии?», he answered «Да, берём».

The accepted design is the prototype in `docs/design/grimoire/`. This plan moves it into the product
(`apps/table`). Status: **step 1 authorized** 2026-12-23
(`reviews/OWNER_GRIMOIRE_2026-12-23.json`) and built the same day
(`reports/GRIMOIRE_1_2026-12-23.md`). On his word of the same day to go on with the look first, step 2,
the dress of step 7 for all 54 other campaigns, the shelf of step 6 and the player's own figure
followed (`work-orders/GRIMOIRE_2_2026-12-23.md`, `reports/GRIMOIRE_2_2026-12-23.md`); what steps 3 to 6
add to the rules and the state is still to come. His next words asked for ease of use and
understanding: the gathering, one way forward, the notes in the margin and the reminder of step 5
followed (`work-orders/GRIMOIRE_3_2026-12-23.md`, `reports/GRIMOIRE_3_2026-12-23.md`). Then, asked for
beauty and ease together over the whole portal, the rest of step 6 (groups, saving and copies, the check
of a device, play without a network), the dice, the last page of an evening and the hero's name and class
(`work-orders/GRIMOIRE_4_2026-12-23.md`, `reports/GRIMOIRE_4_2026-12-23.md`). Asked then to polish the
whole, the rest of steps 3 to 5: what the books hold and the new page did not show (the land, rumours,
finds, the heroes' paths, the sheets of paper, what will not be in the game), and what two newcomers
tripped over (`work-orders/GRIMOIRE_5_2026-12-23.md`, `reports/GRIMOIRE_5_2026-12-23.md`). On his
«Делаем основной» of the same day step 8 followed: the new page is the only one
(`work-orders/GRIMOIRE_6_2026-12-23.md`, `reports/GRIMOIRE_6_2026-12-23.md`, ADR 0120). Merges and
deployment stay the owner's.

## What the owner will see at the end

1. The shelf holds a grimoire for every campaign.
2. The master opens one and holds a book that fills the screen: the evening step by step on the left,
   the plate and how to play it on the right, seals for the great deeds.
3. The TV is a table: an altarpiece with the scene, painted figures before it, a board for a fight,
   dice on the wood.
4. A player's phone is the hero: portrait, vial of blood, deeds, belongings, diary, dice.
5. Everything the game can do today still works, with the evenings and heroes people already have.

## What was measured (2026-12-23, the packs of main 77f70e899)

| Question                                    | Answer                                                                                                                                                       |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Does every campaign have a script by steps? | Yes: 55 books, 438 evenings, 1,345 scenes, 16,005 steps; no scene without steps                                                                              |
| Do the kinds of step match the prototype's? | Yes: `do`, `enter`, `talk`, `clue`, `roll`, `end`; the prototype was laid out from one of these books                                                        |
| Figures on a clean background               | 1,472 in the packs: 400 heroes, 530 people, 542 foe files. 53 of them in 17 books have a pale halo round the cut-out (more than 16% half-transparent pixels) |
| Boards from above                           | 174 of 180 fights. Six have none: `clockwork-carnival`, `counterfeit-spring`, `ember-crown` (two), `last-orbit`, `three-magicless-days`                      |
| Size of a board                             | 14 × 12 squares in 110 fights; the rest from 10 × 8 to 24 × 6 and 6 × 18. The prototype's boards are all 14 × 8                                              |
| Places without a picture of their own       | 39 of 588, one in each of 39 books                                                                                                                           |
| Figures' resolution                         | 320 px high in the packs: enough before the altarpiece, small for a close view on a TV                                                                       |

A trial put the figures, paintings and boards of `ash-tithe`, `lantern-mere`, `last-orbit`,
`moon-pearl` and `red-dune-post` on the prototype's table with no new picture. Scenes look finished
(`docs/design/grimoire/trial/other-campaigns.jpg`). In fights the figures are small on a 14 × 12 board and the camera has to come closer.

## What stays and what is new

The game's rules and memory stay as they are: packs, fair dice, the fight's rules and state, the
relay to the phones, heroes' states, groups, evenings, the diary, saving and copies. In
`apps/table/src` whole files without markup hold about 15,700 lines and files with markup about
10,300. The new interface replaces the second kind.

- New code lives in `apps/table/src/grimoire/` (`master/`, `tv/`, `player/`, `shelf/`, `world/`),
  in TypeScript, with files under 500 lines, and draws on the existing state modules. It does not
  copy the prototype's own rules (`table.js`, `fight.js`): those were stand-ins.
- The TV listens to the same `TvView` messages (`link.ts`), so the TV on another device and the
  knowledge boundary (invariant 1) stay as they are. The new table sends no new fact about foes.
- Both interfaces read the same state on the device: an evening begun in the old book goes on in the
  new one. Since step 8 the old one is gone.
- The old phones and TVs of ADR 0100 remain: a browser without WebGL 2 gets a flat picture of the
  same table.

## Steps

Each step is one pull request and ends with something to look at. It is compared with the prototype
side by side at 2560, 1440, 1024, 766 and 390 px before it is shown.

1. **One evening, whole.** «Аббатство спящих шипов», evening one, on the three screens with the
   game's own state: the book from the pack, scenes and figures on the TV, a check asked and thrown,
   one fight to its end, the hero's hit points on the phone. Other books open in the same way,
   since the code is common; four were leafed through and stand in the gothic dress for now. (The
   book's first fight is in evening two, so the fight was played there.)
2. **The table for every campaign.** All kinds of view the TV has (title, scene, portrait, item,
   map, handout, words, fight), boards of every size, a camera that follows the turn, 53 cut-outs
   cleaned, six boards and 39 places drawn, larger figures packed for the TV.
3. **The fight, complete.** Conditions, cover, area damage, taking a step back, a hero without a
   phone, death saves, the fight's end: all that ADR 0078 and its followers hold, on the book's pages.
4. **The hero, complete.** Every class and level, spells and slots, both rests, belongings and
   purse, conditions from the master, gifts, the hero's path, the paper sheet.
5. **The rest of the book.** Search, notes in the margin, chronicle and «в прошлый раз», path of
   the evenings, clues and handouts, who plays, levels, sound, night page, help for a first table.
6. **The shelf and the ways in.** The grimoires with search and age, groups of players, codes,
   saving and copies, the check of a device, play without a network.
7. **The dress.** What each campaign's grimoire, table and altarpiece are made of (the owner's
   answer below).
8. **The change.** The new interface becomes the default, the old one leaves, the journeys in
   `tests/table/` follow it. Done on 2026-12-23 on the owner's «Делаем основной»:
   `work-orders/GRIMOIRE_6_2026-12-23.md`, ADR 0120. Not deployed.

After the plan: on 2026-12-24 he asked whether the functions are enough for the product to count as whole. Four
helpers lived four tables' stories by the screen alone; what stopped them is mended or built
(`work-orders/GRIMOIRE_7_2026-12-24.md`, `reports/GRIMOIRE_7_2026-12-24.md`, ADR 0121). The two things
that step left to his word, a hero of the table's own and the same heroes in the next book, he answered with «Да, делай»
the same day (`work-orders/GRIMOIRE_8_2026-12-24.md`, `reports/GRIMOIRE_8_2026-12-24.md`, ADR 0122). On his
«Продолжаем развивать проект» step 9 gave every hero the choice of the fourth level and the heroes no book knows a path
of their own (`work-orders/GRIMOIRE_9_2026-12-24.md`, `reports/GRIMOIRE_9_2026-12-24.md`, ADR 0123). On his «Развиваем проект
дальше» he chose «Своя история» of four: step 10 is a blank book the master writes on its own pages
(`work-orders/GRIMOIRE_10_2026-12-24.md`, `reports/GRIMOIRE_10_2026-12-24.md`, ADR 0124). Asked what next, he
answered in his own words «Поработай над эффектами, тенями, геометрией, мягким светом, атмосферой»: step 11 is the light of the
table, the book and the phone (`work-orders/GRIMOIRE_11_2026-12-24.md`, `reports/GRIMOIRE_11_2026-12-24.md`, ADR 0125).

## The dress: the owner's answer

The brief asks for gothic dark fantasy. His earlier standing rule (2026-11-23) says that every book
has its own style from its campaign's art. The library holds dark fantasy, but also family books and
a space prison. Of the three ways below he chose **A** on 2026-12-23.

- **A. One construction, a dress for each book.** The same grimoire, altarpiece and table, made of
  what its campaign is made of; dark fantasy books are gothic. About eight new pictures a book.
- **B. Gothic for all.** Nothing new to draw; skulls stand round a children's picture.
- **C. Gothic now, dresses later** for the books that need them most.

A trial of the same day drew a frame and a table top for `moon-pearl` and `last-orbit`
from the gothic frame as the pattern (four pictures, about three minutes, no fitting by hand):
`docs/design/grimoire/trial/dress.jpg`. The openings, the hinges and the base stay in place, so one
layout serves every book.

## Risks

- **Volume.** The present interface does far more than the prototype shows. Steps 3 to 5 are the bulk.
- **Two interfaces at once** until step 8: a fault in shared state would show in both. The present
  journeys run on every pull request.
- **Real devices.** The table was measured at 60 frames a second on the owner's Mac only. A TV's own
  browser, an old tablet and a real phone have not been tried; step 1 includes the owner's look at
  them.
- **Native apps** carry the same client. They are out of scope, so the change in step 8 reaches them
  only when they are built again; that is a separate decision.
- **The hosted Lighthouse** (`/lighthouse/`) is another edition with its own release and is not
  touched.
