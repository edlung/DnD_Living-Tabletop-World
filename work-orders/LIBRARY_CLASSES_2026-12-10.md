# Work order — Bards and Druids widely, a Warlock for any age, 2026-12-10

Owner: «без ограничений по возрасту», «Добавить широко»
(`reviews/OWNER_LIBRARY_CLASSES_2026-12-10.json`), within «Давай сделаем все что еще осталось в
работе». Branch `claude/library-classes` on `claude/library-text-passes` (pull request 239).

## Scope

- Remove the Warlock's age gate (`CLASS.fromAge`).
- Give the Bard and the Druid to most books with magic: first where a spare hero's description
  names the class's trade, then by lot from the Paladins and Barbarians (ADR 0113).
- Make the books stop saying every hero is one of the four base classes.

## Out of scope

- New portraits (the owner's art rule: every picture by the image model); the 12 weak books;
  merging and deploying.

## Done when

The unit tests (with the library test: weapons pictured, every fight in its band), the text
audit and `scripts/ci-local.sh` pass; the report lists every hero who changed.
