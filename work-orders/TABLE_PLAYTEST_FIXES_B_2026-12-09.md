# Playtest fixes, findings 12–28

Owner record `reviews/OWNER_TABLE_PLAYTEST_B_2026-12-09.json` («дальше по плану», read by the
session as section B of the report); findings and proposed fixes in
`reports/PLAYTEST_BROKEN_WHEEL_2026-12-09.md` (the numbers are the report's). Scope: the table
client `apps/table`, the texts of the books where a finding names them, and the journeys; the relay
stays as it is. Four pull requests, each stacked on the one before.

## 1. The fight (findings 12, 19, 25)

- The summary counts what came off hit points: for a hero whose phone keeps them, the phone's own
  count, with the DM's number shown as «объявлено» when they differ. A hero who fell and stood up
  is not among the fallen.
- A typed damage can be given to the hero who dealt it («Чей урон»).
- Among the targets the opponents stand first, the attacker's own side under «Свои»; a long name
  keeps to one line; the strip of faces counts those beyond its edges; the acting figure dropped
  past its speed is said on the slip.
- A hero's page shows the hit points of the phone's last copy.

## 2. The evening's end (findings 13, 14, 15, 16, 17, 23)

- «Итог вечера» and «В прошлый раз» tell the whole evening: every scene, the clues found, the
  decision taken, the bright moments.
- The finale has one «Закончить вечер»; the summary for the TV stays after it; the cards hear
  that the evening is over.
- A reward for everyone is given with one press.
- «Объявить отдых» is where the book offers a rest, and in the tray.
- A slip that sent its word says so and clears its fields.
- The journal begins with «Начать вечер»; earlier rolls are a trial.

## 3. The TV and the phone (findings 18, 21, 24, 26)

- The TV reads from the sofa: handouts in upright type, the roller's name, short names in a fight,
  a solid ground under a roll.
- A hero's code opens large at one press; its «Закрыть» is dark.
- The card asks before another hero is chosen, names its icons, and dims attacks at 0 hit points.
- The night page keeps 4.5:1 on its tiles; the roll's «Закрыть» does not stand over the bookmarks.

## 4. The shelf, the texts, names (findings 20, 22, 27, 28)

- The search finds a word by its stem; an empty result offers to clear; the roles are explained
  above the books; one way to write an adventure's length.
- The title spread shows «Открыть вечер первый» at once and says there is more below.
- The texts are read against the table's dictionary; the contents show page numbers; «Улики здесь»
  go by the scene.
- Icon buttons have names; a note is typed in an ordinary face.

## Checks

Unit tests beside the modules, journeys in `tests/table/` on Chromium and iPad WebKit,
`pnpm validate`, the layout audit and a replay in a browser. No merge, no deploy.
