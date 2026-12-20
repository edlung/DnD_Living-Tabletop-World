# Work Order — Offline Stage 1350: the hero's card at the table

Authority: the owner's «Делать сейчас» of 2026-12-01 to the session's first group of comfort gaps
(`reviews/OWNER_TABLE_COMFORT_2026-12-01.json`), ADR 0079. Branch
`claude/offline-1350-player-comfort` from `main` 77c8f1b3.

## Deliver

1. Hit points by a number on the card: the number opens a paper sheet with a keypad and «Урон»,
   «Лечение», «Временные»; temporary hit points under the number, taken first by damage, not
   added up; damage at 0 a failed death save; instant death when the rest reaches the maximum.
   The «−» and «+» stay and spend temporary hit points first.
2. Both rests for every hero (not only spellcasters): a Short Rest sheet with the Hit Point Dice
   (the roll plus Constitution, at least 1) and what comes back at its end; a Long Rest sheet that
   says what returns and asks before it resets.
3. The class features of the library's classes (Fighter, Rogue, Cleric, Wizard; SRD 5.2.1) at the
   hero's level: the Russian name, a line with the hero's own numbers, the uses as marks with the
   rest that gives them back, a roll where there is one (Second Wind heals and spends a use, Divine
   Spark spends Channel Divinity, Sneak Attack rolls its dice). The level control changes them.
4. Heroic Inspiration as a switch beside the level, kept through a Long Rest.
5. The link: every answer of the relay sets the card's state; the line under the header keeps
   saying «Нет связи со столом» or «Книга мастера сейчас закрыта» while it lasts, a dot on «На ТВ»
   shows it; the card checks again after 10 s. The DM's book shows a badge on the TV's miniature:
   how many heroes' cards were heard in the last 75 s, red without a link, the words in the
   miniature's menu, a toast when a link is lost and found again.
6. Unit tests for the rules; journeys for the card, the keyboard on the sheet and the link; the
   interface checked at 1440, 766, 390 and 320 px.

## Boundaries

No deployment, no merge. No change to the relay or to the status message: temporary hit points,
features and inspiration stay on the phone. No money, items, conditions on the card, subclass
features or other classes in this stage. Books are not changed.
