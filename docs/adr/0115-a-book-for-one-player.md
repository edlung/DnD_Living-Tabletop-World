# 0115. A book for one player

- Status: **Proposed** 2026-12-20. The owner: «Сделай, только добавь мужского персонажа - игрока…
  Сделай компанию с учетом всех изменений и механик» after «на одного игрока есть короткая
  кампания?» (`reviews/OWNER_RAVENFORD_SOLO_2026-12-20.json`). The form below is the session's.
- Context: the shelf's smallest table was three heroes, and the owner had ruled out a party of two
  players. One hero alone has nobody to talk to and loses the fight with his first bad roll.

## Decision

1. **A book says it.** `rules.solo: true` in `book.json`; the pack carries it as `Campaign.solo`.
   Only a book that says so is drawn this way; every other book is unchanged.
2. **One player, and a companion the DM leads.** Such a book has counted parties of one and of two:
   the player's hero alone, or with the companion. The first hero is the player's by default; the
   player may take any other. It may also be written for a larger table: «Пропавший караван» has a
   party of three — two men and a woman — and opens with it (the owner, the same day: «добавь еще
   третьего игрока - мужчину»). A party of two is never two players.
3. **The companion never decides.** Each scene has one step of what the companion notices; choices,
   talks and the last word are the player's. Without the companion these steps are skipped.
4. **The words of the table.** The title page asks «Игроков: Один / Трое» (a book for one only says
   «Один игрок и мастер») and, for one, «Спутник: Без спутника / Идёт рядом». The shelf counts the
   book under one and three, never two, and writes «для одного или трёх игроков».
5. **No death saving throws** in such a book (`rules.deathSaves: false`, as «Сломанное колесо»): a
   lost fight leads to another scene, since nobody else is there to finish the evening.
6. **Fights are counted as everywhere** (`fight/balance.ts`) for one, two and three, with
   one foe more than heroes. The targets of the library hold for each.
7. **A scene may name its place** (`page.place` in `book.json`). Until now the builder guessed it
   from the first place a scene's words mention; a book that names none is still read that way.

## Consequences

`books.test.ts` knows one such book and holds it to the rest of the library's rules. A book for one
made later needs no client work. Older clients show the same pack as a book for one or two players.
