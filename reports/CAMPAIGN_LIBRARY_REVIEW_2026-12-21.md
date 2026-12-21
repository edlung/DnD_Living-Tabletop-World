# Campaign library review — 2026-12-21

Owner request: read every campaign in the project, name the problems, give a plan and a list of
improvements. This is an analysis only: no campaign text, code or generated asset was changed.

Read on `main` as of commit `8eba664e6` (tree equal to `origin/main` `a6022bcd2`).

## What was read and how

- 56 books: the 53 authored campaigns under `campaigns/`, the two shelf-only books
  (`broken-wheel`, `ravenford`) and the built-in `hollowmere-ru` seed of the old online stack.
- Each book was flattened into one reading pack (all player- and master-facing text of `source/`
  or `book.json`, plus the hero table sheets) and read in full by one reader with the same brief:
  eight aspects (plot, twists, descriptions, dialogue, branches, language, layers, play), every
  finding with a verbatim quote, a place and a concrete fix.
- 1,562 findings: 28 critical, 853 major, 681 minor. 1,560 of 1,562 quotes were found verbatim
  in the packs by script (two minor findings quote loosely).
- The 28 critical findings were then checked against the text by hand: 22 hold (for findings of
  the kind "the book never explains X" the supporting facts were confirmed and the absence rests
  on the reader's keyword search); 6 were not rechecked by hand (winter-caravan run numbers,
  glass-republic, moth-court, basalt-bloom, the second counterfeit-spring finding, strike-fund).
- Mechanical checks over the 53 sourced books: `scripts/campaign-text/audit.py` (exit 0, no rule
  hits) and three ad-hoc scripts (layer cross-checks, prose-versus-script lines, check fields).

Not covered: `growth.json` hero paths and pacts (about 3M characters; only the audit's
`growth.py` rules and a reference check ran), the portable Lighthouse edition's own text
(`editions/lighthouse/data/dm-book.js`), art, and anything at a real table. Scores come from
model readers, one per book; they are comparable inside this run and only loosely with the
November run (different brief, a sixth score added).

Evidence (outside the repository, git-ignored, main checkout):
`.claude/critique-work/v7/` — `packs/`, `critique/<book>.json`, `notes/`, `checks/`, `tools/`.

## Library picture

| Aspect                                      | Mean | Note                                    |
| ------------------------------------------- | ---- | --------------------------------------- |
| Descriptions                                | 7.6  | no critical or major pattern; 106 minor |
| Dialogue                                    | 7.1  | 25 major                                |
| Plot                                        | 5.5  | 12 critical, 195 major                  |
| Branches                                    | 5.3  | 36 books at 5 or lower                  |
| Twists                                      | 4.9  | 23 books at 4 or lower                  |
| Play (can a master run it and is it a game) | 4.6  | 30 books at 4 or lower                  |

Language is clean: 0 critical, 1 major, 84 minor findings in 56 books.

By series (plot / twists / branches / play): collection 6.3 / 5.5 / 5.5 / 5.3; dark fantasy
5.7 / 5.0 / 5.2 / 4.4; fantasy 5.1 / 4.4 / 5.6 / 4.3; mixed ages 5.3 / 5.0 / 5.2 / 4.2;
noir 5.0 / 4.2 / 5.0 / 4.1. The reference is `ravenford` (8 / 8 / 9 / 9 / 7 / 8), then
`mountain-wedding`, `last-orbit`, `clockwork-carnival`, `sky-archipelago` — the books that
were rebuilt by hand around their own mini-game.

## Problem classes

1. **The secret is out too early and is then confirmed again.** Of 385 twists the readers
   listed, 162 are fair, 99 telegraphed, 66 told instead of shown, 48 under-prepared, 10
   contradicted by the text; 55 of 56 books have at least one telegraphed twist. Typical:
   the culprit is proved by two handouts in scene one (`counterfeit-spring`), the key fact is a
   first-evening handout (`lantern-court`), the riddle is solved by evening 3 of 8
   (`rain-bureau`, `room-608`, `last-round`), the same experiment is replayed about ten times
   (`museum-midnight`, `root-city`, `basalt-bloom`, `impossible-fair`).
2. **Player-facing sheets print master knowledge.** `ember-crown` (wall scheme says the east
   wall is gone after evening 4), `clockwork-carnival` (finale lines on the every-evening
   sheet), `mountain-wedding` (hidden flags of all three secrets), `last-ferryman` (Urs's
   confession in an evening-3 handout), `hollow-choir`, pitches and prologues of
   `black-sun-forge`.
3. **No pressure.** The opponent makes no move, there is no clock and nothing can be lost:
   `false-verdict`, `unwritten-god`, `impossible-fair`, `quiet-exchange`, `rain-bureau`,
   `three-magicless-days`, `acorn-express`, `small-banner`, `moth-court`, `winter-orchard`.
4. **Checks decide nothing.** 1,158 of 1,323 scene checks (88%) offer a "без броска" route;
   in 21 books every scene does, in 45 books at least 80% do. 40 of 53 books follow one
   template: 8 evenings × 3 scenes, one check and one roll step per scene, exactly three
   optional fights for level 3. Classes, spells and levels are rarely needed.
5. **The finale is watched, decided beforehand, or its endings do not differ.** The master's
   character chooses (`lantern-mere`, `paper-sea`), a rule decides without a roll
   (`moon-pearl`), the stake never reaches the ending (`dream-orchestra`, `lighthouse`),
   the "safe" option cannot win (`cedar-tournament`), a rehearsed plan is executed
   (`bellwether-hollow`, `black-sun-forge`, `small-banner`, `winter-orchard`), a promised
   ending has no scene (`strike-fund`).
6. **An obvious player move has no answer.** `salt-meridian` (cut the counterweight rope),
   `velvet-ledger` (why the House did not simply buy the bell), `silent-frequency` (heroes
   can give the help they beg for), `glass-republic` (the table raises the alarm three
   evenings early), `familiar-school`, `hollow-choir`, `seventh-negative`.
7. **Layers disagree.** Freed captives are captive again (`ash-tithe`), a script step tells
   what the card keeps secret (`bellwether-hollow`), a two-man-high disc is carried on a
   narrow stretcher (`black-sun-forge`), final-fight rules in five places (`salt-widows`),
   ending conditions written two ways (`storm-kitchen`), relative dates frozen on day one
   (`moon-pearl`), a hired-to-refute document that does not exist (`white-ash`), the prologue
   promises a statement the handout lacks (`room-608`), the spy gets an alibi in the frame
   (`broken-wheel`), eight fields with another book's template text (`salt-meridian`).
   Mechanical: 14 heroes whose role names another class than their table sheet; six scenes
   where prose and script differ on a DC; `root-city` evening 6 scene 2 differs between
   source and `book.json`; `lighthouse` clue `captain-addendum` is referenced nowhere; about
   1,000 of 6,331 quoted NPC lines of scene prose are missing from the script; the portable
   Lighthouse carries its own text copy (82 of 277 long source texts match verbatim).
8. **Mini-game rules are scattered or their numbers do not work.** `winter-caravan` (run
   through the Chute), `hollow-choir` and `ember-crown` (a free winning strategy),
   `last-orbit`, `clockwork-carnival`, `sky-archipelago` — each needs one master sheet with a
   worked round.
9. **Players watch.** Key scenes are NPC to NPC (`ash-testament`, `paper-sea`,
   `impossible-fair`, `thorn-abbey`); seats 7–8 get a passive "moment"; hero personal lines
   seldom change anything.
10. **Thin evenings.** Content is shorter than the 45–50 minutes a scene is given
    (`hollow-choir`, `ash-testament`, `root-city`); evenings 6–8 of several noir books are
    inventories and epilogues.
11. **Shared names.** 627 first names for 909 people; Вера in 11 books, Мира in 10.

## Plan

- **Stage A — criticals and mechanical drift (small).** Fix the 28 critical findings (most are
  one handout, one frame or one paragraph of truth) and the mechanical list of class 7.
  One pull request per series; `spread.py`, audit, routes, growth, table editions rebuilt.
- **Stage B — gate.** Add rules to `audit.py` so these classes cannot return: handout text
  versus the evening it is unlocked in; hero role versus table-sheet class; DC in prose versus
  script; `book.json` versus source; relative dates in handouts and clues; clues referenced
  nowhere; share of checks with a free no-roll route; cover `broken-wheel` and `ravenford`.
- **Stage C — pilot of three books** (one noir, one mixed-ages, one dark fantasy; proposed
  `counterfeit-spring`, `rain-bureau`, `ash-tithe`): move the reveal to evenings 4–6 and give
  every middle evening a new question; a visible clock and one opponent move per evening;
  checks with a price; a played finale whose endings follow from earned facts; answers to the
  three most obvious player moves; a master sheet. Re-read with the same brief; the owner
  checks the three books.
- **Stage D — roll-out by series, weakest first** (noir, fantasy, mixed ages, dark fantasy,
  collection), one pull request per book, each re-read with the same brief. Target: no book
  under 6 on plot, twists, branches or play.
- **Stage E — structure.** Where the content is thinner than eight evenings, offer a shorter
  run instead of stretching; vary scene types; give fights different goals.
- **Stage F — text outside this reading.** `growth.json`, the portable Lighthouse copy, stale
  READMEs of 12 books, the studio page that prints «Если Если», the six owner questions of
  `reports/CAMPAIGN_WEAK_BOOKS_2026-12-10.md`.

Owner decisions: the order (criticals first, then the pilot — recommended); whether a book
may change its number of evenings; what happens to `hollowmere-ru`; the six open questions.

Risks: every text change regenerates table editions (`rain-check`, eight players, has 467
bytes left under the package limit); a re-read costs about 300k tokens per book and this run
used about 17M; model scores are not a table test — two or three reworked books need a
human evening.

## Scores by book (worst first)

Columns: plot, twists, descriptions, dialogue, branches, play (1–10); C/M/m = critical/major/minor findings.

| Book                                | Pl  | Tw  | De  | Di  | Br  | Play | C   | M   | m   | First priority (reviewer, in Russian)                                                                                                                                                                             |
| ----------------------------------- | --- | --- | --- | --- | --- | ---- | --- | --- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| dark-fantasy-2026/ash-tithe         | 4   | 2   | 7   | 6   | 4   | 3    | 1   | 20  | 10  | Развести пленников навеса и пленников Чёрной борозды и переписать под это седьмой вечер, письмо Верала и обещание Савы (F01).                                                                                     |
| fantasy-2026/impossible-fair        | 4   | 3   | 7   | 7   | 4   | 3    | 0   | 16  | 12  | Закрыть дыры в логике, на которые наткнётся любой стол: хронологию изготовления партии (F05), смысл заказа Листвы «на каждого ученика» (F06), правило воды и закрепления (F07), отсутствующую причину Орсы (F08). |
| noir-2026/counterfeit-spring        | 4   | 3   | 7   | 7   | 4   | 3    | 2   | 14  | 8   | Перераспределить улики так, чтобы каждый вечер открывал новый факт: убрать подпись Сухова с ярлыка и подписи покупателей из листов Тамары (F01, F03).                                                             |
| noir-2026/quiet-exchange            | 4   | 4   | 7   | 6   | 4   | 3    | 1   | 15  | 12  | Дать угрозе зубы и срок и определить судьбу отказных пакетов, чтобы кульминацию нельзя было закрыть тремя «нет» в 5-м вечере (F02, F04, F05).                                                                     |
| noir-2026/false-verdict             | 5   | 4   | 7   | 6   | 4   | 3    | 1   | 24  | 9   | Ввести ставки и ходы противника: срок, счётчик визитов, проверки с ценой и действия Зои и Софьи между вечерами (F01, F02, F19).                                                                                   |
| noir-2026/white-ash                 | 5   | 3   | 7   | 6   | 4   | 4    | 1   | 21  | 9   | Развести в завязке, прологе и маршруте отказа допожарную сводку «2 из 46» и послепожарное сообщение дирекции и дать второе раздаткой первого вечера (F01).                                                        |
| dark-fantasy-2026/black-sun-forge   | 4   | 4   | 7   | 6   | 5   | 4    | 1   | 18  | 11  | Перестроить середину и антагониста: одна разгадка вместо трёх повторов, срок и второй способ завершить кромку у Вейры, сжатие вечеров 5–6 и 8 (F01, F03, F04, F16).                                               |
| fantasy-2026/basalt-bloom           | 4   | 4   | 7   | 7   | 5   | 3    | 1   | 14  | 10  | Дать кампании цену времени и ресурса и убрать повторы второй половины: счёт окон и листов, один финальный выбор вместо трёх одинаковых, вечера 5–6 слить (F01, F05, F13, F14).                                    |
| mixed-ages-2026/rain-bureau         | 4   | 5   | 7   | 6   | 4   | 4    | 0   | 20  | 5   | Спрятать механизм и отодвинуть имя Льва: карниз не виден в первом вечере, Надя не называет его, заказ оформлен не на его имя (F01, F09).                                                                          |
| mixed-ages-2026/silent-frequency    | 4   | 4   | 7   | 7   | 5   | 3    | 1   | 15  | 14  | Закрыть дыру в основании сюжета: объяснить и показать, почему герои не могут сами донести помощь и вывести людей, и что именно делает сопровождающий поста (F01).                                                 |
| builtin/hollowmere                  | 5   | 4   | 7   | 6   | 5   | 4    | 1   | 17  | 11  | Свести хронологию и обычай звона к одной версии во всех текстах: письмо, «три ночи», вечерний и полуночный звон (F01, F03), и дать Хоббу ответ, почему он замолчал (F02).                                         |
| fantasy-2026/small-banner           | 4   | 3   | 8   | 7   | 5   | 4    | 1   | 15  | 10  | Починить логику главной находки и местонахождение витрины: объяснить, почему подарок пойдёт в дверь боком, и решить, где до репетиции живут его части (F01, F09).                                                 |
| collection-2026/glass-republic      | 5   | 4   | 8   | 6   | 5   | 4    | 1   | 19  | 13  | Сначала закрыть дыру вечеров 4–7: написать ответы мира на открытые действия стола и ходы Кассии и Орена после утечки (F01, F04).                                                                                  |
| dark-fantasy-2026/thorn-abbey       | 5   | 4   | 8   | 7   | 4   | 4    | 0   | 15  | 15  | Починить опору кульминации: показать, почему три клятвы несовместимы и почему нельзя просто переждать бурю (F01), и записать правило, по которому Эльсена выбирает или отказывается (F02).                        |
| fantasy-2026/dungeon-sanctuary      | 4   | 4   | 7   | 8   | 5   | 4    | 0   | 16  | 9   | Перестроить седьмой вечер: свои вступления и по одному собственному событию на каждый формат и одно необъявленное обычное затруднение из слабых мест плана (F03, F08).                                            |
| mixed-ages-2026/lantern-court       | 5   | 4   | 7   | 7   | 5   | 4    | 0   | 20  | 7   | Сначала снять расхождения слоёв, о которые мастер споткнётся за столом: хранение знамени у Карда во всех последующих текстах (F06), место сцены с доской Белы и мотыльками (F08), положение Комнаты нитей (F07)…  |
| noir-2026/room-608                  | 5   | 4   | 7   | 7   | 6   | 4    | 1   | 16  | 13  | Сначала снять противоречия, на которые стол наткнётся сразу: согласовать пролог и рамку первой сцены с раздаткой заявлений (F01), назвать автора приписки (F07) и решить, когда Антон отдаёт конверт (F08).       |
| noir-2026/seventh-negative          | 5   | 4   | 8   | 7   | 5   | 4    | 1   | 16  | 13  | Закрыть дыры завязки и хронологии: роль бюро и молчание врача, звонок Елены на ленте, бригада порога, перенос тела, маршрут Веры (F01, F02, F09).                                                                 |
| noir-2026/strike-fund               | 5   | 5   | 7   | 7   | 5   | 4    | 1   | 10  | 12  | Дописать ветку согласия с Глебом и сцену четверга в шесть, где он выкладывает тысячу «для подписавших» и сам присутствует в финале (F01, F04).                                                                    |
| collection-2026/ember-crown         | 6   | 5   | 7   | 6   | 5   | 5    | 1   | 19  | 10  | Сначала убрать из раздатки «Схема стены» строки о вечере 4 и первой волне (F01) — это правка на пять минут, без неё перелом кампании выдан игрокам в первый час.                                                  |
| fantasy-2026/unwritten-god          | 5   | 4   | 8   | 7   | 6   | 4    | 0   | 15  | 14  | Починить правила чуда и картину первой минуты: сколько давит обломок, что именно Нев может облегчать, где он стоял при обвале и как часть людей сошла с кита (F01, F03, F02, F21).                                |
| mixed-ages-2026/dream-orchestra     | 6   | 4   | 8   | 7   | 5   | 4    | 0   | 12  | 11  | Посчитать ставку гостей и вписать её в финалы, заодно свести Миру и Белу в седьмом вечере (F03, F02, F01).                                                                                                        |
| mixed-ages-2026/museum-midnight     | 5   | 5   | 7   | 7   | 6   | 4    | 0   | 12  | 12  | Убрать повторы и спрятать ответ: закрыть обороты чашек до мастерской, слить вечера 2–3, оставить сравнение режимов только на причале и дать первому вечеру прогулку в сад (F01, F02, F03, F21).                   |
| noir-2026/last-round                | 5   | 4   | 8   | 7   | 6   | 4    | 0   | 18  | 11  | Починить улики второго и пятого вечеров: где лежат оригиналы Ирины и как герои о них узнают (F06), подписана ли заявка на валик (F05), почему валик оказался в прачечной (F03), когда довод об осведомлённости …  |
| collection-2026/velvet-ledger       | 6   | 5   | 8   | 6   | 5   | 5    | 1   | 16  | 12  | Закрыть дыру в плане антагониста: объяснить в правде мира и устами Наи, почему Дом не мог просто купить колокольчик до пятого вечера, и согласовать «строку дара» с законом Книги (F01).                          |
| dark-fantasy-2026/bellwether-hollow | 6   | 5   | 8   | 6   | 6   | 4    | 1   | 13  | 14  | Свести слои вокруг Дарьи: убрать из первого вечера её рассказ о вопросе голосу или сменить тайну седьмого вечера, и дать признанию видимый повод вместо одного вопроса игроков (F01, F02).                        |
| dark-fantasy-2026/moth-court        | 5   | 4   | 8   | 8   | 6   | 4    | 1   | 17  | 12  | Дать ночи бала события, не зависящие от доноса, и видимый счётчик времени, чтобы чистая кража не обнуляла вечера 6–7 и броски что-то значили (F01, F12).                                                          |
| fantasy-2026/familiar-school        | 5   | 6   | 7   | 8   | 5   | 4    | 0   | 13  | 12  | Закрыть доминирующий ранний ход и дать раме охрану и сборку по времени, чтобы поход к скале во втором вечере не обнулял шесть вечеров (F03, F11).                                                                 |
| acorn-express                       | 5   | 4   | 8   | 8   | 5   | 6    | 0   | 16  | 14  | Дать антагонисту ход и цену выбору: активный план Вельта со сроком, станция, которой действительно холодно до 9-го вечера, сцены предъявления ему просьбы станций, насыпи и четырёх корзин (F02, F06, F07, F19).  |
| collection-2026/ash-testament       | 6   | 5   | 8   | 7   | 5   | 5    | 1   | 19  | 12  | Вечер 1: развести сдачу и мачту и определить одну версию отказа и уступки, чтобы первый бой не спорил с законом мачты и не вёл в тупик (F01, F02).                                                                |
| collection-2026/hollow-choir        | 6   | 6   | 8   | 6   | 5   | 5    | 0   | 15  | 17  | Перебалансировать голод и хронометраж: дать сдерживателям цену и слить сцены ударов с соседними (F01, F02, F17).                                                                                                  |
| collection-2026/salt-meridian       | 6   | 5   | 8   | 6   | 5   | 6    | 1   | 18  | 10  | Закрыть обход финальной цены через канат корзины-противовеса: исправить рамку и правило ворота или прописать эту ветку с ценой (F01).                                                                             |
| fantasy-2026/dragon-retirement      | 5   | 4   | 8   | 8   | 6   | 5    | 0   | 18  | 14  | Переставить Иглу: развести дракона и героев до четвёртого вечера и зафиксировать одну схему площадки, балкона и тропы, чтобы перелом мог случиться (F03, F04).                                                    |
| mixed-ages-2026/cedar-tournament    | 6   | 6   | 8   | 7   | 5   | 4    | 0   | 12  | 14  | Пересобрать механику рисунка: вклад каждого игрока должен менять бросок, а «надёжно» — быть настоящим вариантом в финале четырёх школ (F01, F02, F17, F18).                                                       |
| mixed-ages-2026/paper-sea           | 5   | 6   | 8   | 8   | 5   | 4    | 0   | 14  | 13  | Отдать игрокам решения в истории Руты: финальный поступок на мосту, выбор слова в седьмом вечере и разговоры с Сэмом и Кассом должны идти через героев, а не между персонажами мастера (F01, F02, F03).           |
| mixed-ages-2026/root-city           | 6   | 5   | 7   | 7   | 6   | 5    | 0   | 13  | 10  | Развести термины языка Сада и выверить по ним голос Склада, шаги и раздатки (F04), затем прописать по две-три готовые поправки Сада для каждой ветки финала (F05).                                                |
| moon-pearl                          | 5   | 5   | 8   | 8   | 4   | 6    | 1   | 16  | 11  | Заменить относительные даты в раздатках, уликах и репликах шагов на абсолютные метки городских дней (F01) — правка короткая, а противоречие в хронологии самое заметное за столом.                                |
| dark-fantasy-2026/lantern-mere      | 6   | 6   | 8   | 8   | 5   | 4    | 0   | 18  | 11  | Переделать финал так, чтобы его играли герои, а счёт чужих строк решал исход: по ответу героя на каждую строку, условия Сены для «остаться» и «уйти» названы заранее (F02, F03).                                  |
| dark-fantasy-2026/winter-orchard    | 6   | 6   | 8   | 7   | 6   | 4    | 0   | 14  | 14  | Вернуть ставки и переписать кульминацию: видимая растущая цена для названных носителей и рассвет с настоящим расхождением исходов (F01, F03, F13).                                                                |
| fantasy-2026/three-magicless-days   | 6   | 5   | 8   | 7   | 6   | 5    | 0   | 13  | 13  | Вернуть кульминацию в финал: Колет не уступает поклон от одной фразы в шестом вечере, решающий разговор играется при публике в восьмом, а развилка о формате праздника задаётся один раз и обязывает (F03, F02).  |
| mixed-ages-2026/copper-canyon       | 6   | 5   | 8   | 8   | 5   | 5    | 0   | 12  | 15  | Переписать ветку «легенда жива» в вечерах 6–8: мотив слепоты Марка, реплики и молчания Алины, расстановка людей и времени в финале (F01, F02, F03).                                                               |
| mixed-ages-2026/red-dune-post       | 6   | 6   | 7   | 7   | 6   | 5    | 0   | 23  | 7   | Починить лестницу итогов: убрать ловушку с письмом кружку, дать финалу «Ответ вместо возвращения» причину помимо спешки у Леона, довести до сада ответ Таи Искре и вынести решение о Борисе в отдельную сцену (…  |
| noir-2026/absent-voters             | 6   | 5   | 8   | 7   | 6   | 5    | 0   | 15  | 12  | Закрыть логику последнего утра: назвать часы Мати, решить судьбу извещения Леи, объяснить или признать основанием поправку Крама и листы на дверях, дописать обе развязки сделки с Крамом (F02, F01, F03, F05).   |
| collection-2026/winter-caravan      | 7   | 7   | 7   | 6   | 5   | 6    | 1   | 15  | 13  | Пересчитать бег через Желоб и дать мастеру ориентир с примером: пропуск стаи не должен стоить хода всему обозу, из Г2 без огня должен оставаться путь (F01), Белой на завале можно ответить ударом (F14).         |
| fantasy-2026/storm-kitchen          | 6   | 5   | 8   | 7   | 7   | 5    | 0   | 15  | 11  | Свести условия концовок к одной формулировке в мире и в восьмом вечере (F01) и закрыть обещанные, но не сыгранные последствия: третий вариант вихря, чехлы Ганны, маршрут после шестого вечера (F02, F03, F21).   |
| lighthouse                          | 6   | 5   | 8   | 8   | 5   | 6    | 0   | 15  | 12  | Сначала согласовать слои, которые ломают ведение: местонахождение Руны и её признание в завершении 4-го вечера, Ильер в лавке стекольщика, один предмет вместо ростка, семени и косточки (F03, F04, F12, F13).    |
| dark-fantasy-2026/last-ferryman     | 7   | 6   | 8   | 8   | 5   | 5    | 1   | 13  | 14  | Убрать из раздатки «Открытая запись Урса» фразу с его признанием и согласовать её с карточкой и шагами (F01): это возвращает смысл кульминации вечера 7.                                                          |
| dark-fantasy-2026/salt-widows       | 7   | 6   | 8   | 7   | 5   | 6    | 0   | 11  | 16  | Переписать финал: одна страница правила с таблицей полос следа, приманка, работающая у среднего стола, и единый ответ на отказ от боя (F02, F03, F01, F24, F21).                                                  |
| shelf/broken-wheel                  | 6   | 5   | 8   | 8   | 5   | 7    | 1   | 9   | 14  | Исправить рамку сцены 3, которая даёт Савве алиби в момент сигнала, и свести улику чердака к одной версии (F01, F02).                                                                                             |
| dark-fantasy-2026/marrow-crown      | 7   | 7   | 6   | 8   | 6   | 6    | 0   | 14  | 13  | Финал: назвать игрокам до боя разницу между чашей и тушей и число трещин, развернуть заметку мастера в памятку хода и часов (F01, F10).                                                                           |
| collection-2026/last-orbit          | 7   | 7   | 8   | 8   | 6   | 5    | 0   | 17  | 12  | Свести в одну таблицу и однозначно определить правило строк: цену трещины, строгий режим и исход строки 2 с прикрытием Каи (F07, F04, F05).                                                                       |
| collection-2026/sky-archipelago     | 7   | 5   | 8   | 8   | 7   | 6    | 0   | 14  | 16  | Собрать отдельный лист мастера с сеткой минут, спорной строкой и трекером лент и привести карточки встреч в согласие со сценами (F09, F06, F22).                                                                  |
| noir-2026/rain-check                | 6   | 6   | 8   | 8   | 6   | 7    | 0   | 13  | 15  | Дать раннему подозрению и выигранным логовам настоящие последствия до финала: лестница контакта с Савелием и ход против Клары в звонке (F03, F04).                                                                |
| collection-2026/clockwork-carnival  | 7   | 6   | 8   | 8   | 7   | 6    | 2   | 10  | 13  | Разделить раздатку «Лист шестерён» на обычный лист и лист вечера 8, чтобы строка о Феликсе и о ноге не попадала игрокам с первого вечера (F01).                                                                   |
| fantasy-2026/mountain-wedding       | 8   | 6   | 7   | 8   | 7   | 6    | 1   | 10  | 17  | Убрать служебный журнал флажков с общей раздатки «Дорожка шагов» и оставить игрокам только дорожку, рост и таблицу стоп (F01).                                                                                    |
| shelf/ravenford                     | 8   | 8   | 9   | 9   | 7   | 8    | 0   | 5   | 17  | Дописать ответы на две нити, которые книга подсказывает сама: реплики ночного караула в сцене у ворот (F01) и появление или след Финна во втором вечере, убрав невыполненное обещание из прозы (F02).             |

## Critical findings (28)

- **collection-2026/ash-testament** · branches · evening 1 · `sessions-1#[0].sc[1].st[0].t[1].say` — Первый бой объявлен обязательным («она будет всегда»), но обе сцены идут у Горелой мачты: пролог только что сообщил закон «под мачтой не берут и не бьют», объявление висит «на доске под мачтой», рамка сцены 2 начинается словами «У Горелой мачты…». Лишь в карточке встречи сказано, что мачта «в сотне шагов позади»; в сценах и ш…
- **collection-2026/clockwork-carnival** · twists · evening 1 · `handouts#[1].text` — Раздатку «Лист шестерён» выдают игрокам чистой в первой сцене каждого вечера, начиная с первого, и в её тексте напечатаны строки финала: «Какая нога», «Смотрю за Феликсом», «Кто уносит белую жестянку». Unlock подтверждает, что строки «Для большого дела» стоят на каждом листе и только используются в вечере 8.
- **collection-2026/clockwork-carnival** · plot · evening 8 · `sessions-4#[1].readAloud` — План вечера 8 идёт у фургона на земле: Ворота подняты, лестницы нет, лестница у причала срезана, до палуб «высота колокольни». Следующая сцена начинается с пары в масках у окошка кассы на борту. Как экипаж поднялся, не сказано нигде (искал «на борт», «подняться», «сходни», «вход»: есть только условие откупа «не подниматься на…
- **collection-2026/ember-crown** · twists · evening 1 · `handouts#[0].text` — Раздатка «Схема стены» выдаётся игрокам в сцене 2 первого вечера и лежит на столе всю кампанию, а в её тексте прямо сказано, что после вечера 4 Восточной стены не будет и вместо неё встанет Зольная баррикада; там же — «СВ 5 — первая волна не ходит» о финальной битве. Это содержание скрытой правды мастера (падение стены при лю…
- **collection-2026/glass-republic** · plot · evening — · `sessions-2#[1].sc[1].st[4].line` — С вечера 4 у стола на руках лист третий: расписание переворота по часам, список арестов и строка «Ящики из подвала разобрать». До ночи знамён ещё три вечера, а книга предусматривает только одно: показать лист лидеру и получить «+1». Юла, депутат из списка, остаётся раскладывать повестки, канцлер отвечает «Какой подвал?» и пиш…
- **collection-2026/salt-meridian** · plot · evening 8 · `sessions-4#[0].sc[1].readAloud` — Вся цена финала стоит на том, что цепь лежит, только пока рычаг держат руками. Книга запрещает привязать, заклинить и удержать рычаг заклинанием, но противовес по тексту рамки висит на канате, а стол семь вечеров учили, что топор Руси бонусным действием рубит «швартовы, лини, канаты» и даже цепь баржи. Перерубить канат корзин…
- **collection-2026/velvet-ledger** · plot · evening 7 · `sessions-4#[0].sc[1].st[10].line` — В седьмой вечер Дом просто предлагает купить колокольчик, и продажа («строка дара рукой Яна») передаёт Ключ. По правде мира Ключ переходит в том числе «даром из руки хозяина». Тогда весь план Ореста — ложная строка на 26 колоколов, опись, сорок дней подкупа Восс, торги — не нужен: за сорок дней до первого вечера ничего не зна…
- **collection-2026/winter-caravan** · play · evening 8 · `handouts#[8].text` — Числа бега не сходятся с обещанием книги. Пеший идёт по 2 и в Горло входит только с участка 7: ход 1 — 2, ход 2 — 4, ход 3 — 6, ход 4 — 7, ход 5 — 8. Сход без огня на Отроге — в конце хода 5 из Г1 и хода 4 из Г2, огонь даёт один ход. Значит: из Г2 без огня к сходу все, кто шёл на пределе, стоят на 7 и засыпаны — до Горла не у…
- **dark-fantasy-2026/ash-tithe** · layers · evening 7 · `sessions-4#[0].sc[0].st[6].line` — Во втором вечере работники Холодного навеса выходят на свободу почти автоматически (ладонь размягчает кольца без проверки, кольца не закрываются даже при отступлении героев), Тара уходит с ними и дальше появляется как свободная. Но седьмой вечер заново играет ту же сцену: в обеих рамках у поля стоят работники с узлами, Тара в…
- **dark-fantasy-2026/bellwether-hollow** · layers · evening 1 · `sessions-1#[0].sc[1].st[2].line` — В шаге сценария первого вечера Дарья сама рассказывает игрокам, что заговорила с голосом («Я спросила, кто там», «Я спросила его про наставницу»), и то же закреплено в улике «Отклик пустого крыльца» («без ответа на новый вопрос»). Но карточка Дарьи, поле keep соседнего шага той же сцены и заметка вечера 7 требуют, чтобы именн…
- **dark-fantasy-2026/black-sun-forge** · plot · evening 6 · `sessions-3#[1].readAloud` — Сердце описано вслух как металлический диск в два человеческих роста, но финал «Невыкованный груз» требует поднять его на узкие носилки и пронести через сужение Безлучного зева, где не проходит широкий ящик; в восьмом вечере его прячут в боковую нишу для лишнего груза, а в четвёртом финале Вейра одна «несёт готовое оружие» по…
- **dark-fantasy-2026/last-ferryman** · twists · evening 3 · `handouts#[2].text` — Тайна Урса выдана игрокам в раздатке третьего вечера почти дословно. В карточке персонажа сказано, что он это «понял поздно и никому не говорил» и скажет только Ильме на высадке; в шаге сцены — что не скажет никому, кроме неё. А в открытой записи «для всех» он пишет это сам, теми же словами, что и в кульминации вечера 7 («при…
- **dark-fantasy-2026/moth-court** · play · evening 6 · `sessions-3#[1].dmNote` — Сейр и Орт действуют только после конкретного сообщения, а книга прямо запрещает добавлять сопротивление «ради драматичности». Вход не заперт, проверки Сл 10–13 имеют путь без броска, поэтому аккуратная группа забирает все кассеты в вечере 4–5 никем не замеченной. Тогда перенос через Оранжерею не происходит, торга нет, провер…
- **fantasy-2026/basalt-bloom** · twists · evening 4 · `handouts#[3].text` — Если отряд во втором вечере шёл через Зал оттисков, Марев уже тогда сам освобождал край планки, диктовал «Планка стоит — темно. Край освобождён — просвет», показывал черновик со стрелкой к теплу, а игроки получили раздатку, где версия о тепле названа зачёркнутой. В четвёртом вечере тот же Марев начинает со слов «Рисунок — впе…
- **fantasy-2026/mountain-wedding** · twists · evening 1 · `handouts#[0].text` — Раздатка «Дорожка шагов» кладётся перед игроками в первый вечер и лежит всю кампанию, а в её тексте напечатан служебный «журнал свадьбы»: «трещина известна», «выступ сложен», «Ломан знает, откуда он», «собственный шаг предложен (вечер ___)», «походка известна (следы / Эша / колено)», «смеялись над Ломаном или нападали». Это п…
- **fantasy-2026/small-banner** · plot · evening 1 · `clues#[1].statement` — Главная находка кампании не следует из фактов. Витрина стоит на столе, а не встроена в него; по всему тексту её несут отдельно на подносе Кема, а стол в финале поднимают ребром уже пустым («великаны берутся за пустой стол»). Нигде не сказано, почему витрину повернули бы вместе со столом или буфетом (искал «ребром», «набок», «…
- **mixed-ages-2026/silent-frequency** · plot · evening — · `sessions-1#[1].sc[2].st[4].text` — Цель кампании — добиться от Внешнего поста сухих вещей и одного сопровождающего для семерых в доке и четверых у Букв. Но герои всю ночь сами ходят в док, в галерею, на склад и на террасу, Лида сама ходила на склад и обратно, посыльные бегают по залитой лестнице. Нигде не сказано, что делает сопровождающий такого, чего не могу…
- **moon-pearl** · layers · evening — · `handouts#[7].text` — Все относительные даты заморожены на первом городском дне («вчера» = день кражи, «позавчера» = выдача копии), хотя сцены, улики и раздатки, где они стоят, по книге приходятся на второй–пятый день (вечера 3–4 — второй, 5–6 — третий, 7–8 — четвёртый) и вечера 1–7 разрешено играть в любом порядке. Квитанция Доры, найденная на тр…
- **noir-2026/counterfeit-spring** · plot · evening 1 · `handouts#[1].text` — В первой сцене первого вечера игроки получают две раздатки с подписью Сухова и одним номером заказа: ярлык (3 апреля он принял № 17 как вариант Тамары, «авторство Нины не заявляется») и чек (10 апреля он продал № 17 как «единственный оригинал Нины Рябцевой»). Это полное доказательство и виновника, и умысла. Книга же утверждае…
- **noir-2026/counterfeit-spring** · layers · evening 1 · `case#.timeline[9].event` — По скрытой хронологии Раиса задала свой вопрос (в истине мира — «жалоба») до 15 апреля, и в тот же день в прачечную передали адресованный ей экземпляр заявления, где прямо написано, что автор работ — Тамара Ситник, и стоят подписи двух других покупателей. В первом вечере (19 апреля) та же Раиса говорит, что продавца ещё не сп…
- **noir-2026/false-verdict** · play · evening — · `sessions-1#[1].sc[1].check` — Во всех 24 сценах проверка ничего не решает: формула «Без броска… тот же результат» стоит в каждой карточке (46 вхождений в паке), провал означает «прочитать построчно», а любой отказ, утрата или закрытая дверь закрываются дубликатом у Милы. Ни времени, ни срока, ни ресурса, который можно потерять, в книге нет.
- **noir-2026/quiet-exchange** · plot · evening 5 · `sessions-3#[0].sc[0].ch[1]` — Вся угроза второй половины — три пакета, которые вручаются только с согласия адресата. Адресаты — Лидия, Роман и Марта, к пятому вечеру все трое сотрудничают с героями и числятся участниками этого вечера; Марта во второй его сцене прямо говорит, что может отказаться. Книга сама предлагает отказ «уже сейчас» и описывает послед…
- **noir-2026/room-608** · layers · evening 1 · `world#.opening` — Пролог и рамка первой сцены говорят, что второй лист — заявление о посуде («Второй лист короче, всего несколько фраз о посуде»), и на противоречии двух листов построена завязка. В раздатке «Два первоначальных заявления», которую шаг сценария велит показать сразу, второго такого заявления нет: там слова Павла «Я слышал какой-т…
- **noir-2026/seventh-negative** · plot · evening 2 · `clues#[4].statement` — Завязка держится на том, что «несчастный случай на дубле» вот-вот станет единственной версией. Но ещё до первого вечера городское бюро имеет подписанное заключение о намеренном смертельном ударе, знает место (порог коридора, снятый до дубля) и хранит обломок чужой пломбы; врач в 16:18 сама «ушла к телефону звонить в бюро». Кн…
- **noir-2026/strike-fund** · branches · evening — · `world#.endings[2].requires` — Исход «Спасение с чужой подписью» и главное решение книги (принимать ли резерв Глеба) не имеют ни одной сыгранной сцены. Нигде не написано, как подписывают лист, что и когда Глеб кладёт на стол «в день подписи», что делают Тамара и Иосиф с авансами, кто раздаёт конверты в восьмом вечере и как выглядит первый отказ Глеба. То ж…
- **noir-2026/white-ash** · plot · evening — · `world#.pitch` — Завязка, пролог и маршрут отказа говорят, что болезнь пожаром объясняет «официальная сводка». Но единственная сводка в игре — та, которую считала Инга: указание о выборке датировано днём −28, визы — днём −27, то есть она написана за три недели до пожара (день −6) и сообщает «2 из 46», а не «последствие аварии». Версию о пожар…
- **shelf/broken-wheel** · twists · evening 1 · `book#.C[0].pg[2].readAloud` — В одной и той же рамке Савва сидит в зале и перебирает пуговицы, Хедда у окна, Лоренц ходит из угла в угол, Гуннар гасит свечи — и «где-то наверху открыли и закрыли фонарь». По тексту для мастера Савва «уже подал сигнал», то есть вспышка в рамке никем не подана. Рамка даёт виновному алиби на глазах у всего стола.
- **builtin/hollowmere** · plot · evening 1 · `book#.C[0].pg[0].cues[0].details[0].text` — Хронология завязки не сходится. Письмо старосты о колоколе с просьбой о священнике написано месяц назад (так в карточке Агны и в письме о найме: «Он не писал уже месяц»), в Равенфорде о звоне шепчутся «последние недели», а в деревне колокол звонил «три ночи», Маттис пропал на третью, и это было «три дня назад»; слух же говори…
