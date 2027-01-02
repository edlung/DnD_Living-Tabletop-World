# Campaign text standard (D&D 5e, Russian)

Owner request 2026-11-23: every campaign's texts are adapted to D&D, follow good adventure-writing
practice so the DM reads and runs them easily and nothing gets in the players' way, and stories,
dialogue and narration are not short — players want good stories, facts and lore to get into the
world. Texts are written by the session model itself, not through an API. Checked by
`python3 -B scripts/campaign-text/audit.py`; mechanical terms are fixed by
`python3 -B scripts/campaign-text/fix_terms.py`. The second round of the same request (a read-aloud
for every scene, the reading of every evening as the DM, the DM's pocket) is §5–8.

## 1. Rules language

Rules words follow the app's glossary `packages/rules/src/srd/ru/terms.json` (SRD 5.2):

| Write                                 | Not                               |
| ------------------------------------- | --------------------------------- |
| `Мудрость (Внимательность) Сл 12`     | `СЛ 12`, `DC 12`, `Восприятие`    |
| `Интеллект (Анализ)`                  | `Расследование` as the skill      |
| `Уход за животными`, `Магия` (Arcana) | `Обращение с животными`, `Аркана` |
| `КД 13`, `12 хитов`, `1к8 + 2`        | `КБ 13`, `12 HP`, `1d8 + 2`       |
| `спасбросок Ловкости Сл 13`           | `спас-бросок`                     |
| `НИП` or the person's name            | `NPC`                             |
| `вечер 2`                             | `в. 2`                            |
| `мастер` (the DM)                     | `ведущий` as the DM, `ДМ`, `DM`   |

Dice are written as the table writes them on its buttons and in its journal — `1к6 + 3`, `к20`
(owner request 2026-12-10; the audit's `dice-latin`). A step that sends the DM to a fight names
the page and the button its card carries: «карточка боя — на странице «Стол», с кнопкой «Начать
бой»» (`fight-card-page`); `scripts/campaign-text/table_words.py` carries both into every copy.

The DM is «мастер», as on the table's own pages (owner request 2026-12-09). «Ведущий» stays where
it is someone of the story — a walker leading a mountain, a mule's driver, a host — or a
participle; `scripts/campaign-text/dm_word.py` lists those places, and the audit refuses the word
anywhere else (`dm-word`).

A check line names the ability and skill, the difficulty, what success gives, what failure costs,
and a no-roll path; the book reads it as fields (`scripts/campaign-library/book/check-line.ts`).
Conditions use the glossary names (`Схвачен`, `Сбит с ног`, `Испуган`…). Once a scene has a throw among its steps, the table's
page does not show this line (2026-12-26): every condition of the throw, what success gives and what failure costs stand in
the roll's step itself, and no step says «на карточке проверки».

## 2. What the DM reads

- Lead with the situation: where, who is present, what they want, what happens if nobody acts.
- No internal keys (`station-map`, `march-sheet`) in prose: name the handout, clue, place or
  person as the DM will say it — раздатка «Мачты Пепельной Межи», улика «Маршевый порядок».
- Numbers carry units (минуты, клетки, футы, хиты); no private shorthand.
- Secrets stay in DM fields (`truth`, `secret`, `dmNote`, `unlock`) and never in player text.

## 3. What the players hear (boxed text)

`opening`, `readAloud` (the evening's and each scene's), `ending`, location `description`, clue
`appearance`, handout `text`.

- Present tense; «вы» only for what the heroes perceive. Never decide what the heroes feel, think,
  say or do. No dice, difficulty, hit points, rounds or squares.
- Two or three senses, concrete facts: what the place is, who lives there, what happened here
  before, what people say about it. A player who listens learns something true about the world.
- End on an open situation — someone speaks, something moves, a choice is in front of them.
- Original prose per campaign in its own voice and genre; no secrets the heroes cannot know yet.
- No direction to the DM inside a text the table's book frames as read aloud — the `opening` and
  the evening's and each scene's `readAloud` («Прочтите вслух»): «Попросите…», «Спросите…»,
  «Запишите…», «игроки» belong to the DM's text of the scene (`play`, `dmNote`). The audit refuses
  them (`read-aloud-direction`). The table's book draws the evening's `ending` in the same frame, so
  a new or reworked book keeps it free of them too: the DM's round for the table stands in the
  evening's last step («Прочтите конец вечера.», then «После чтения, уже не вслух: …»; §6.8 limits it).
- A fight's card shows `trigger`, `objective`, `peaceful`, `tactics`, `terrain` («Поле») and `scaling`
  («Сколько вас»). The last two are a DM's note of up to about 350 signs each: what lies where and what
  it does; what changes with the number of heroes. No hit points, armour, blows or lists of the number
  of foes: the app counts and shows them (ADR 0104, ADR 0127), a threshold is a share («половина хитов»).
  `scripts/table-packs/fight-card.test.ts` refuses such numbers.

Length targets (Russian words), so the story is not cut short and still reads aloud in one breath:

| Field                                                                           | Target  | Minimum |
| ------------------------------------------------------------------------------- | ------- | ------: |
| campaign `opening`                                                              | 220–360 |     200 |
| session `readAloud`                                                             | 120–230 |     110 |
| scene `readAloud` (§5; refused under 50 or over 130)                            | 60–120  |      50 |
| session `ending`                                                                | 50–120  |      45 |
| location `description`                                                          | 35–90   |      30 |
| clue `appearance`                                                               | 20–55   |      18 |
| handout `text` (a document)                                                     | 70–260  |      60 |
| NPC `voice` (where the series has it; ≤ 200 characters, it is the NPC's manner) | 14–28   |      12 |
| scene `play`                                                                    | 110–260 |     100 |

Each scene's `play` gives NPCs real lines in «…»: their manner, a fact about the place or its past,
a rumour or a piece of local lore the heroes can ask about — the dialogue is how players learn the
world. A rules card handout may be shorter than 60 words.

## 4. Rewriting a campaign

1. Read the campaign's `README.md` and `AGENTS.md` (age band, which numbers are tied to models),
   then `python3 -B scripts/campaign-text/dump.py <series>/<slug>` (or `--part sessions` etc.).
   Every line is an address: `sessions-1.json#[0].scenes[1].play`.
2. Write a patch file `{address: new text}` and run
   `python3 -B scripts/campaign-text/spread.py <series>/<slug> <patch.json>` (`--check` first: it
   validates and writes nothing). It runs `apply.py` on the sources and then carries each new text
   into every copy of the old one. `apply.py` refuses rules
   shorthand, internal keys and rules words in player text; it warns when a person's name, a
   «title» or a number of the old text is gone, or a text is below the minimum. Fix the text, or
   pass `--force` only when the warning is intended (a rules-card handout, a deliberate rewording).
3. Keep the story exactly: who knows what, what each clue proves, the numbers, DCs, choices,
   consequences, encounter names, handout titles. Rewrite the wording, add sensory detail, history,
   local customs, rumours and NPC speech that fit `truth` without revealing it early. New colour
   (a neighbour, a song, an old saying) is welcome; new keys, mechanics or plot facts are not.
4. Keep `check`, `choices`, `failForward` and `consequences` as they are unless they break §1–2.
5. Since offline Stage 1270 no builder regenerates a campaign: the table reads the DM book
   (`fixtures/campaign-library/<id>/book.json`) and the party-size editions, which hold copies of
   the source texts. `spread.py` changes them in place and refreshes the package and book digests;
   read its report — a text it names NOT CARRIED stands in some copy in another shape (a check
   line kept as fields) and is changed there by hand. Then run
   `python3 -B scripts/campaign-text/audit.py <slug>` and `pnpm exec vitest run scripts/table-packs`.

Reference rewrite: `dark-fantasy-2026/ash-tithe`, evening 1 (`sessions-1.json#[0]`).

Kept short or laid out on purpose (a form, a chart, a picture-card caption, a battle setup read as
rules): listed with the reason in `scripts/campaign-text/exceptions.json`, which the audit honours.

## 5. A read-aloud for every scene

Owner request 2026-11-23, second round: the DM always has something to read when a scene begins.
Every scene object has `readAloud`, placed before its `play`: what the heroes see, hear and smell
as the scene opens, who is there, one concrete fact or detail of the place, and an open moment
at the end (someone turns, speaks, something moves). §3 applies: present tense, «вы» only for
what the heroes perceive, no decision for them, no rules words, no secret before the story
reveals it.

- It fits every branch that can lead into the scene. A state that depends on earlier choices (who
  came along, whether a fight happened, what was paid) is left out or phrased so it holds either
  way; a scene whose place depends on the party's choice describes the person or the thing, not
  the room.
- Scene 1 follows the evening's `readAloud` directly: it continues from there and repeats none of
  its words (no five-word sequence in common; the tools refuse an echo).
- No eight-word sequence repeats between scene read-alouds of one campaign, and no two-word
  opening starts more than three of them.
- It is the book's first passage of the scene page (quoted, to be read aloud) and the HTML
  session page's read-aloud box. It never goes into a CampaignPackage: the largest variant is
  near the server's package limit, and the package's situation already carries the scene's play.

## 6. Reading an evening as the DM who runs it tonight

Read every evening as the DM who runs it tonight for a noisy table, and fix what fails:

1. The first minute of each scene: the DM can read or say something at once.
2. The three questions players ask there — «кто это?», «что здесь случилось?», «куда это
   ведёт?» — have answers in the text (the play, an NPC's `knows`, `public` or `voice`, a clue,
   a place). A missing answer becomes an NPC line or a short note for the DM.
3. Each scene says what changes if the heroes act and if they do not.
4. DM prose is warm, clear and imperative: «Отметьте, кто открыл дверь» rather than «Зафиксируйте
   принятую помощь и отказ, не оценивая их».
5. Names, times, places, who knows what and the terms of the campaign's own tracks agree across
   evenings.
6. Each ending leaves a hook for the next evening.
7. Every hero gets a spotlight.
8. Formulas vary inside a campaign. The audit refuses: «Спросите/Попросите каждого…» in more than
   a third of the endings; «пахнет» in more than 40% of the read-alouds, or more than two of them
   starting with «Пахнет»; one two-word opening for three or more endings.

The plot, keys, numbers, DCs, `check`, `choices`, `failForward`, `consequences`, `truth`, `secret`
and encounter blocks stay exactly. Added facts are colour only: no new clue, solution or mechanic.
The reader of a campaign is not the writer of its scene read-alouds.

## 7. The DM's pocket

Every campaign has `source/pocket.json`, the DM's material for improvising: what people say,
places off the main road and passers-by. The two built-in adventures keep theirs beside their pages
(`scripts/adventures/books/ravenford-pocket.json`, `hollowmere-pocket.json`). The book shows it to
the DM only; it is never in a package, a player export or the players' page.

| List      | Items | Each item                                                                                                                                    |
| --------- | ----: | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `rumours` |  8–12 | `text` — how a local tells it, in «…»; `truth` — `true`, `false` or `partial`; `note` — for the DM only: what is behind it or where it leads |
| `places`  |   5–6 | `name`; `text` — 35–80 words, read aloud or retold                                                                                           |
| `people`  |   5–6 | `name`, `look`, `line` — a typical phrase in «…», `knows` — one small thing they can tell                                                    |

- Consistent with `world.json` `truth` and the cast; at least one rumour of each kind.
- A false rumour is harmless: it leads to no dead end, and in a mystery it never names an
  innocent person of the cast as the culprit. A true one may point at what the story already
  holds; it never gives a new clue, solution or mechanic.
- Passers-by and places are new and minor: not a person of the cast, not a place of the world.
  No new keys; age band and boundaries of the campaign apply.

`python3 -B scripts/campaign-text/pocket.py <campaign> <draft.json>` checks a draft and writes it.

## 8. Originality across campaigns

No twelve-word sequence of narrative prose (read-alouds, play, endings, descriptions, handouts,
the pocket) is shared by two campaigns; the audit reports it as `cross-campaign-12-words`.

Reference for §5 and §7: `dark-fantasy-2026/ash-tithe`, the scenes of evening 1 and its
`source/pocket.json`.

## 9. The rehearsed routes

`source/table-routes.json` holds the turns beside a book's main road, shown to the DM in closed
notes (`apps/table/src/dm/forks.ts`): the refusal on the first evening, the early discovery on the
ending of its evening, the lost fight beside its encounter, the decision on the last evening, and
a rehearsed choice and result per evening («Мелочь на обратный путь» on its ending). Every statement names only people, places, things,
times and consequences the book has. The discovery stands on an evening by which all its clues are
found; the lost fight on its encounter's evening; a follow-up place is a place of the book. The
audit checks the references; `scripts/campaign-text/routes.py` sets them, `spread.py` the prose.

## 10. The heroes' paths

`assets/table-editions/growth.json` (ADR 0114) gives every hero two paths and every two heroes of a
book a pact. A path is one of two honest answers to what troubles this hero; both are good ways to
live, and each takes something away. «Маяк Между Ветрами» has the sample. Heroes no book knows have theirs in the client
(ADR 0123, `apps/table/src/growth/tales.ts`, `given-words.ts`), by the same rules; a new title is checked against those too
(`scripts/table-packs/strangers.test.ts`).

| Field                            | Who reads it | What it is                                                                                                                                  |
| -------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `deed`                           | player       | a choice that costs something and can be made in a dozen different scenes; no place, no person, no number                                   |
| `title`, `skill`                 | player       | who the hero becomes; the technique's name — things and acts («Пробный пролёт»), never «Сила дружбы»                                        |
| `effect`                         | player       | the technique, once an adventure: **the price → what it gives → where it ends**, all of it visible at the table                             |
| `gift`, `echo`                   | player       | to whom the experience goes on, as a question; a small thing the hero may ask or do from now on, useful in the last scene and the next book |
| `ask`, `trial`, `effect`         | both players | the word two heroes give, taken from what these two would argue about; a question about the moment it was hard; what neither could do alone |
| `mended`                         | both players | how a broken word was put right, and another move, not a worse one                                                                          |
| `beginning`, `threads`           | DM           | a small scene of the hero's own life with one thing that comes back changed in each continuation; the third asks for the epilogue           |
| `deedAt`, `skillAt`, pact's `at` | DM           | in a scene of this book: the person or the thing of the scene, what to offer, what to ask — not the scene retold                            |

- The player is addressed as on the hero's page («ты» or «вы»), a pact and the DM always as «вы».
- A player's text names no person, place, coming scene or secret of the story, and no other hero:
  anyone may be absent. The DM's text calls its hero by the first name and nobody else's.
- No technique wins a fight, names a culprit, skips a scene, heals, pays, forces a person or adds
  to a roll, and none leans on a class: the class can be changed at the table.
- No rules words and numbers («проверка», «бросок», «сцена», «мастер» are fine), no general words
  («гармония», «потенциал», «не просто…, а…»); the book's age band and boundaries apply.
- A deed is offered in the first two thirds of the book, at two scenes a path, the two paths of a
  hero at different ones; a technique never before its deed; techniques and joint moves at least
  once in the second half; no more than five prompts of a kind in one scene.
- A prompt holds however the earlier scenes ended: it does not lean on a person who may be gone, and
  two prompts of one scene do not use up the same moment. A move that is paid for in the next scene
  is not offered in the last one. A move with a clear price may replace one check — the prompt then
  says so — and never the conditions the book's ending hangs on.
- A title — of a path, a technique, a joint move — is given once in the library, and no book repeats
  a move in other words; a turn of four words stands in four texts of a book at most, no nine words
  are shared by two books.

The lengths are `GROWTH_LIMITS` in `scripts/table-packs/growth.ts`; `python3 -B
scripts/campaign-text/growth.py <book>` checks the texts, and the audit checks every book.

## 11. One story in every layer

A book is told several times: the prose of a scene, its script steps, the handouts, the heroes'
table sheets, the DM book and the packages the table reads. The review of 2026-12-21
(`reports/CAMPAIGN_LIBRARY_REVIEW_2026-12-21.md`) found pairs of them that disagreed; the audit
holds each pair (`scripts/campaign-text/layers.py`), and hosted CI runs the audit.

- A source text and its copies are the same words (`copy-drift`): the story's files in the DM
  book, the world's files in every package. Change a text with `spread.py`, never in one place.
- A hero's card names no class other than the one on the hero's table sheet (`hero-class-word`;
  ADR 0113 — the sheet is the class). A crew role or a trade that shares a class's word is an
  exception with its reason.
- Every difficulty on a scene's check card stands in the scene's steps (`check-dc-script`). The
  steps may offer more rolls than the card.
- The script asks for the roll before the first step that hangs on its result
  (`outcome-before-roll`), and the scene's decision comes after it. A check that decides something
  usually has to move up: `steps.py` replaces a scene's script whole.
- The master reads the steps as they stand, one press after another: what the others do meanwhile («Остальным, пока один читает
  следы: …») stands before the roll it goes with, a warning before the thing it warns of, a handout before the talk about it.
- Every clue and every handout is referred to somewhere in the book (`clue-unused`,
  `handout-unused`).
- A step that tells the master to give a handout carries it (`handout`), or its page has no text and no buttons of the sheet
  (`handout-no-button`); a roll's page is the check's, so what a success gives is the next step. Every clue and every handout is given by some step (`prop-no-step`).
- A handout is not given earlier than its `unlock` says (`handout-before-unlock`), and a thing
  played on more than one evening is not named «вчерашний» or «завтрашний» (`title-relative-day`).
- The number of scene checks that offer a way «без броска» is recorded per book in
  `scripts/campaign-text/free-checks.json` and may only fall (`free-check-added`): a new check
  costs something, and a rewritten one gains a price. When a book's number falls, write it into
  the file (`free-check-baseline`).
- Beside its steps a scene's prose (`play`, the DM book's `text`) is never on the master's page: only the search reads it. Whoever
  enters, whatever a later step uses, an answer, a rule, a price, why there is a roll at all — stands in the steps, and no step sends
  the master to «проза сцены» (`step-points-at-prose`; `reports/SCENE_TEXT_IN_STEPS_2026-12-29.md`).

A campaign with a clock, counters or an ending that is counted has one **master sheet**: an entry of
`table-guide.json` whose title begins with «Лист мастера». The table shows it under «Начало» and on
every evening's opening. Its text is short sections, one a line, each beginning with its name
(«Часы. …», «Ходы противника. …», «Что отмечать по вечерам. …», «Пример финала. …», «Короткий
прогон. …» — which evenings a table with less time may skip and what to tell instead). A threshold
stands there and in the scene that uses it, nowhere else.

Every sheet says what stands behind the story, in one short paragraph the page «Вся правда» begins with: «Правда. …» (or «Тайна. …»,
«Коротко. …», the law of the place; `truthOf` in `apps/table/src/dm/master-sheet.ts`), who did it, why, and how it hangs together, in the book's
voice and with no fact the book does not have. `scripts/table-packs/truth.test.ts` holds it for every book of the shelf.

What the real table needs tonight — matches, strips of paper, cards of doors, a sheet for a list — stands in the evening's `dmNote` as one
sentence «Приготовьте: ….», things with their number; the page «Что понадобится сегодня» shows it (`thingsFor` in
`apps/table/src/dm/evening-extras.ts`; a book of one evening may say «ПОД РУКОЙ. …» on its sheet). Dice, handouts and people are not repeated there.

The master opens any entry of `table-guide.json` over any page of an evening: the evening's own first, then the master sheet,
then those of other evenings. What stands before the first `:`, `;` or `,` of a title is the sheet's name in that list («Пир: пять
вспышек…» is «Пир»), so names of one book differ and are short. The table sets the lines itself: a section's name with its full
stop or a run of capitals at the head of a line is bold, a line of capitals or of a few words without a stop is a heading, `[ ]`
(or `☐`) is a box the master ticks, three or more lines cut into the same number of cells by a bar
with a space on each side are a table. A table has three cells a line at least, and its first line names the columns; two tables
never follow each other without a line between them. Two columns are written as lines: «Ванда. Ведёт Савелия» (`sheet-table`).

Not checked by a rule, read by a person: whether a handout's text tells what the table learns only
later, and a «вчера» inside a letter or a form — most of these are the story's own documents.
