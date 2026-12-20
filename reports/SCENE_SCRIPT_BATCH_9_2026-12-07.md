# Scene scripts: library batch 9, 2026-12-07

Owner request: `reviews/OWNER_SCENE_SCRIPT_2026-12-06.json` («Весь «Маяк», потом все»), ADR 0110.
Stacked on batch 8 (PR 221).

## What was done

Five books are scripted:

| Book               | Series          | Evenings | Scenes |
| ------------------ | --------------- | -------- | ------ |
| `seventh-negative` | noir-2026       | 8        | 24     |
| `silent-frequency` | mixed-ages-2026 | 8        | 24     |
| `sky-archipelago`  | collection-2026 | 8        | 17     |
| `small-banner`     | fantasy-2026    | 8        | 24     |
| `storm-kitchen`    | fantasy-2026    | 8        | 24     |

Nine same-model writers followed the brief of batch 1: two per book, one for the 17 scenes of
`sky-archipelago`. Four books have people cards without a voice; for each, the first writer wrote
one voice per person before any script, and both writers used it. Every file passed
`steps.py --check`, and the text audit is clean for the whole library.

`sky-archipelago` is a race with many numbers, so its scenes run longer (12–24 steps): every
minute cost, rival baseline and ribbon rule is its own step.

## For the owner

- `storm-kitchen`, evening 8, scene 3: Ун's last line depends on the ending, but the source does not
  say which ending gives which line. The script reads «Пока не знаю…» after «Ужин с незаконченной
  строкой» and «Придём. За один стол» after every other ending; please confirm.
- `storm-kitchen`, evening 1: Илла's honest answer «неподвижное блюдо для меня молчит» is allowed by
  her card on a direct question already in evening 1; the DM may find it early.
- `sky-archipelago`, evening 8: the outcome lines for Дарья and Нери are missing in the source.

## New text and thin places, per book

The notes below come from the writers' reports. "New" lists only what the source did not say.
"Thin" lists places where the source is unclear or contradicts itself; those places were not
changed.

### small-banner ch05-08

- New: voices from the shared voices.json; uncarded «Караульный Бруна» (ch07 s2; wicker breastplate, ladle-spear; reports at the top of his voice); opening topics for Сила (ch05), Тен (ch06), Рем (ch07), Кем (ch08), short lines for Кем (ch07) and Вельда (ch08, only if approached); Сила on wind and crossing the yard gap; Кем on the signals (his weak eyesight for small colour marks kept); Песка on her drawing instead of the stone; Оба on the platform and the old house (her limited time slot kept); Рем separates what he heard from what he measured; Мур «не предсказываю погоду»; Рем «Карточка, которую сдуло…» (ch06 s3); Мур confirms the ceramics (ch08 s1); Вельда «Милые, читайте мне карточку вслух…» (ch08 s3, from Арда's card: she does not see small letters).
- Thin: clues and handouts never named in the scene text, placed where they fit (moth-care ch05 s1, keepsake-sketch ch06 s2, spare-sheet ch06 s3, landing-agreement ch06 s3 and ch07 s3, cargo-card again in ch07 s1 if the cards were lost, threshold-rock ch08 s2); unused: two-doors (ch08), threshold-rock and spare-sheet (ch07); the ch07 rehearsal is on the packing table, not at the real threshold; ch08 the receiver's reply «Опоры на месте…» belongs to whoever receives (direction); ch08 Арда, Брун, Мур and Сила appear only if the alliance was earned; ch05 spotlight pairs («Сея и Яра») name pre-made heroes with no cards.

### storm-kitchen ch05-08

- New: voices from the shared voices.json; uncarded «Старый садовник» (ch05 s1; garden sayings; on the no-repeats rule and turning the shells), «Порывники» as a whistling chorus (ch06 s2), «Громкий порывник» (ch07 s1, «Длиннее! Громче! Фрель, ты что, устал?…»); looks for Ганна under the awnings (ch07 s2) and Овелна at her station (ch08 s1); Тинн on why he writes a question mark (secret kept); Езга on price, samples and whether every guest will like it; Ганна «это обмен, не подарок», «Это я плохо пометила, не вы»; Овелна's arithmetic of 8 and 12 portions (from the reserve clue), «гости сегодня не голодные», «Готово — значит, несём», «Я напомню — и вы не забудьте»; Фрель before his company (his tiredness kept); Тинн on the three cards (ch07 opening); Илла «Посадите меня так, как вы решили» (ch08); Илла and Ору, only if invited, say nothing changes today (ch07).
- Thin: ch05 s2 optional episode «Любители лишних складок» (fold-nibblers) has no text (direction only); ch06 s1 Илла and Ору listed with nothing to say; ch08 s3 Ун's last line depends on the ending, but the source does not say which ending gives which (mapped «Ужин с незаконченной строкой» → «Пока не знаю…», every other ending → «Придём. За один стол» — check); ch08 s3 the ending table copied from the DM note into a step; ch08 s2 the guest who named a prototype in evening 1 is never identified; ch05 s1 handout «Открытая доска кухни» (pantry-card) reused in ch06 s3, though not on ch06's list.

### seventh-negative ch01-04

- New: shared voices.json for all 12 carded people (Лев Ратин never speaks; only colleagues' retellings); uncarded studio courier (ch01; wet, polite, stares at his folder) and a carpenter in the queue (ch01 s2, the source's line about knocking twice on the turnstile); answers — Марина on why the guild chose the heroes and what the family allowed; Григорий «в коридор не заглядывал»; Павел saw only a silhouette; Елена knew Лев, nobody had asked for her record before; Лидия «не знаю, почему умер — я знаю, когда что пришло»; Олег did not work out the exact minute; Раиса on 16:06–16:18 (her card); Дина got the dummy at 16:24, shortened the test by the usual template; Антон «Моя подпись. Остальное — не посреди двора»; ch04 s2 short lines for Раиса (her yard's debts) and Дина (her department penalised for a stopped shoot), from DM-note motives; secrets kept (Марина's copy of the contract extension, Григорий's second key and page copy, Антон saw Лев dead at 16:21, Дина moved the doctor's mark, Раиса issued the dummy knowing Лев was dead).
- Thin: ch03 lists clue body-report, used in no scene (optional in s1: Олег shows his copy if the group did not bring it); ch03 s2 repeats clue costume-seam from ch01 (confirm on the real jackets); ch04 s3 Марина's read-aloud uses «Слева / Справа» for the board's halves (steps say «первое поле / второе поле»); people listed but absent (Вера ch02 s1, s3 and ch04 s3; Лев ch01 s2, ch02 s1–2; Антон ch04 s1, only on film); ch04 s2 «the full original is available from the catalogue» though the seventh negative belongs to ch05 (optional step pointing ahead).

### storm-kitchen ch01-04

- New: shared voices.json for all 8 carded people (Ун speaks in even lines on a board that the DM reads aloud; Ору has no voice at all, answers with board signs the DM translates); opening answers — Овелна (eight days to the meeting; helps if told «назовите задачу и к какому часу»), Езга shows the lower shelf at once when asked for a cheap substitute (card allows), Ганна's prices in labour tokens, Тинн «вопросительный знак — то, чего я не знаю»; Илла's honest «неподвижное блюдо для меня молчит, красиво — и пусто» already in evening 1 on «А вам самой — честно?» (card allows; the DM may find it early) and again in evening 4; Фрель's slow belt answer only when the heroes offer a resting place (card); uncarded shepherd from the south slope (ev2, «Только пишите правду, я ж проверю») and an old shepherd in the garden (ev3); Ун «Сначала проба. Потом слова», Илла «Я готова! То есть… готовьте» (ev4 opening).
- Thin: ev4 s3 Илла and Ун listed, but the frame does not bring them in and the show works without them («Если гости пришли на террасу», look written); ev1 Овелна's «вся долина понемногу» on who laid the table seventeen years ago widens the source (it was Тинн; his confession stays in ev4); extra encounters «Бумажные щёлкуны» (ev2) and «Узлы игривого порыва» (ev3) are games, not fights; pre-made heroes Мира (ev1 note) and Тим (ev2) have no cards.

### small-banner ch01-04

- New: shared voices.json for all 10 carded people; looks from cards for Арда (ch01 opening), Вельда (ch01 s3), Кем (ch04 s2); uncarded «Пожилая мастерица» (ch02; speaks through the needle in her teeth, adds an old saying of the terraces; small, thin, apron full of pins, grey hair tied with a scrap of cloth); Арда «скажут — Арда не справилась»; Тен «красивая вещь, которую может нести только её автор, — это не груз, это экзамен»; Брун «Арда сказала бы: Брун сдался Тену» (ch03 s3, card allows); Рем separates checked from heard (Оба's yard platform only as hearsay); Вельда gives the eighth day after morning tea; Кем on how he will carry the table and the cupboard; bridges «Пусть теперь скажет пустая», «Покажите мне ваши знаки оттуда, откуда я буду нести»; secrets kept (Арда's fear of visible seams, Тен's old cart, Брун's removable spire until ch03 s3, Кем's colour trouble until ch04 s3, Вельда's belief about «нежное»).
- Thin: ch04 note calls the paper-pinchers fight optional and replacing part of s1, but ch04 has no encounter (no fight-card pointer; Рем's copy line carries the scene); ch03 opening read-aloud has no line for Тен; ch01 lists Кем, who appears only in a fallback; ch04 handout «Порядок выноса Вельды и Кема» has no stated moment (s1, after the plan); ch02 read-aloud says «мастер», the text «мастерица» (same person).

### seventh-negative ch05-08

- New: voices from the shared voices.json; Илья on why rings come off, can we watch now, can 7 in the catalogue («технический брак: блик у края», «узнаем вместе»; he has not watched it, kept), why a segment is cut, what if a copy is destroyed; Олег on what he records (visible, and separately not visible), the limits of his report (card); Вера «Кому не заплатят первому?», «Почему без подписи?», the chipped seal and the key (separates her office from the corridor, as her reveal allows), «Постою… по приглашению, а не по вызову», «Подпись моя. Распоряжение служебное»; Марина on the fund (three temporary jobs, no more), a promise only with «кто отвечает и чем», conditions before names, «С чего начнём?»; Григорий's look (ch06) and «пропустите?» — not without the department, come with a bureau representative; Лидия «Время и текст дам. Лицо — нет»; Раиса shows her invoice only if each signature is taken separately; Павел asks the final text to say he heard the general signal and no answer from the tower (card); Дина «Пусть сначала все разойдутся»; optional fights «Пропуск под ладонью» (ch07) and «Незаконченная команда» (ch08); ch08 s1 one clue step for each of 8 evidence items across three proof routes.
- Thin: ch05 s2 Дина and Олег named with no look; ch05 s3 Дина speaks even if she left before the viewing (Марина passes on her words); ch06 s3 requests on the board are quoted as spoken lines, unclear who is in the room; ch06 s2 Антон and Раиса listed but only mentioned; ch07 s1 «Если после пятой встречи Дина отказалась приходить лично» — evening 5 has no such refusal, only her possible exit; ch08 Елена, Павел, Григорий listed with nothing to do; ch08 s3 the epilogue names the pre-made heroes directly (Ника, Тимур, Софья, Яна, Аркадий, Мила, Денис, Эстер).

### silent-frequency ch01-04

- New: shared voices.json for all 10 carded people; uncarded messenger boy (ch01 s1) and «Люди Марка» (ch04; paid for hauling, not talking; did not read the tag, wait only if Ровен says so); Тим wants to know «где кончается моё»; Юрий: 14 kits and no light capsules, in ch03 never got a crate and signed nothing; Лида on air asks for dry things, light and a person to agree with (only her own name allowed), on Сев, on the Медная терраса only if asked about a fallback place (card), «ящик у нас» if delivered (ch04); Марк deflects with «подписано», names Олег as his representative when asked whom he saw take the crate (reveal); Ада «не моя строка» (ch02, optional); Роза's opening lines (papers can be read without buying or shouting); Олег quotes his receipt and says the Канатная лестница was flooded; bridges that work for either form the table chose; secrets kept (Марк's motive and handwriting until evening 6, Юрий's postponing note until evening 4).
- Thin: ch02 handout h-request-sheet never mentioned (optional in s3); ch03 clues lida-handoff and cinema-copy with no clear moment (optional); ch04 s2 Юрий «shows his note», but clue cinema-delay and its handout are not in ch04's lists (text only); ch04 s2 Марк present with no line (optional short line added); whether Юрий (ch01), Ада (ch02), Лида (ch03) meet in person is open (look only if in person); ch02 Сев promises to wait in the gallery while ch05 has the group at the Буквы (ch05's note allows both).

### silent-frequency ch05-08

- New: voices from the shared voices.json (repeated on the next appearance where earlier steps are all conditional); uncarded sign-workshop volunteer at the Copper terrace and an old man with a radio in the Glass arcade; looks from cards for Нора (ch06) and Сев (ch05, only if the meeting was arranged in evening 2); Сев on why the four left («стало холодно»); Ада «листы в папке» on why Марк wants her, says Олег took the box (reveal), why she kept silent; Марк dodges «why before dawn» (motive kept), says why he came (ch08); Тим on why the rehearsal matters; Эльза on the four, the box and the escort; Лида «only our own»; Нора's opening jab (ch06); Юрий «not sent yet» (ch08); handout h-request-sheet placed in ch05 s3, ch07 s2, ch08 s1 (listed, never mentioned).
- Thin: ch05 s1 runs two branches (no contact / meeting arranged in evening 2); ch05 s2 «Если четверо остались в галерее» vs. s1, where only Сев stays; ch05 s3 read-aloud puts the tape by the record player (looks like the gallery) while the scene follows the Copper terrace; ch06 s1 Юрий may have signed «устав от упрёков из-за приписки» (tied to his evening 4 option); ch08 s2 Юрий speaks but is not in the evening's people list; optional fights «Камеру можно опустить» (ch05) and «Оригинал остаётся у Ады» (ch06).

### sky-archipelago ch01-08

- One writer for the whole book (17 scenes). Scripts are longer (12–24 steps): every minute cost, rival baseline, ribbon rule and per-pair episode of this race is its own step.
- New: answers from the cards — Веста (who she is, start time, why the eighth place), Тобел (why two bells, where protests go; secrets kept), Галт «Сорок лет… колокол на старте был один на всех», Тиса on rule nine, Сарош «Секрет среза в том, что он секрет», Орин «Кого не видел, того не назову», Дарья on why she ignores the arrow, Наим on Гедда's race and the shoal, Фея on the hour of the inspection, Гедда on the gate gust; short lines (Галт over his copper and Сарош collecting bets, Дарья brakes at the arch exit, Наим points to the dark reflection, Сельва calls the north-north-east route, Тобел on the protest forms, Тиса «я на втором», Нери will go high tomorrow); uncarded «Налётчики с ялика» (ch04 s2); looks from cards for Тиса, Сельва, Сарош.
- Thin: «справа» for the gate gust (ch07, ch08) and Дарья's position became «с правой руки», «чуть правее»; ch06 Сарош gives his promer «для внешнего обода», yet his price is letting «Моль» into the tunnel first (kept); ch08 outcome lines for Дарья and Нери missing («по одной реплике — по исходу»); clue two-start-orders (ch01) and handout «Расчёт награды» (ch04–07) surface in several places; the ch07 rigging episode is Сл 13 while the other episodes are Сл 12 (kept).
