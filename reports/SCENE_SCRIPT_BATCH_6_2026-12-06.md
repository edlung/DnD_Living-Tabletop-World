# Scene scripts: library batch 6, 2026-12-06

Owner request: `reviews/OWNER_SCENE_SCRIPT_2026-12-06.json` («Весь «Маяк», потом все»), ADR 0110.
Stacked on batch 5 (PR 217).

## What was done

Five books are scripted:

| Book               | Series            | Evenings | Scenes |
| ------------------ | ----------------- | -------- | ------ |
| `last-round`       | noir-2026         | 8        | 24     |
| `marrow-crown`     | dark-fantasy-2026 | 8        | 32     |
| `moon-pearl`       | (own folder)      | 12       | 36     |
| `moth-court`       | dark-fantasy-2026 | 8        | 24     |
| `mountain-wedding` | fantasy-2026      | 8        | 16     |

Eleven same-model writers followed the brief of batch 1: two per book, three for the twelve
evenings of `moon-pearl`. Every file passed `steps.py --check`, and the text audit is clean for the
whole library. One bridge in `moth-court` said «на вечернюю проверку» (a guard's check at the gate),
which the audit reads as game mechanics in read-aloud text; it now says «на вечерний досмотр».

`marrow-crown` is one of the two books the journeys and CI packs use, so the full table journey
suite ran for this batch.

`mountain-wedding` has two dense scenes per evening (16–28 steps): its scenes carry the giant's
step phases, five tasks to choose from and the outcome table, and nothing was dropped.

## New text and thin places, per book

The notes below come from the writers' reports. "New" lists only what the source did not say.
"Thin" lists places where the source is unclear or contradicts itself; those places were not
changed. Where a step had to avoid «справа/слева», the read-aloud of the same scene still has it.

### moon-pearl ch09-12

- New: Эльма's opening answers; Нора «Отдышись, хозяйка. Вода подождёт, а курьер — нет»; bun seller's look and voice; Тимоха (note by the warehouse, never opened the box, saving for a boat; fear of water in keep); uncarded keeper (ev10, whistle, kindly grumbling) «лестница или подъёмник»; Пинна «Никто… так я делал всегда» on who checked lot 7 (reveal); uncarded steward «Крабы. Лот — на склад»; Люсьен on «Зачем?» from his goal; Бубо «Занят. Сортирую. Очень важное»; Люсьен on the pier «без сюртука, кажется ниже ростом».
- Thin: ev11 Люсьен's voice from the pipe — live or a recording?; ev11 Пинна's «Ящик запечатывал не я» conflicts with his card (he took in lot 7 himself); ev10 handout «Когда хочется передохнуть» never mentioned (optional step); ev11 handout «Лот № 7 перенесён» used nowhere (skipped); ev11 clues «Приёмная книга лота» and «Карточка осмотра основания» listed but unmentioned (optional); ev12 questions to Торен, Лея, Амалия unconditional, to Эмиль «если за столом» (all made conditional); ev11 «старшинство итогов» is an outcome ladder, not one check.

### moon-pearl ch05-08

- New: hosts' talks in openings (Остин, Дора, Ур, stair keeper; Нора in ch08 only if invited); uncarded bread seller (ch05, «heard him around four»), Дора's silent apprentice (ch06), stair keeper and two Nautilus loaders (ch08); Остин on the empty-hall applause and the trial cylinder from six months ago; Ур on why the archive never corrected the museum (card secret at its allowed point); Бубо's three tubes of drawings ordered by Ур the day before yesterday; Нора held the horn at the rehearsal.
- Thin: ch05 «Торен» for the curtain call has no card (taken as a player's hero, left out); ch05 «старый рабочий сцены» has no card or lines (bare mention); ch07 scene 2 Ирис's reply is a note, not a handout (direction «по ситуации»), Бубо's one line there is new; tide-calendar handout listed in ch06–07 but never named (attached to calendar reminders in ch05–08); ch08 Бубо's «Пинна запечатал ящик заявлений» — the source does not say who tells him (DM direction).

### moon-pearl ch01-04

- New: uncarded voices — two young museum helpers (ch01), bread seller, boatman with the old woman, Люсьен's servant (ch02), box seller, old seal at the scales, bun seller (ch03); opening answers — Эльма «повторение тишины», Нора on «песня не началась», Бубо «Почта не носит пустое зря», Велла «кораллы не записывают, записываю я»; Пинна admits nobody checked the lot's owner, only on that exact question (card reveal); Эльма's admission only on the direct question (ch01 scene 3).
- Thin: ch04 scene 1 Велла «Ухо говорит „справа“, а молоточек лежит слева» became «Ухо говорит — оттуда, а молоточек лежит совсем в другой стороне» (the ch04 opening read-aloud keeps the old wording); listeners' passes in ch01 have no handout (linked to «Приглашение услышать город»); ch04 tube-diagram clue named in no scene (placed at scene 1 start); «когда передохнуть» handout listed in ch01, ch02, ch04, used nowhere; ch04 scene 2 Insight check marked «not rolled» (optional Мудрость (Проницательность) Сл 11 assumed); ch04 scene 3 «подходящий инструмент Сл 12» names no tool.

### moth-court ch05-08

- New: answers — Корд (24 рамки, the станок not needed for a return, «Имена — на бирках»), Нера («скажите, кто понесёт мою рамку»), Сейр («Я торгую вещами, а не словами»), Улла's terms (waiting time, no closed садок), Орт at the gate («Лицо я не пишу — его, говорят, нынче можно купить»), Эда («Утром — по одной, каждому в руки»; «пока они в кармане, я помню, кому ещё должна»); uncarded носильщики (ch06) and «Первый гость» (ch08); ch05 Сейр's voice from the next room is its own step; ch08 last end points the DM to the campaign finale in two steps.
- Thin: clues and handouts named in no scene (optional steps): ch05 split-order, division-order; ch06 rail-scratch, glove-pair, pocket-plan, coach-latch (loom-purpose unused); ch07 carrier-sleeve, ulla-ticket; ch08 delivery-bundles, loom-purpose; ch06 lists ort-dagren and ch08 demra-shov, ulla-zhem, teya-morg with no lines (Орт got one line, the three only in directions); ch07 scene 2 Орт has two first lines depending on whether he knows of the theft (two optional talks); ch08 scene 1 the guest's identity is open (Эда, Нера or another owner).

### marrow-crown ch01-04

- New: Дара on pay, on what is inside («Спросите Освина… я внутрь не хожу») and on Эрна (the quarrel and the sold house kept back); Освин «не говорите под руку», «Сорок шагов зубьями… Через них», «Ниже Зубьев я не хожу…», «Не надо на них долго» (first deflection on the dead); Иста shouted answers (ch02) and the «мощи» admission when asked about the bag (ch03 scene 1, card allows); Марк «Мы стали меньше», on the spinners, short line when he catches up with no deal (ch04 scene 4); Тихон on the cache, Ждан/Ольха named without confession, «Ольха… всегда шла второй»; Устина «Товар. Мой долг его ждёт»; uncarded «Сухая фигура» (ch02), «Идущий» (ch04, keep: avoid «гнездо»), «Голос из-за изгиба» (keep: do not explain the echo); small openings for ch02–04 (stock and bands read aloud, the watchman's bonus, Марк's conditional presence).
- Thin: ch03 scene 1 «справа чёрная вода» — direction dropped in the step (ch02/ch04 read-alouds keep «слева/справа»); ch02 scene 3 lists erna-vey but she is not in it; ch04 lists erna-vey, but the voice past the bend is the crown echoing Марк (uncarded voice used); «Сальная лампа Марка» is an item, not a handout (do step); ch01 scene 3 fight example «14 → 13 → 15» assumes the spare bundle was fetched (no-bundle variant 12 → 11 added); Освин's «tell twice» condition for naming comrades is thin.

### last-round ch01-04

- New: Вера's opening answers (last call the day before yesterday; the note only once the task is agreed; what people say); Лев found Ирина in the morning, she asked him to let no one in; Раиса «каприз», does not know where Матвей is; uncarded «Парни с газетой» (say nothing of the screen), two boxers on the couch («сколько кабинет скажет»), carriers from the office («Нам заказ Ветровой забрать. Велено — сейчас»); Лада on the two stubs «забота, а не бухгалтерия»; Бек «сегодня опять не работается», «Дальше не видел», «Я видел руки, а не мысли»; Матвей's opening answers in ch04 and «never had Ирина's originals»; ch04 guide line and the phone-call alternative became «Если…» steps.
- Thin: ch03 lists encounter repair-dispute, never mentioned (no step); entrances written for people not in the read-aloud (Бек ch02 s3 and ch04 s1, Павел ch04 s3, Лада ch03 s1, Лев ch02 s1); ch02 never says how Бек reaches the canteen (called in or drops by for tea).

### last-round ch05-08

- New: uncarded буфетчица with one voice in ch05 and ch08 («Поставила — значит, надо»; the extra-cup custom only in ch08 scene 3), old ferryman (ch06 s3), lad from the hall (ch08 s1; says Матвей once wrapped his hands — invented flavour), clerk at the «жалобное окно» (ch08 s1); Павел «Скажи я, что носил, — и я уже тот, кто носил»; Лада on the notebook and the money only for the originals; Матвей keeps his address; Вера on the sheets and her shift; Лев on who went into the fitting room; ch07 opening asks where each hero stands, ch08 opening has players say what each hero puts on the table; Лада at the pavilion in «тёмный плащ» (her torn coat in the laundry).
- Thin: ch07 encounter pavilion-push has no data in the book («Только если…» step points to the table's fight card); ch05 scene 1 Павел's «У Бека можно…» comes after the move to the workshop (moved to the opening); ch06 Раиса only sends a note (buffet woman brings it, DM reads aloud); ch08 scene 2 does not say whose note is handed over (tied to the agreed channel with Матвей, else Лев's line); ch07 never says where the message-from-matvey handout is used (scene 3); ch08 scene 3 Вера's «лист из первого вечера» has no handout key; ch08 scene 2 Павел and Бек have no lines (directions only).

### moth-court ch01-04

- New: voices for every carded person at first appearance (cards have no voice: Эда, Радий, Ивар, Орт, Демра, Нера, Тея, Сейр, Улла, Корд); uncarded guest wearing Эда's face (ch04 opening; the mask's rules in keep) and post guard (ch04 s1); Корд appears unnamed (strict clerk in ch02 s2 «Что вы здесь ищете?», «Мужчина в чёрном сюртуке» in ch04 s2), his name kept back; Эда «Курьерка… Не хватает только лица», the buttons are «счёт»; Радий on the red-and-white stopper and «размер, крышка, вес»; Ивар on the side door, cannot reweave silk; Орт «Лицо можно сменить. Цель — нет»; Тея on the blue trunk; Улла «Назовите час — я повторю его вслух», «Гарантию дают на подковы. Я даю слово и час».
- Thin: ch02 lists encounter wash-wardens, but no scene mentions a fight («Только если герои прорываются через Мойку силой» step); ch04 names the fight «Руки в белых перчатках» but has no encounters of its own — probably the same card, which may live on ch02's table page; Нера is not carded on ch02 scene 2's page; Эда's card keeps the count of victims (23) secret, so the buttons answer stays vague.

### marrow-crown ch05-08

- New: Тихон «Это нам? Вы тоже слышали — или это у меня в голове?» (ch05 opening); uncarded «Общий голос» (low, even, no breath; keep: Эрна says «я» only after the first observation); Марк «Мы шили ремни под эту величину…», on Ивона «Я её слышу. Вы тоже слышите — не говорите, что нет» (keep: there is no Ивона in the crown); Эрна «Эрна. Нас было восемь…», the common voice talks over her on what the crown is; ch06 opening gives out «Лист глубины»; Веда from the passage above «Веда. Я наверху, на чёрном. Там не мелет»; Марк «Туда, куда легли нити. Вверх…»; Стась's look (lantern and coil of rope), «У Соляного рта, у повозки…», «Нет. Ярош умер, и я ушёл» (card allows); Иста voice only from below (ch07).
- Thin: ch06 scene 3 «Стук справа, потом слева» became «то с одной стороны, то с другой»; «было N, стало N−1» placeholders kept from the source; Эрна's words for Дара — ch05 scene 2 lets her answer about Дара, ch07 note says they sound only in evening 8 (both kept); ch07 scene 2 Стась's confession appears twice (both kept); ch08 scene 3 leans entirely on the DM note; ch08 scene 4 folds all outcomes into one step; ch05 «Мешок Эрны» numbers thin, the source does not say what happens to the stock if the party turns back.

### mountain-wedding ch01-04

- Scenes are denser than elsewhere (21–25 steps): the source scenes hold step phases, five task choices and the foot outcome table; nothing was dropped.
- New: answers from the cards for Арема, Неми, Ирдо («спросите Эшу»), Сафф, Торвен, Эша, Ломан, secrets kept with their reveal evening (Арема's ledge ev7, Торвен's crack ev7–8, Ломан's low stance and fear, Эша's pity); Торвен «Она пошла… Хорошо. Я… подожду. Ждать я умею» (ch01 opening); the «напасть на Ломана» rule moved into the ch04 opening; Эша's look read aloud in ch02 from her card.
- Lines with no card behind them (check the tone): Арема «Он шутит… медленно. Как я думаю»; Арема on Ломан «Я вижу… только его голос. Он громкий. И… молодой»; Торвен «Гора… не боится. Гора… осторожна»; Ломан «Тихий — всё равно что камень».
- Thin: «справа/слева» in the source («Справа низкий навес», «Свист справа», «только справа») rewritten in steps as «по правую руку», «с правой стороны», «в правом колене» (read-alouds unchanged); ch02 does not say what Эша does if the heroes laughed at Ломан; ch02 Арема's groan has no line (direction only); ch03 Торвен's stolen foot «Р 0» conflicts with the outcome table (stolen = +1), kept as in the source; ch02 «ловушка на Торвене» described differently in the DM note and the check (merged: works only through Арема's false gesture).

### mountain-wedding ch05-08

- New: Ирдо in the ch05 opening («Плиты сами не ходят…», why they wait for dust, why he will not go up); Неми «Северо-восток, под лезвием, на полке… Проверять ногами»; Век on the low stone, «два шага навстречу» and the two exits; Руна explains the Круг двух подножий (keep: she would prefer the low wedding); Торвен «Низко?.. Да. Сяду… на корни», «Ей… я не говорил» on the crack (card and check allow); Неми «Держу! Не дёргайся — я считаю»; Арема «Страшно… Как тогда. Только тогда я шла… одна»; Торвен «Ногу свою… не вижу. Поэтому — вы»; uncarded «Верхушка Ломана» has no voice (Ломан shouts from below).
- Thin: ch05 failForward — unclear whom Неми's «Вам нужно другое место» is for (step «Если Неми никто не спросил»); ch06 check «Скрытность Сл 12» written as «Ловкость (Скрытность)»; «Две дуги Руны» are neither clue nor handout (named in the «Нижний рисунок» step); ch06 check refers to the crack but inner-crack is not in the evening's clues («Только если Торвена прямо спросили»); ch07 does not say how a «stolen» ledge turn affects the total (Ломан grows by 1, from failForward); ch07 handout «Последний наклон» given just before the end; ch08 «Просить надо было… до» has no speaker; ch08 finale has three pictures (end says read the one that happened); finale rules parts 2 and 3 (in check.line and failForward) split into separate steps.
