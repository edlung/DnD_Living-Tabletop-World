# Offline Stage 1640 — the fights: completion report

Authority: `reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`, work order
`work-orders/OFFLINE_1640.md`, ADR 0104. Branch `claude/offline-1640-fights` on
`claude/offline-1650-levels`, with `claude/offline-1630-seats` (PR 178) merged in.

## What was found

Counted for the heroes as Stage 1631 made them, the editions' fights cost a party 3 % of its hit
points at the median and 19 % at the most, over all 852 fights of all party sizes.

## What changed

- **Every fight of every party size is counted** by the pack's builder
  (`scripts/table-packs/fight-balance.ts`) for the heroes of that party and the level of the
  fight's evening. After the count, over the library: an ordinary fight (591) costs 29–35 % of the
  party's hit points over about 3.5 rounds; a book's last fight (261) 52–60 % over about five.
- **The foes stay who they are** — number, names, pictures, kinds of attack, their shares of the
  fight — and get the count's armour class, attack bonus, hit points and dice. No blow takes more
  than 45 % of the weakest hero: a foe that would hit harder attacks more often.
- **A fight's leader has a move**: «Натиск», «Прикрыть» or «Отвлечь» in an ordinary fight;
  «Тяжёлый удар (перезарядка 5–6)» and «Собраться» in the book's last one. Words for the DM
  beside the attacks, on the fight's page and on the foe's slip; the reload has its d6.
- **The fight's page says what was counted**: the kind of fight, for how many heroes of which
  level, about how many rounds, what it costs — and whether the table's level makes it lighter or
  harder (`dm/fight-gauge.ts`).

## Checks

- `pnpm run validate` on the branch: format, lint, types, context budget (395 files, none over
  target), 483 unit tests, the build, the floor, 191 journeys passed and 9 skipped (Chromium and
  iPad WebKit).
- New unit tests `scripts/table-packs/fight-balance.test.ts` (10): the chance to hit, hit points
  by level, damage rising with level and falling with armour, dice near an average, a foe counted
  by its strongest attack; an edition's fight being no fight; the two targets met for parties of
  three, four and eight at levels three to six; the foes kept, no blow felling the weakest; the
  moves.
- The library's test (all 53 books, every party size): every fight has its count inside its
  band, each party one last fight.
- Journey `tests/table/fight-count.spec.ts` (2 × 2 browsers): the page's words for four heroes
  and for three, the foes' hit points following the party, the last fight's two moves on the page
  and on the slip, the word when the table is below the evening's level.
  `tests/table/area-rest.spec.ts` now reads the foes' hit points from the page.
- Layout: the fight's page and the foe's slip at 766 × 799, 1440, 390 and 320 px, by the audit
  script and by eye.

## Not checked

- **No fight was played with these numbers.** The count is arithmetic about the middle of a
  fight; a table's tactics, luck and forgotten spells are outside it. The first real evening is
  the check, and `TARGET` in `fight-balance.ts` is where to turn it.
- The moves at a real table: whether a DM uses them from the slip's words.

## Limits

- A fight is counted for the heroes the book wrote that number of players with; another pick of
  the same number shifts it a little.
- A fight begun before this pack keeps its old foes until it is ended or begun again.
- The foes' saving throws and initiative are the editions' own.
- Not merged, not deployed.
