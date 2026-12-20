# Bards and Druids widely, a Warlock for any age — completion report

Owner: «без ограничений по возрасту», «Добавить широко»
(`reviews/OWNER_LIBRARY_CLASSES_2026-12-10.json`); work order
`work-orders/LIBRARY_CLASSES_2026-12-10.md`; ADR 0113 (proposed). Branch
`claude/library-classes` on `claude/library-text-passes` (pull request 239).

## What changed

- **The Warlock for a book of any age.** `CLASS.fromAge` is removed. No book changes today: the
  three books for eight and older have four heroes and no spare hero.
- **Bards in 27 books (were 10), Druids in 31 (were 6).** 42 heroes changed class, all outside
  the smallest party, so a table of three or four plays its heroes as before:
  - 13 by their trade — a singer, a herald, an actor, a theatre costumer, a keeper of seeds, a
    weather watcher (`callFor`, the classes' own trade words `CLASS.calls`);
  - 29 by lot in books with magic, from the plentiful Paladins and Barbarians (`fillFor`).
  - «Корона из чужих костей» (marrow-crown) keeps its Barbarian and its Paladin: it is the
    journeys' book, and their only cards of those two classes. The lot had given them to the
    Bard and the Druid; the journeys failed, and the book was given back.
- **The tool**: `node scripts/hero-builds/cli.ts --class <id> --called [--keep a,b]` and
  `--fill a,b [--loose n]`; unit tests `apps/table/src/builds/called.test.ts`.
- **What the books say of the classes.** Eleven books stop calling every hero «воин, плут, жрец
  и волшебник»: the DM's text of ten books (ash-testament, last-orbit, moth-court,
  copper-canyon, dream-orchestra, red-dune-post, silent-frequency, quiet-exchange, rain-check,
  white-ash) and the heroes' roles in dream-orchestra and mountain-wedding («канонический воин
  третьего уровня» is gone, and with it a doubled full stop on mountain-wedding's cards).
  last-ferryman says it too; it is changed with that book's rebuild, which is running.

Books with each class now: Druid 31, Bard 27, Barbarian 19, Monk 17, Warlock 16, Paladin 16,
Ranger 15, Sorcerer 12; Fighter, Cleric, Wizard 54, Rogue 53.

## Every hero who changed

| Book                 | Hero               | Class           | Why     |
| -------------------- | ------------------ | --------------- | ------- |
| ash-tithe            | Даня Лев           | Паладин → Бард  | ремесло |
| basalt-bloom         | Домар Плечо        | Варвар → Друид  | жребий  |
| basalt-bloom         | Зин Отзвук         | Паладин → Бард  | ремесло |
| bellwether-hollow    | Дан Жаворонок      | Варвар → Бард   | жребий  |
| black-sun-forge      | Тава Орн           | Варвар → Друид  | жребий  |
| cedar-tournament     | Рю Тёплый Ветер    | Варвар → Бард   | жребий  |
| cedar-tournament     | Эйдо Медный Лист   | Паладин → Друид | жребий  |
| copper-canyon        | Олег Искрен        | Варвар → Друид  | жребий  |
| dragon-retirement    | Мира Свой Голос    | Монах → Бард    | ремесло |
| dream-orchestra      | Рак Узел           | Варвар → Друид  | жребий  |
| dream-orchestra      | Эли Шаг            | Монах → Бард    | ремесло |
| dungeon-sanctuary    | Тива Неровный Такт | Следопыт → Бард | ремесло |
| familiar-school      | Велт Крапчатый Щит | Варвар → Друид  | жребий  |
| hollow-choir         | Иероним Пасек      | Паладин → Друид | ремесло |
| lantern-court        | Дем Рун            | Варвар → Друид  | жребий  |
| lantern-mere         | Эста Нив           | Варвар → Друид  | жребий  |
| last-orbit           | Юна Ис             | Паладин → Друид | жребий  |
| moth-court           | Фадей Кел          | Варвар → Бард   | жребий  |
| moth-court           | Юст Верн           | Паладин → Друид | жребий  |
| mountain-wedding     | Борин Тихий Утёс   | Варвар → Бард   | жребий  |
| mountain-wedding     | Одар Тёплый Камень | Паладин → Друид | жребий  |
| museum-midnight      | Ая Звон            | Варвар → Бард   | ремесло |
| paper-sea            | Ними Рей           | Паладин → Друид | жребий  |
| paper-sea            | Руэн Пик           | Варвар → Бард   | жребий  |
| rain-bureau          | Мила Авдеева       | Варвар → Друид  | жребий  |
| red-dune-post        | Ника Отт           | Варвар → Друид  | жребий  |
| salt-meridian        | Ася Капель         | Паладин → Бард  | ремесло |
| salt-meridian        | Денис Ветр         | Чародей → Друид | ремесло |
| salt-widows          | Рива Ночь          | Паладин → Друид | жребий  |
| seventh-negative     | Аркадий Рёс        | Следопыт → Бард | ремесло |
| silent-frequency     | Нина Лиск          | Варвар → Друид  | жребий  |
| sky-archipelago      | Сев Аран           | Паладин → Друид | жребий  |
| small-banner         | Вен Ясень          | Паладин → Друид | ремесло |
| small-banner         | Сея Складка        | Монах → Бард    | ремесло |
| storm-kitchen        | Сев Удобная Скамья | Паладин → Друид | жребий  |
| storm-kitchen        | Яр Широкий Поднос  | Варвар → Бард   | жребий  |
| thorn-abbey          | Сава Тес           | Варвар → Друид  | жребий  |
| three-magicless-days | Рема Три Хлопка    | Варвар → Бард   | ремесло |
| unwritten-god        | Бор Парус          | Варвар → Бард   | жребий  |
| unwritten-god        | Ост Люмен          | Паладин → Друид | жребий  |
| velvet-ledger        | Арсений Эрда       | Паладин → Друид | жребий  |
| winter-orchard       | Демар Семь Колёс   | Варвар → Друид  | жребий  |

## Choices the session made (the owner's to overrule)

1. **Trade first, then lot.** A hero whose description names a singer or a gardener takes the
   class first; the rest come from heroes the lot had given a class, whose descriptions say
   nothing of it.
2. **From the Paladins and Barbarians only.** They were the plentiful classes (31 and 40 books).
   Among the 44 books with magic the Barbarian is now in nine and the Paladin in ten; the
   Monk, the Ranger, the Sorcerer and the Warlock were not taken by lot.
3. **The Bard by lot only in books with magic**, as the question said; in a book without magic
   a Bard comes only by trade (an actor in «Седьмой негатив»).

## Checked

- The unit tests, 644 of 644, with the library's test over every book: each hero's build of
  its class, every weapon pictured, every fight of every party inside its band.
- All 55 books build; the text audit exits 0; `spread.py` carried the class wording into every
  copy, and no «воин, плут, жрец и волшебник» is left outside the books' README.
- The 13 heroes called by trade were read one by one; two first passes were thrown away because
  the builds' signs took «разноцветный», «деревянный» and «в любую погоду» for a trade.
- `bash scripts/ci-local.sh` passes on this tree: format, lint, typecheck, context budget, 644 unit
  tests, builds, the floor, 316 of 316 journeys (Chromium and iPad WebKit). The first run failed
  six journeys on «Корона из чужих костей», which was then given back its Barbarian and Paladin.

## Not checked

- **The portraits.** A Druid may hold the Barbarian's axe in its picture; new pictures are the
  image model's, and none was asked for.
- A Bard's or a Druid's card at a real table.

## Waits for the owner

- Merging and deploying, with the rest of the list.
