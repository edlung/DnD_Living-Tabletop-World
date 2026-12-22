# «Маяк»: the library book against the portable edition — where the texts differ

Read-only report, 2026-12-22, checkout at main `a4d1a62d4`. Nothing was changed in either copy.
Owner's decision of 2026-12-22: a report only; the edition's files stay as they are (another line of work owns them).
After this report the book's slip of row 27 was corrected in the same pull request: the Bazaar scene's craftsman is «стекольщик» again, not Ильер.
**B** = `campaigns/lighthouse/source/` (addresses as printed by `scripts/campaign-text/dump.py lighthouse`).
**E** = `editions/lighthouse/`; a bare key such as `chapters[3].ending` is under `window.DMBook` in `data/dm-book.js`.

## 1. Summary

| Class | What                                     | Count                                                                                                                                                                                       |
| ----- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A     | Contradiction of fact                    | **33**: 9 in the rehearsed routes, 12 chapter detours, 7 in chapter texts, 5 in `scene-cues.js`                                                                                             |
| B     | Content in one copy only                 | Book only: 520 of its 832 texts of 12+ words sit in layers the edition has no slot for. Edition only: 6 guide entries, 12 rewritten page texts, 4 texts both sides rewrote, 8 story scripts |
| C     | Same facts, older wording in the edition | **30** in `data/dm-book.js` (+4 repeats in generated data, +19 hero prompts against `growth.json`)                                                                                          |
| D     | Vocabulary                               | DM word mostly «мастер» (12 «ведущий» left); dice 68 Latin `dN`, 0 «к»; «СЛ» 21 beside «Сл» 27; «Защита» for «КД»; «здоровье» for «хиты»                                                    |

What agrees, checked field by field: all 22 clues (name, statement, appearance, discovery, place), all 17
handouts (2 one-word differences), all 9 story people, every `Сл N` of every scene (book check, steps and
play against `check.line`, `check.options[].dc`, `manualDcs`), the three fights' numbers against
`fixtures/campaign-library/lighthouse/packages/original-party.json`, the evening levels (3,3,3,3,3,3,4,4,4,5,5,5),
item names. No number, date or name contradicts across the two except the rows of section 3.

Why they drifted (read-only `git log`/`git show`): both descend from `0ea736f5d` (2026-11-23). The edition's
data was generated from the three-hero line at `510463b6` (2026-12-13), which had rewritten 13 scene texts and
added 8 guide entries. Main meanwhile added scene read-alouds, scene scripts, `pocket.json`, new routes
(`51462640a`), «ведущий»→«мастер» (`e70fe06dc`) and «1к6» dice (`a9137d0f3`). Merge `de9a65ecd` kept main's
`campaigns/lighthouse/source` unchanged, so neither line's story changes reached the other. After the merge
the edition's `dm-book.js` changed only its levels and two `rest` lines.

## 2. Method and coverage

1. Extracted every prose string: book 2,742 strings (32,302 words); edition 7,021 strings (the two objects of
   `data/dm-book.js`, string literals of every other `.js`, the HTML, `editions/offline.txt`, `editions/player.txt`).
2. Paired by structure where both have the slot (`act-N.json#[j]` = `chapters[n]`, `scenes[i]` = `pages[i]`,
   `play` = `text`, `check` = `check.line`, `end` = `ending`; clues, handouts, people by key): **859 pairs,
   799 identical, 60 different**. Routes and detours compared key by key in addition.
3. For every book text: verbatim containment after whitespace normalisation, then word 4-gram coverage against
   the whole edition (V verbatim, N ≥ 0.5, P 0.15–0.5, X < 0.15).
4. Each of the 60 differing pairs compared with both ancestors (`0ea736f5d`, `510463b6`) to say which side changed.
5. Every book read-aloud and every script step not found verbatim was read against the edition's page text
   and `scene-cues.js`.

| Book texts                  | n   | V         | N   | P   | X         |
| --------------------------- | --- | --------- | --- | --- | --------- |
| 12+ words, all              | 832 | 308 (37%) | 79  | 82  | 363 (44%) |
| — in slots both copies have | 312 | 243 (78%) | 43  | 9   | 17        |
| — in book-only layers       | 520 | 65        | 36  | 73  | 346       |
| 160+ characters, all        | 269 | 87        | 39  | 37  | 106       |
| — in slots both copies have | 116 | 82        | 26  | 5   | 3         |

The review's «82 of 277» is reproduced at about 160 characters (87 of 269; exactly 82 in shared slots). So the
low share is mostly layers the edition never carried (153 of the 269 long texts), not rewritten sentences.
Aligned with a located counterpart: 387 of 832 (V+N); 295 of the 312 shared-slot texts (95%) when P is included.

## 3. Class A — contradictions of fact (every item)

Routes: B = `table-routes.json#…`, E = `routes.…` / `chapters[n].detour`. The edition holds the pre-`51462640a` text.

| #   | Book address                                             | Book                                                                                                                                           | Edition key                        | Edition                                                                                                                                                                                                         |
| --- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `.discovery.chapter`                                     | `4`                                                                                                                                            | `routes.discovery.chapter`         | `1` — yet its clue `missing-updates` and Сафра are in the library (evening 4) in both copies                                                                                                                    |
| 2   | `.discovery.followup`                                    | `market`; «По почтовой линии летим на Зеркальный Базар…»                                                                                       | `routes.discovery.followup`        | `harbor`; «Показываем капитанам обе датированные линии…»                                                                                                                                                        |
| 3   | `.discovery.choice`, `.inference`                        | «Сверяем дугу «ветер» на пластине у штурвала… с пустыми строками Реестра правок»; «в Атлас шесть лет не поступает правок»                      | same keys                          | «…спросим у Сафры, когда Атлас последний раз принимал исправление»; «правки давно перестали поступать»                                                                                                          |
| 4   | `.discovery.ending`                                      | «Вывод верен, но не говорит, кто остановил правки и зачем…»                                                                                    | same                               | «Передаём капитанам расхождение… Решаем, кому поручить принимать следующие исправления…»                                                                                                                        |
| 5   | `.refusal.choice`                                        | «Остаёмся праздновать за общим столом у фонтана; к пристани и на «Чайник» не идём.»                                                            | same                               | «Откажемся чинить Маяк. Останемся у пристани проводить две лодки…»                                                                                                                                              |
| 6   | `.refusal.ending`, `.followup.choice`                    | «…повтор не кончается: Северин и дальше продлевает Сохранённую минуту… Утром Руна приносит письмо от садовника»; then to the fifth pier        | same                               | «Обе лодки доходят до соседнего берега…»; «Проводим две лодки по свежей отметке ветра…»                                                                                                                         |
| 7   | `.defeat.cost`                                           | «Смотрители выталкивают нас на безопасную площадь и снова встают у ворот…»                                                                     | same                               | «Смотрители закрывают причал. Рейс… отходит.» — against the edition's own `chapters[0].pages[2].failForward`, which says what the book says                                                                     |
| 8   | `.defeat.ending`, `.followup.choice`                     | «Руна открывает служебный вход…»; «…показываем смотрителям временный билет «сегодня»»                                                          | same                               | «Просим капитана следующей лодки взять наши наблюдения…»; «Вручаем наблюдения капитану следующей лодки…»                                                                                                        |
| 9   | `.decision`                                              | «Выбираем, что включить у пульта четырёх ветров: обновляемый общий Маяк…, сеть местных фонарей, короткую добровольную паузу… или свой гибрид…» | `routes.decision`                  | «Ставим у пульта очередь дежурных с островов и принимаем первые поправки от капитанов…» (one plan, no choice)                                                                                                   |
| 10  | `.chapters[0]`                                           | «Помогаем смотрителям без боя: переставляем ярлыки вместе с грузчиками.»                                                                       | `chapters[0].detour`               | «Знакомимся за общим столом.» / «Один подарок остаётся новому попутчику.»                                                                                                                                       |
| 11  | `.chapters[1]`                                           | «Испытываем путь пустой бумажной лодочкой, а не по старой стрелке.»                                                                            | `chapters[1].detour`               | «Проверяем маршрутную пластину.» / «Сегодняшний ветер расходится со старой линией.»                                                                                                                             |
| 12  | `.chapters[2]`                                           | «Пускаем воду в обход датчика по старому желобу.»                                                                                              | `chapters[2].detour`               | «Сверяем воду с желобом.» / «Плод оставляем расти до срока.»                                                                                                                                                    |
| 13  | `.chapters[3]`                                           | «Пишем Руне прямой вопрос о её подписи…» / «Руна признаётся сейчас, и совет девятого вечера обсуждает ответственность…»                        | `chapters[3].detour`               | «Читаем обе концовки.» / «В журнале у каждой остаётся свой свидетель.»                                                                                                                                          |
| 14  | `.chapters[4]`                                           | «Называем обход именами всех соавторов, и грузчиков тоже.»                                                                                     | `chapters[4].detour`               | «С разрешения рассказчика записываем историю.» / «Он оговаривает, кому её передать.»                                                                                                                            |
| 15  | `.chapters[5]`                                           | «Договариваемся с Ильером о проверяемом плане для Маяка.»                                                                                      | `chapters[5].detour`               | «Разводим задачи на мосту.» / «Последний участник проходит по проверенной секции.»                                                                                                                              |
| 16  | `.chapters[6]`                                           | «Разбираем перепутанные почтовые сумки Омба.» / «На совет вовремя приходят ответы союзников.»                                                  | `chapters[6].detour`               | «Несём адресованное письмо.» / «Омб принимает его в почтовый журнал.»                                                                                                                                           |
| 17  | `.chapters[7]`                                           | «Оставляем кварталу сторожа окошко тишины.»                                                                                                    | `chapters[7].detour`               | «Слушаем голоса поодиночке.» / «Хор теперь можно сравнить с каждым голосом.»                                                                                                                                    |
| 18  | `.chapters[8]`                                           | «Принимаем помощь Руны с ограничениями.»                                                                                                       | `chapters[8].detour`               | «Оставляем гостю свободное место.» / «За него никто не отвечает.»                                                                                                                                               |
| 19  | `.chapters[9]`                                           | «Приглашаем Северина только как специалиста.»                                                                                                  | `chapters[9].detour`               | «Датируем продление минуты.» / «Следующий дежурный знает, когда его отменить.»                                                                                                                                  |
| 20  | `.chapters[10]`                                          | «Включаем обновляемый общий Маяк со сменяемыми хранителями.»                                                                                   | `chapters[10].detour`              | «Сверяем наблюдения у четырёх колец.» / «Капитаны видят первую свежую поправку.»                                                                                                                                |
| 21  | `.chapters[11]`                                          | «Оставляем «Чайник» общим домом и пишем в книгу Шпуля «Дом — Чайник».»                                                                         | `chapters[11].detour`              | «Рассылаем адрес дежурных.» / «На «Чайнике» зажигаем свою лампу.»                                                                                                                                               |
| 22  | `act-2.json#[0].scenes[1].check`                         | «Анализ Сл 12 дополнительно замечает, что **открытка** напечатана позже шторма»                                                                | `chapters[3].pages[1].check.line`  | «…что **печать новой карты** напечатана позже шторма» (the handout, same in both: «Официальная открытка, выпущенная через неделю»)                                                                              |
| 23  | `act-1.json#[1].end`                                     | Шпуль: «В **корабельной тетради** сказано, что это одно и то же»                                                                               | `chapters[1].ending`               | «В **письме Руны** сказано…» (the letter `handouts.json#[2].text`, same in both, is the text with «это не поломка, это радость»)                                                                                |
| 24  | `act-1.json#[1].end`                                     | «показываются сразу три острова»: the turtle, a white building with paper boats, bright awnings                                                | `chapters[1].ending`               | one island only; the turtle has «стеклянные ручьи» and «маленькая мельница», absent from the book                                                                                                               |
| 25  | `act-4.json#[0].readAloud`                               | Северин «переводит взгляд с одного лица на другое, будто ищет среди вас кого-то знакомого»                                                     | `chapters[9].readAloud`            | «смотрит на Шпуля и впервые теряет готовые слова»                                                                                                                                                               |
| 26  | `act-4.json#[0].clues`                                   | `extension-register, manual-door, courier-proof`                                                                                               | `chapters[9].clues`                | adds `captain-addendum` (the clue's own location is `winter` in both copies, but the book's evening list omits it)                                                                                              |
| 27  | `act-2.json#[1].scenes[1].failForward`                   | «**Ильер** сам выходит с другой стороны…» (also `…steps[7].when`)                                                                              | `chapters[4].pages[1].failForward` | «**Мастер** сам выходит…» — the scene's craftsman is the unnamed «мастер-стекольщик» of the Bazaar in both copies; Ильер is the Forge's smith. The book's name came with `e70fe06dc`; which is meant is unclear |
| 28  | `act-4.json#[1].end`                                     | «отвечает фонарь, за ним другой — столько, сколько огней разбудил ваш план… трижды мигает янтарная лампа «Чайника»»                            | `chapters[10].ending`              | «отвечает один фонарь. Потом ещё… С верхнего листка на пульте скатывается крошка»                                                                                                                               |
| 29  | `act-1.json#[2].scenes[1].readAloud` (+ `[2].readAloud`) | water runs in a glass channel to the copper ring: «Медное кольцо в канале тихо гудит»; the wooden chute lies unused                            | `scene-cues.js:42`                 | «Вода бежит по деревянному жёлобу и возвращается к тому же **колесу**» (also against the edition's own `chapters[2]` texts)                                                                                     |
| 30  | `act-1.json#[1].scenes[1].readAloud`                     | the snail's trail is on the cloud: «правее по облаку тянется тонкая блестящая полоска»                                                         | `scene-cues.js:27`                 | «Почтовая улитка оставила **на борту** свежий след»                                                                                                                                                             |
| 31  | `act-2.json#[1].scenes[0].readAloud`                     | Вей «указывает моноклем на медную раму у себя за спиной»                                                                                       | `scene-cues.js:68`                 | «Вей поднимает маленькое зеркало над рядами прилавков»                                                                                                                                                          |
| 32  | `act-3.json#[1].scenes[2].readAloud`                     | the owl sits «под ним, на ступеньке» (under the silent bell)                                                                                   | `scene-cues.js:122`                | «Из окна показывается сонная сова»                                                                                                                                                                              |
| 33  | `act-4.json#[0].scenes[1].readAloud`                     | Северин «стягивает перчатки… и кладёт их рядом с журналом»                                                                                     | `scene-cues.js:149`                | «снимает перчатки и разглаживает их на коленях»                                                                                                                                                                 |

Rows 1–21 are one cause (routes rewritten in the book on 2026-12-03). Rows 22–25 and 28: the book was rewritten;
row 26: the edition's line added the clue. Rows 29–33 are staging details written for the edition; 29 and 30 are
the two that change what the players see as evidence.

## 4. Class B — content in one copy only

### 4.1 Only in the book (texts of 12+ words; none of these layers has a slot in the edition)

- **Scene read-alouds**: 36 (`act-N.json#[j].scenes[i].readAloud`), 0 verbatim. The edition shows a 1–2 sentence
  cue from `scene-cues.js` instead. Added on main after the common ancestor — left behind, not cut.
- **Scene scripts** (`steps`): 284 steps in 36 scenes and 31 evening-opening steps; 390 texts, of which 63 are
  verbatim only because they quote the `play` text. New in them: `when`, `look`, `voice`, question-and-answer
  topics, `keep`, `bridge`. Left behind by the later rewrite.
- **`pocket.json`**: 12 rumours, 6 places, 6 people (Фонарщица Ляля, Дедушка Якорь, Улитка Мадлена, Тиша
  Облачко, Ленточница Зоя, Наблюдательница Эльга) — 44 texts, 0 in the edition. Left behind.
- **`world.json`** prose (32 texts): history with the years (100 years ago, the storm 7 years ago, 6 years
  without corrections), truth, places, tone, safety. Barely changed since the ancestor, so this is the
  edition's build choice. Only the book states «шесть лет» in a route text (row 3).
- **`items.json`** cards (description, use, limit, acquire; the edition keeps the five names only),
  **`table-outcomes.json`**, the handouts' `reveal` field.
- **Lines added to shared slots on main** (6 pairs): Ася and Пом's sprout (`act-1.json#[2].spotlight[2]`); Тэс
  names the bypass (`act-2.json#[1].spotlight[2]`); the glint of glass where old maps show nothing
  (`act-3.json#[0].end`); Канто's invitation leaflet (`act-3.json#[1].end`); Финн's fastening on the Lighthouse
  (`act-4.json#[1].spotlight[0]`); Северин recognising Мика (`act-4.json#[0].spotlight[0]`). Also the ring on the
  pier clock «запомните его — такое же кольцо встретится в саду» (`act-1.json#[0].scenes[1].play`) and «Если она
  уже призналась в вечере 4, не разыгрывайте разоблачение заново» (`act-3.json#[2].scenes[1].play`).
- **Мика** (fourth hero): the lines above, «Мика — оставить чистые страницы» (`act-4.json#[2].scenes[1].play`),
  and in `assets/table-editions/growth.json` all of Мика's paths and pacts (50 texts). Deliberate: three heroes.
- **`growth.json`** `deedAt` prompts for Финн, Тэс, Ася: 12, plus one `skillAt`. Written on 2026-12-15, after the
  edition's hero scenes; the edition has no counterpart.

### 4.2 Only in the edition

Story content from the edition's own line, never merged into the book (deliberate or not: the files do not say):

- **Six guide entries** (`chapters[n].guide`; the book's `table-guide.json` has one, shared): «Две лодки вместо
  большого плавания», «Пуговица за две руки» (ch. 1), «Чужая поправка на собственном столе» (2), «Что написать
  на обороте» (5), «Чай остынет первым» (10), «Место рядом с тобой» (12).
- **Twelve page texts rewritten with callbacks between evenings** (the book keeps the ancestor's shorter text):
  `chapters[0].pages[0].text` (Руна's «созвездие Половника»), `[2].dmNote`, `[2].pages[0].text`,
  `[2].pages[2].text` (Пом: «А кто потом расскажет мне, какое оно на вкус?»), `[3].dmNote` and `[3].ending`
  (Руна's answer «Да. Это моя подпись» sits in the DM note, the ending closes on the light on the ceiling; the
  book has the answer in `act-2.json#[0].end`), `[4].pages[1].text`, `[4].pages[2].text` (Финн's repair
  remembered; Вей's «золотой алфавит»), `[7].pages[1].text`, `[7].pages[2].text` (the owl tests the sign),
  `[10].pages[2].text` (what Руна was entrusted with), `[11].pages[0].text` (the owl's postcard «на пять минут
  попозже»).
- **Four texts both sides rewrote differently**: `chapters[2].ending` (smell of ripe apple vs leaves and wet
  earth), `[5].pages[0].text`, `[8].pages[1].text` (edition: «Ключи на блюдце…» if Руна was removed),
  `[11].pages[1].text` (the Bazaar name read aloud).

Deliberate adaptation (mechanics and table play of the three-hero edition):

- `scene-cues.js` (36 cue-and-hint pairs), `spotlight.js` (private invitations), `echoes.js` (27 scene hooks),
  `living-scenes.js`, `council-stories.js`, `road-book.js` (12 road encounters), `hero-scenes.js`,
  `path-stories.js` (39 texts, all verbatim in the book's `growth.json`).
- Fights with hero positions, the three hero sheets, `check.options` / `manualDcs`, plates, loot, spells, camp.
- `chapters[5].rest`, `chapters[8].rest`: «Откройте «Стол мастера» → «Опыт и уровни». Повышение подтверждается
  отдельно.» where the book says «Применить повышение нужно штатным действием…» — same levels (4, 5).
- The guides `editions/offline.txt`, `editions/player.txt`.

## 5. Class C — older wording, same facts

| Edition file                                                | Count  | Kind                                                                                                   |
| ----------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------ |
| `data/dm-book.js`                                           | 30     | 7 skill names in lower case, 6 «ведущий», 3 «мастер» for Ильер at the Forge, 2 «d20», 12 plain wording |
| `data/materials.generated.js`                               | 2      | the same two handouts as in `dm-book.js`                                                               |
| `data/cast.generated.js`, `data/player-heroes.generated.js` | 1 each | Тэс's cue «с помощью ведущего» (`cast.json#.heroes[1].simple[1]`)                                      |
| `hero-scenes.js`                                            | 19     | DM addressed as «ты» where `growth.json` says «вы»                                                     |

By act for the 30: act 1 — 10, act 2 — 8, act 3 — 6, act 4 — 3, handouts 2, cast 1. Five typical:

1. `act-1.json#[0].readAloud`: E opens «Над медными крышами Фонарной Гавани поднимаются бумажные фонарики…»;
   B opens «Гармошка ведёт ту же песенку по второму кругу, нота в ноту…».
2. `act-1.json#[2].scenes[1].check`: E «ловкость или сила Сл 12»; B «Ловкость или Сила Сл 12».
3. `act-3.json#[2].readAloud`: E «хочу сначала ответить. Потом — слушать»; B «отвечу на всё, о чём спросите. А
   потом буду слушать».
4. `act-3.json#[0].rest`: E «Никаких ночных нападений на спящего ребёнка.»; B «Ночью никто не нападает: сон
   здесь — просто сон.»
5. `growth.json#.heroes.finn.beginning`: E (`hero-scenes.js:7`) «Положи между домами пуговицу»; B «Положите…».

## 6. Class D — vocabulary

| Library term                  | Edition                                                                                                                                                                                                                                                                                                                                                                                                                                 | Count                                                      |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| «мастер» (the DM)             | used throughout the interface («Стол мастера»); **«ведущий» left in 12 places**: 7 in `data/dm-book.js` (`chapters[5].dmNote`, `[5].pages[2].check.line`, `[8].pages[0].check.line`, `[10].pages[1].check.line`, `[11].pages[1].text`, `[11].spotlight[2]`, `handouts[15].task`), `data/cast.generated.js:51`, `data/materials.generated.js:82`, `data/player-heroes.generated.js:63`, `rehearsal.js:19` (a label), `scene-cues.js:114` | 12 (book: 0)                                               |
| «мастер» only for the DM      | the smith is called «мастер»/«Мастер» in `chapters[5].consequences[1].then`, `[5].pages[0].text`, `[5].pages[2].text`, `[5].pages[2].failForward` where the book says «Ильер»                                                                                                                                                                                                                                                           | 4                                                          |
| dice «1к6», «к20»             | Latin only: `d20` 41 (14 files), `NdM` such as «1d4 + 1» 12 (7 files), `d6` 10, `d4` 3, `d8` 2; two are story text (`chapters[0].pages[0].check.line`, `chapters[3].pages[1].failForward`)                                                                                                                                                                                                                                              | 68 in 21 files; «к» form 0 (book: «к20» 3, Latin 0)        |
| «Сл»                          | «Сл» 27 (17 in `data/dm-book.js`, 6 `scene-checks.js`, 3 `offline.txt`, 1 `catalog.js`); **«СЛ»** 21 in 10 files (`grip-view.js`, `pulse-view.js`, `area-view.js`, `road-book.js`, `offline.txt` 5, `player.txt` 3 …); «Сложность» as a label 3                                                                                                                                                                                         | mixed                                                      |
| «КД»                          | never; the label is **«Защита»** («Защита ${h.ac}» in `effect-view.js:36`, the column in `combat-desk.js:176`)                                                                                                                                                                                                                                                                                                                          | «КД» 0; «защита» as the armour number 44 times in 16 files |
| «хиты»                        | never; the label is **«здоровье»** («Нет здоровья», «Здоровье и защита»), once «очки здоровья» (`player.txt:453`)                                                                                                                                                                                                                                                                                                                       | «хит» 0; «здоровь…» 149 in 40 files                        |
| skills capitalised («Анализ») | lower case in 7 check lines of `data/dm-book.js`                                                                                                                                                                                                                                                                                                                                                                                        | 7                                                          |

The book's own source has no «КД» or «хиты» (no such numbers in its prose), so the last two rows are a
difference from the library's rule (`scripts/campaign-text/fix_terms.py`), not from this book's sentences.

## 7. What a later sync would have to decide

1. **Routes** (rows 1–21): take the book's rewritten routes and detours, or keep the edition's older set. Row 1
   (discovery in evening 1) and row 7 (the cost of the lost fight) are wrong inside the edition itself.
2. **Row 27**: who comes out of the Bazaar workshop — the unnamed glassmaker or Ильер. Possibly the book's slip.
3. **Rows 22–26, 28**: one wording each (postcard or map stamp; notebook or Руна's letter; three islands or one;
   whom Северин looks at; `captain-addendum` in evening 10; the Lighthouse's closing image).
4. **Scene cues** (rows 29–33): correct against the read-alouds, or replace the cues with the read-alouds.
5. Whether the edition receives the book-only layers: 36 read-alouds, scene scripts, `pocket.json`, item cards.
6. Whether the edition's six guide entries and twelve callback rewrites enter the book or stay edition-only.
7. Where Руна's answer about her signature is told: DM note (edition) or the evening's ending (book).
8. Мика: the edition's texts name three heroes; the book's lines for a fourth stay book-only or not.
9. Terms: 12 «ведущий», 68 Latin dice, 21 «СЛ», «Защита»/«здоровье» against «КД»/«хиты», «ты»/«вы» to the DM.

Not verified: the running site's build (only the files of this checkout were read) and the exact definition
behind the review's «82 of 277».
