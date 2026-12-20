# Scene scripts: library batch 7, 2026-12-07

Owner request: `reviews/OWNER_SCENE_SCRIPT_2026-12-06.json` («Весь «Маяк», потом все»), ADR 0110.
Stacked on batch 6 (PR 219).

## What was done

Five books are scripted, each with 8 openings and 24 scenes:

| Book              | Series          |
| ----------------- | --------------- |
| `museum-midnight` | mixed-ages-2026 |
| `paper-sea`       | mixed-ages-2026 |
| `quiet-exchange`  | noir-2026       |
| `rain-bureau`     | mixed-ages-2026 |
| `rain-check`      | noir-2026       |

Ten same-model writers followed the brief of batch 1, two per book. Where the people cards of a book
have no voice, the first writer's voices went to the second, so `quiet-exchange` and `rain-bureau`
sound the same across all eight evenings. Every file passed `steps.py --check`, and the text audit
is clean for the whole library. One bridge in `rain-check` said «что-то серое в клетку» (a checked
coat), which the audit reads as a map square; it now says «что-то серое, клетчатое».

## For the owner

- `rain-check`: the keys of three people cards do not match their names (`nina-run` is Клара,
  `vera-meller` is Хельга, `fedor-nell` is Густав). Players never see the keys, but authors do.
- `quiet-exchange`: the fight `narrow-aisle` is listed in evening 2, but only the text of
  evening 1 mentions it («Дорожка между прессами»).

## New text and thin places, per book

The notes below come from the writers' reports. "New" lists only what the source did not say.
"Thin" lists places where the source is unclear or contradicts itself; those places were not
changed.

### paper-sea ch05-08

- New: opening answers — Нора (who she is, why only an hour, «Ничего не нужно»), Касс «Пера на столе нет», Веля on the empty cover, Рута in ch07 (why without hints, «Тогда позову») and ch08 (the door «открывается обычной ручкой», «вернулась с именем и памятью», «Не знаю. Честно»); Сэм «Мы с Рутой из одной книги. Я попросил Нору оставить нам стол» (from Нора's card), «грива или без гривы — третий день решаю»; looks for Сэм and Веля on invited entrances in ch07–08 (rolled sleeves and window keychain; purple scarf and a folder of typefaces).
- Thin: ch08 has two openings (if the bridge was refused in ch07, skip the opening and scene 1 frame) — «Если…» first step, porch variant repeated in scene 1; Сэм and Веля are conditional in ch07–08 but listed in scenes («Только если…»); Рута has no lines when comparing offers (ch06 s1) and choosing her way (ch08 s1) — directions only; ch06 s1 lists Сэм but only mentions him; fight final-folds is named only in the DM note («Пример слишком окончательной фразы»).

### rain-bureau ch01-04

- New: voices for every carded person (cards have none; shared with the ch05–08 writer): Лев velvet stage voice, loves «чудо»; Вера even, as if dictating into a log; Надя quick and breathless; Юра a defensive teenager, precise about minutes; Ида dry, keys jingle; Эмиль quiet, by numbers; Полина businesslike with her timer; Олег good-natured; Алёна blunt, dislikes «невозможно»; Тоня ringing, serious about records; uncarded neighbour with a watering can (ch04 s3, her geraniums); answers from the cards (Лев on «independent witnesses», refuses to name a missing item; Надя's 18:10–18:22 record; Юра «only the time on the receipts»; Полина's date stamp; Алёна did not install it); secrets kept until their reveal (Лев's hoax, Вера's quote to the reporter, Надя's sighting of the case, Эмиль's delayed check, Тоня's «pretty only» trial); optional fight «Дублёры без режиссёра» in ch04 s2 with the peaceful stop offered first.
- Thin: ch04 lists encounter «Плащи держат вход» set in the post room, unmentioned (left out); ch04 lists Ида and clues «Запись о сухой примерке», «Полоса зелёного ворса», unused (left out); ch03 s3 «принесённый талон» made an «Если…» step (matches the other half at Олег's, ДШ-11); Юра is a plain witness on his card but about fifteen in ch02 (same rights as an adult, as the source says).

### rain-bureau ch05-08

- New: Алёна's opening answers («Всё — это много…», «Нынешних штор я не видела…»); Лев at the door «Тайна необходима представлению», his look on entering (scarf, cufflinks, tube), «Дождь. Вам мало?» on what went missing; Вера's line for the written list if the talk fails, her answers on the button and «Если ничего не менять»; Полина sends the correction through her own list; Надя «Плитка переживёт. Книги — нет»; Лев «Я посмотрю отсюда…» (no secret meddling); Юра on 17:55–18:30; ch08 Лев's empty chair is not a confession; Вера speaks for the bureau if Лев refuses to correct his statement; Юра's entrance with a puzzle.
- Thin: ch06 clue route-postcard listed, named in no scene (optional in s3); ch07 handout control-sheet was already given in ch06 («Если её ещё нет на столе»); ch07 does not say where to read prop-card (optional, scene 1); ch08 prop-card and paired-paper mentioned only indirectly (optional); ch05 s2 the source describes Лев only as a shadow at the door (look from his card); his entrance and confession are conditional (comes or sends a note; confesses only if the heroes separate the secret from the false statement).

### museum-midnight ch01-04

- New: Данка's opening answers (who she is, «you decide where to look», where the exit is), her answers that forgery of the cups can be checked by the stamps; Вера on her slogan and what the council expects, «Пока никто» as a topic; Эмма's opening answers (the pear is the same in both gardens, she does not know why the second visitor stopped), who comforts the frowning guests; uncarded visitors from the two gardens (one content, one confused at the fork); Никса «Я. Когда успеваю», answers honestly on the «Причал» box if asked early (card), on leaving the screws loose; Лев: anything in the workshop can be stopped on request (the signal itself left to Ая's spotlight); Ольга's two archive answers and a line handing over Вера's note; Глеб «Я против того, чтобы его вешали, не испытав на живых».
- Thin: Вера's letter — ch01 note says the heroes learn of it only in evening 5, but Ольга's and Сава's cards allow it earlier on a direct question about outgoing mail (cards followed); Лев's card repeats the «Про своё весеннее „почти готов“…» sentence in reveal; ch03 the «Причал» note is for the end of scene 3, but Никса's card lets the order flip (opening step made «Только если…»); ch03 s3 Ольга's entrance assumes she appeared in scene 2 (fallback: look from the card); ch04 s2 Данка appears only for the large-group line.

### quiet-exchange ch01-04

- New: voices for every carded person (cards have none; shared with the ch05–08 writer): Вера quiet and even, «как мастер о работе»; Лидия dry, eyes on the seam; Марта «как на разборе смены»; Таисия an unchanging soft smile; Даниил «как учитель у доски»; Роман in numbers, checks his notebook; Ева low, proprietary; answers — Вера «Требуют денег — или чужое имя», «Платила один раз. Квитанция у меня в мастерской», «Это моё. Давайте о письме, а не обо мне»; Ева «Отдаю только хозяину или тому, кого он сам назовёт», «Я вижу руки, а не мысли»; Лидия «Согласие я пока не отметила»; Даниил «Покажу её строку. Только её»; Роман «Шесть марок — и кое-что обо мне не дойдёт до Марты. Заплатил»; Марта's unrecorded-shift admission in ch04 s3 only at the point her card allows; bridges «Пойдёмте, пока там не заперли» (Вера), «Дальше — не со мной. Дальше — с ними самими» (Марта).
- Thin: ch01 s2 mentions the optional «Дорожка между прессами» with the collectors, but ch01 has no encounters; narrow-aisle is listed in ch02 and never mentioned there («Только если…» step in ch01 — check which evening it belongs to); ch02 s3 Марта may show the three-directions sheet «сразу», but ch04 opens with her bringing it out (both kept); Вера's receipt is a ch03 clue but named in no ch03 scene (Даниил's copy «Выписка об одной отсрочке» given instead); the narrow-errand card is a clue in ch02 and ch04 but never named (optional comparisons); ch02 s2 «Встречу отменю — от первого лица» is an attentive player's find («Если кто-то перечитает ответ внимательно»).

### quiet-exchange ch05-08

- New: Павел on why he did not refuse the order himself («удержат плату за заказ… мне за день платят, не за совесть», his card secret, in scene 2 as the source wants), «заказчик в описи один — по карточке»; Роман «Вернёте пакет — и что, она замолчит? Насовсем?» (Лидия asks it if she is there); Таисия from her card's boundary («благодарность за деликатное посредничество», «я передаю и подписываю так, как велено», asks for a private exit; her authorship in keep); Даниил's fear that his signature is taken for consent (card secret, ch08); Ева on the empty chair by the door and the word «неизвестно», Таисия was not invited to this table, «Пакет — это уже Павел… от пакета отказываются отдельно»; looks from cards for Марта, Вера, Роман, Лидия; Павел «Дождитесь, пока вернусь с пустой» (bridge).
- Thin: ch05 s1 «разносчик» leaving the training envelope taken to be Павел; event cards «Пакет у порога» (ch05) and «Зрители у павильона» (ch07) are not fights (steps «по ситуации»); handout «Право оставить конверт закрытым» never named (placed in ch05 s1 and ch06 s2); clues «Условия передачи» (ch07) and «Опись закрытых пакетов» (ch07–08) only mentioned in passing; ch06 s3 unclear whether Роман and Лидия come, Вера has no line there; ch07 s2 «адресат, который хочет знать» has no card or name; ch06 does not say how Таисия answers the invitation (note or phone, DM's choice); ch08 s2 Павел has no line.

### paper-sea ch01-04

- New: uncarded grey-haired pilot (ch01; look from the frame, hoarse «как с мостика»; answers on the forgotten scarf and «Ждал. Теперь посмотрю на воду»; his sign of the unfinished sip as its own step); opening answers — Рута (herself, the cups on the rail, the signpost; «знаю только то, что видно»), Сая «Обо мне поют. Чаще, чем стоило бы», Бель on the turned sign and the «Можно без шутки» card; Тавин «В шестнадцать десять. Я записал», «Пойду за хлебом. Как тогда»; Мэйна «только мою реплику — не больше»; Дал «Сам — нет. Слышал», giants «для репетиций — из старой бумаги»; Сая «На следующий день пошла к сестре. Вот и вся баллада» (card secret), «Посмотрим, куда ноги согласятся»; Бель «Садитесь на тихий стул… Это тоже участие»; Рута «Давай просто посмотрим на дождь…», «Это ведь не слишком много?».
- Thin: ch01 s3 Рута «names her own interest last», but the source never says what it is (DM direction); ch01 Рута's trace clue is found by «как ты сюда попала», but the scene opens it only after the bench is moved (scene 2 kept); ch03 s1 Тавин listed but only mentioned, Рута's reactions in s1 and s3 have no lines; ch04 Бель's card tells of the departed guest at «можно ли передумать» (s2) while the source puts it in s3 as a fallback (clue «Отменённое преувеличение» appears twice); unnamed figures without lines (café owner, shepherd on the plateau) got no steps.

### museum-midnight ch05-08

- New: voices for every carded person at first appearance per evening (cards have none): Сава even, like announcing the post; Ольга dry, about documents not people; Данка hurried; Яся serious as a meeting secretary, taps her ruler; Вера warm, sure, in a hurry; Эмма a gardener's way; Глеб few words, river man; Никса businesslike craftswoman; Лев slow and attentive; uncarded: the future profession seen through the lens («нет данных», from failForward), two mannequins in chorus «Как вчера — так и завтра», brass trolleys, an elderly bookbinder («если корешок врёт…»), a woman with a laundry basket; Сава on the refusals basket and «директор при мне сказала, что оно про фонарь»; Данка «не читала, для солидности»; Ольга «условия выдаются по первой просьбе»; Вера «Почему только левая арка?», «Почему не дождались опыта?»; Глеб «теперь прогноз сказан — можно и клапан»; Никса in ch08: nobody would look after the lantern on the river (card allows, not in the scene text).
- Thin: ch06 clue «Устав условного прогноза» and handout «Короткий устав условного прогноза» named in no scene (optional in s1); ch07 s1 volunteers «show their card to the table» but Данка does not (both kept); «туда, куда всегда» is Глеб's, or Сава's if Глеб is not a volunteer; ch07 s3 Данка returns with Вера's form, which fits badly with the outcome where she left for the reading room in s2 (neutral bridge); ch07 s2 Глеб takes the unopened envelope from his pocket, while its clue says it lies on a bench under a pebble (no clue step); ch05 the hall rule «отнесёт его на переправу» softened to «в полночь я понесу его через переправу, с почтой премьеры»; Лев's card repeats a sentence in reveal.

### rain-check ch01-04

- New: uncarded people — old gravedigger, conductor on tram No. 3, stove watchwoman (ev1), old lodger between coughs (ev4); Клара identified him by the coat and the pass, did not look at the face (from the identification sheet); Хельга «Точный час», deadline 1 November (policy number, sum and agent's name kept until ev5); Матвей on the two at the fence «Часовщики, мои их не пускают»; Стель «Имени не спрашивал»; Трофим on 19–23 October and «На пятом»; Хельга at the arch in ev3 trades the coat for a photo of Рун alive (from the ev5 deal fallback); Милена on the doorman («носит записки в артель Корда») and the ticket without papers (her card); secrets of Савелий, Клара, Хельга, Матвей, Стель, Тереза kept to their card's evening; ev3–4 openings carry the starting tokens from the DM note; ev1 opening asks Конрад whether he takes photos.
- Thin: card keys do not match names (nina-run is Клара, vera-meller Хельга, fedor-nell Густав) — invisible to players, but confusing for authors; ev4 the No. 5 ticket at 21:33 lies «на полу у порога» without saying which door (put in s3, by the empty bunk as in the ending); bunk 31's pillow is searched in s2 (the drying room) though the bunk is s3's place (kept); encounter «Артель у навеса» (ev2) has no card in its chapter, «Ряды под стеклом» (ev3) has one; skills without ability («Атлетика Сл 12») written in full form, bare «Ловкость Сл 12» kept; the «Ч» in the call is defined only in the ev1 note.

### rain-check ch05-08

- New: Густав «Я знаю миллиметры», after the photo «Я его крестил…»; Хельга on who pays her, how she knows he is alive, the key, what she wants; Матвей on who pays and why his brother wants Рун; Аглая «Суфлёров в программке не печатают»; Клара in the hall «Просто послушать»; Савелий's exact time from his card, «Вы знаете…»; Захар's ledger shows a signature without loops; uncarded «Фонарь» doorman and a young usher with a letter; looks from cards for Аглая, Матвей, Клара, Савелий; call lines for Хельга «Меллер. Приобщила. Значит, мы искали не того подлеца» and Матвей «Пальто от Бранда…» (from ev5); ev5 Матвей's apology for the fight is a direction, not a line; ev5 handout «Страница ночного журнала» as «Только если в вечере 2 страницу не переписали» (the clue's fallback).
- Thin: ch06 s1 fallback says «○ +1 за услугу уже не будет» though the favour gives ○ +2 (neutral «Прибавки за услугу уже не будет»); ch06 s2 «пятый ряд слева/справа» became «в пятом ряду, у прохода» / «на другом его конце от Хельги»; ch05 s1 showing the photo has no line (short one added, without revealing where the godson went); ch05 s3 paying Густав with a favour to name the sister — branches □, △, □△ do not say whether it works; ch07 Хельга's words on the call via path В missing (taken from ev5); ch08 s3 refers to «пункт 1, 2 или 4 конца боя» on the encounter card (kept as a reference); ch07–08 lean on named heroes (Конрад, Роман, Ванда, Зоя Тарх) with no fallback if a hero is absent.
