# Scene scripts: library batch 1, 2026-12-06

Owner request: `reviews/OWNER_SCENE_SCRIPT_2026-12-06.json` («Весь «Маяк», потом все»), ADR 0110.
Format and the lighthouse: PRs 211 and 212; this batch is stacked on them.

## What was done

Four books are scripted, each with 8 openings and 24 scenes:

| Book            | Series            |
| --------------- | ----------------- |
| `absent-voters` | noir-2026         |
| `ash-testament` | collection-2026   |
| `ash-tithe`     | dark-fantasy-2026 |
| `basalt-bloom`  | fantasy-2026      |

Two same-model writers worked on each book, one for evenings 1–4 and one for 5–8. They followed
the brief that produced the lighthouse and wrote from the scenes' own text, the people's cards
(`knows`, `reveal`, `keep`), the clues, the handouts and `encounters.json`. Every file passed
`steps.py --check`. The scripts were written with `scripts/campaign-text/steps.py`, and the text
audit is clean for the whole library.

## New text the owner should read

Everything a scene's text already said was carried over. New are only answers to likely
questions, short bridges between scenes, and the look and voice of people without a card.

- **Voices.** The cards of `absent-voters` and `ash-tithe` have no `voice`, so each carded person
  got a short voice at their first entrance. Carded people missing from a scene's read-aloud got a
  look taken from their card.
- **`absent-voters`.**
  - Nell explains «отложили допуск, а не отказали».
  - Dina: «Отдала и не спросила. Вот этого мне и стыдно» (her secret, opened together with the
    signature check her card allows).
  - Kram's personal offers to the pre-made heroes Ira Voss and Rem Dorn (the source gives only
    their content).
  - The man in the wet cap, the messenger from the House of Assembly, the teahouse owner and the
    steward got a look and a voice.
  - The time costs of the morning (evening 7) and the day's schedule (evening 8) moved from the
    DM note into steps marked «Для себя».
- **`ash-testament`.**
  - The morning mast reading is a step with the handout «Мачты Пепельной Межи»: in the opening on
    evenings 2–4 and 7, in scene 1 on evenings 5, 6 and 8.
  - Efim's combat rules from the evening note sit in evening 1, scene 2.
  - Ruma has a full «Только если разрыв 0» entrance in evening 4.
  - The patrol leader, the ferry toll-man («Чей надо. Буквы видишь? Вот и читай»), the guard's
    courier, the carter and the mercenaries' leader are new voices.
  - Efim's lines to check: «Гон. Две мачты. Сегодня колонна идёт быстрее нас» (evening 2) and
    «Доски. Привычка. Что можно сосчитать, то я считаю» (evening 3).
- **`ash-tithe`.**
  - The collector: «Требование повторяется», «Расчёт не предусмотрен».
  - The cooper: «Давно никто не спрашивал, кто я».
  - Verál: «слухи быстрее доспехов».
  - The field guard: «Граница — для ног, не для глаз».
  - The handout «Слова сборщика» is a step right after the collector reads his list (the scene
    text never shows it).
- **`basalt-bloom`.**
  - Sava, Berta and Tima reveal their secrets only on the exact question their cards name.
  - Marev shows his early draft in evening 2 (his card allows it, although the clue «Тёплая
    сторона» is listed for evening 4).
  - The optional fight «Крылья вокруг фонаря» became an «Только если…» step in evening 3, from
    `encounters.json`.
  - Laria's «Слева вода, справа нити…» became «В одном проходе вода, в другом нити…».

## Where the source is thin (for the owner, not changed)

- **`absent-voters`.**
  - Evening 2, scene 2 assumes the heroes took the cover extract from Nell in evening 1.
  - Evening 3 is timed 20:30–22:00, but the messenger arrives at eight. A step covers the case
    where the workshop is the first stop.
  - Evening 5: the clue «Порядок спорной передачи» describes the polling-station table, but the
    scene is in the checking room. Only the handout «Три разных решения» is given.
- **`ash-testament`.**
  - Directions disagree. Evening 1 drags Efim east and leads the party west, while the flag and
    the guard sit on the other sides later.
  - Evening 6: the night's column figures add up only with the +1 for a grove fight or for
    letting Efim go.
  - Evening 6: the letter «Письмо Румы Ефиму» is handed out in scene 3, because Efim hides it
    in scene 1.
  - Evening 7: the clue «Подписи на листе № 14» is listed but not in any scene. It is an
    optional step.
  - Evening 7: the DM note refers to «Жезл в пепле».
- **`ash-tithe`.**
  - Evening 2, scene 3 does not say where Aksinya is.
  - Evening 4 does not say how Radom reached Melovitsy.
  - Evening 4: the clue «Чашка гостевого жара» is listed but used nowhere.
  - Evening 4: «Сведение» is named without explanation.
  - Evening 5: it is unclear who tries to take people by force.
  - Evenings 6–7: Tara's lines are conditional on her coming.
  - Evening 7: the line «Проход держим…» belongs to two people and was given to Sava.
- **`basalt-bloom`.**
  - Berta's card says she has not checked why the crack went dark, yet evening 6 has her say
    «Теперь я знаю почему».
  - Laria's secret opens on her own in evening 4, while her card expects a question. It became a
    question topic.
  - Evening 3, scene 3: «Если раньше оплачено два переноса» is ambiguous.
  - The «видимое предупреждение» before the evening 3 fight is not described.
- **Every book.** Spotlight hints for single heroes stay in the scene's notes, not as steps, as
  in the lighthouse.
