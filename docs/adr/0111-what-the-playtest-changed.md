# 0111. What the playtest changed between the book and the cards

- Status: **Accepted** 2026-12-09 by the owner's «Чини 1–11»
  (`reviews/OWNER_TABLE_PLAYTEST_2026-12-09.json`). The words on the screens, the per-book setting
  for death saves and which ways a «Бросок» step shows are the session's and stay the owner's to
  overrule.
- Amends: ADR 0095 (two new kinds of the book's word), ADR 0088 (how the book's damage reaches a
  phone that keeps its hero), ADR 0080 (when a call for a pause is called seen), ADR 0110 (what a
  «Бросок» step carries).
- Context: one evening of «Сломанное колесо» played as a person would
  (`reports/PLAYTEST_BROKEN_WHEEL_2026-12-09.md`) showed eleven places where the table stalls.
  Most are fixes inside one screen; four change what the book and the cards say to each other or
  what a pack may declare, and are written down here.

## Decision

1. **The book's damage to a phone's hero is a word, not a number written for the player**
   (`kind: 'hurt'`, ADR 0095's route). When the DM's fight deals damage to a hero whose hit points
   a phone keeps, the book sends that hero's card the amount and a short reason («попадание:
   Разбойник 2», «урон от мастера»). The card asks «Принять −N» or «Другое число» and changes its
   own hit points: the phone stays the hero's authority (ADR 0088). The body carries no hit points
   of anyone, no armour class and none of the DM's notes. With no internet the word does not
   arrive and the table says the damage aloud, as before.
2. **A call for a pause is called seen only when the DM pressed «Понятно»** (`kind: 'paused'`, to
   every card, with no name — ADR 0080 keeps the pause nameless). Until then the asking card says
   only that the call went. Only the card that asked speaks when the word arrives. The book's
   notice stands above every slip and rings the TV's miniature, so it cannot sit under an open
   slip.
3. **A book may say that death saving throws are not rolled**: `rules.deathSaves: false` in its
   `book.json`. The pack builder carries it as `noDeathSaves: true` in the pack's book and in every
   hero's code; the client reads it as `Campaign.noDeathSaves`. In such a book a hero at 0 hit
   points is unconscious and rises with 1 after the fight: the card shows no saves and offers
   «Бой кончился: встать с 1 хитом», the DM's fight raises the heroes it keeps itself when the
   fight ends and names the phones' heroes who must press, the rules page, «Как играть» and the
   printed sheet say the book's rule. A book that says nothing keeps the ordinary rule. Today only
   «Сломанное колесо» sets it, because its own text says so.
4. **A «Бросок» step carries the buttons of its check** (ADR 0110): the ways its own words name,
   «Попросить бросок на телефоне» and «Бросить себе к20». A scene whose roll steps name no way
   gets every way on its first roll step. The check's card on the right page stays.
5. **A player's roll is said to the DM with the difficulty that was asked**: «Бран Дубовый Щит ·
   Выживание: 17 против Сл 12 — успех» in the tray's log (with a mark while the log is closed) and
   under the step's buttons. The verdict is the book's arithmetic on the number the card sent; the
   DM is free to rule otherwise, and nothing is sent back to the card.

## Consequences

- An older card drops the kinds `hurt` and `paused` (ADR 0095 §2): with a newer book it behaves as
  before the playtest. The relay's code does not change; no relay deploy is needed.
- An older pack has no `noDeathSaves` and keeps the ordinary rule. The 55 books must be rebuilt
  and published for «Сломанное колесо» to carry its rule to the shelf.
- A hero's code made before this change carries no `noDeathSaves`: a player who opens an old QR of
  «Сломанное колесо» sees the ordinary saves until the DM shows the new code.
