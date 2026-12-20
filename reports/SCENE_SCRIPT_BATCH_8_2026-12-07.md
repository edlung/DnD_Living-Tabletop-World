# Scene scripts: library batch 8, 2026-12-07

Owner request: `reviews/OWNER_SCENE_SCRIPT_2026-12-06.json` («Весь «Маяк», потом все»), ADR 0110.
Stacked on batch 7 (PR 220).

## What was done

Five books are scripted, each with 8 openings and 24 scenes:

| Book            | Series            |
| --------------- | ----------------- |
| `red-dune-post` | mixed-ages-2026   |
| `room-608`      | noir-2026         |
| `root-city`     | mixed-ages-2026   |
| `salt-meridian` | collection-2026   |
| `salt-widows`   | dark-fantasy-2026 |

Ten same-model writers followed the brief of batch 1, two per book. The people cards of
`red-dune-post`, `room-608` and `root-city` have no voice, so the first writer of each wrote one
voice per person before any script, and both writers used it; each person sounds the same across
all eight evenings. Every file passed `steps.py --check`, and the text audit is clean for the whole
library.

## For the owner

- `salt-meridian`: the keys of three people cards do not match their names (`zoya-ryab` is Фаина
  Клёст, `damir-skat` is Филат Обруч, `teya-run` is Варвара Зыбь), as in `rain-check` (batch 7).
- `root-city`: the trial «Опора без догадки» is named in evenings 2 and 6 but described nowhere.
- `salt-widows`: evening 5's night rule «при 0–2 ещё −1» was read as the trail count; please
  confirm.

## New text and thin places, per book

The notes below come from the writers' reports. "New" lists only what the source did not say.
"Thin" lists places where the source is unclear or contradicts itself; those places were not
changed.

### root-city ch05-08

- New: voices from the shared voices.json (cards have none), the four plants included; plants never speak in «», their gestures are in the step text; uncarded bridge-builder (ch05 s2, ch07 s2, ch08 s1; loud, used to shouting over a hammer; «Всю жизнь простукиваю опоры. Одна балка гудит — значит, весь пролёт такой»; straw hat and wooden hammer); opening talks for Дина (ch05, ch08), Леон (ch06), Ира and Дина (ch07); Дина's draft headline kept until ch08 s3; Ира on the ride (narrow leaf about an hour, wide one maybe until morning, from the DM note); Леон «Вот здесь я, кажется, моргнул. Отложим этот раз»; Дина «одна карточка — один человек», «пас — тоже ответ».
- Thin: clue cards name Ная Век, Эли Ден and Марк Ру, who have no people cards (probably pregenerated heroes; only the source's mention kept in ch08 s3); clue empty-gap (ch06) named in no scene («Если…» reminder in s1), likewise new-subject, leaf-pair, flat-leaf in ch08; Склад listed in ch06's people with no action; ch08 opening «одна из ветвей» does not say which branch (three conditional steps, decided by the previous evening's offer); tests «Опора без догадки» (ch06 s2) and «Репетиция с пустой площадкой» (ch07 s3, deck-rehearsal) are described nowhere (optional steps).

### red-dune-post ch01-04

- New: shared voices.json for all 10 carded people (cards have none); opening topics — Мира (what the council is, where the parcel came from), Орен (arrows on the floor, the carts), Леон (asks what the couriers brought, tea only at the door), Эльда («remember honestly, not prettily»), Искра (the bell wrapped in cloth: «a loud ring sounds like a demand»); Мира: a refusal is an accurate delivery, winning gives no right to other people's letters, «одна строка — одно обещание»; Орен «nineteen times I saw what I expected to see»; Сева: the lost artist's name must not be made up; Леон «I answer only for today's self»; Эльда's «обязательно соберёмся» after the full commission (ch03 s2, card allows); Искра does not want Тая to come, only to ask how she likes to receive letters; short lines where the source has a direction only (Леон's greeting, Орен's request with his letter, Эльда's note to Искра); uncarded old man in the queue (ch01 s3, «his year») and a sorting robot that only beeps (ch03 s1).
- Thin: optional fights «Парад слишком усердных тележек» (ch02) and «Лепестковые билетёры» (ch04) appear only in notes and scene text; ch02 handout circle-card and clue three-awards unmentioned (optional in the opening, the award stand at the Fork's entrance); ch04 «Искра's old copy» — clue open-plates used as her copy, handout archive-sheet «only if it isn't on the table yet»; ch03 s2 repeats handout school-sheet and clue invitation-margin; ch04 s1 and s2 both «notice the empty return address» (Внимательность Сл 10, then Анализ Сл 11).

### root-city ch01-04

- New: shared voices.json for 5 humans and 4 plants; the plants «speak» by movement (Склад slow, with the whole branch, leaving an open gap; Кромка by shadow from afar, a leaf turned crosswise; Бок long silence, whole-leaf turns; Бегущий Стебель quick little steps, new combinations of known gestures); openings — players place their heroes on the square (ch01), Рин on «я» and the stems (ch02), Тим on why he called the heroes (ch03), Ира on «кажется» and Дина «Я молчу, потому что впервые не знаю, что объявлять…» (ch04); Тим «слово прилипает»; Дина «хороший вопрос лучше плохого ответа», no mandate to speak for the town; Рин drew both cards «одной рукой одну, другой другую»; Ира put the bowl before Кромка because «ей одиноко»; uncarded «Женщина в синем фартуке» (ch01 s3, «Неловко. Будто зашла без стука…»); secrets kept (Тим's crossed-out «приветствие» until ch03 s1, Дина's headline «Город на спине Сада» until ch04 s2, Склад takes a tight circle for one speaker).
- Thin: pre-made heroes in the spotlight notes (Эли Ден, Марк Ру, Геро Ис, Вец Ом) are not people cards («если за столом»); plants have no spoken lines; Ира speaks only through Дина in ch01 s3; ch02 s3 trial «Опора без догадки» named, but no encounter listed (check that its card exists); ch03 the meaning of Бок's finished phrase is never resolved; ch04 s1 Ира's card says «у левой ветви», the scene says before Кромка (scene followed).

### salt-meridian ch01-04

- New: Евдокия's opening answers and at the seal (whose mark, who Инна is; her mortgage and her years on the admiral's whaleboat kept), «Лоцманка Зубцов… И огниво — в карман» (ch02), «Это наши. С Чаши…» (ch03); Ольгер on dawn water, the empty white-water row and why he helps (the chain map kept until evening 7); Нэра on the reef people, the chain and «и вниз» (her night salt runs kept until evening 3, confession «Только если» after the pennant mark); Фаина on the flag custom, the money taker, Инна's mark, why she won't hand over the register (her duty on the salt kept); Филат at the white line (wants to stay, the salt is the Bowl's debt share — kept); uncarded senior officer of «Сойка» (ch01), old boatman of «Две Сёстры» (ch03), Филат's nephew (ch04), the «Ласка» skipper with a look (ch04 s3).
- Thin: people keys do not match names (zoya-ryab is Фаина Клёст, damir-skat is Филат Обруч, teya-run is Варвара Зыбь); the white-line clue names miren-list and «Фома Слюда» with no cards (Фома, Денис Ветр, Ник Уток, Руся, Прохор, Арина, Василиса are players' heroes — directions only); ch01 the read-aloud already has the sentry read the order and the text repeats it; ch04 s3 «проверки после боя нет»; ch02 read-aloud has «Где-то справа» (source); battle-map cells (Q2, B5, F10…) appear in visible text, as the source uses them.

### salt-widows ch01-04

- New: uncarded senior widow (ch01 s2, «сухо, не поднимая глаз от спиц»; «Тех, кто стоял на черте…», «На других — свои, старые…»); Оксинья on the seventh share and the two pay lines, «На сорок домов… Каждая пластина — чья-то зима», admits the device on a direct question about the crown (ch04 s1, card allows); Радан's invitation when the share is cut outside the old notches, «С Клыка. Что с Клыка — то моё», his water confession only if the party returns the jar or offers labour (card); Гордея on why the crown exists and her offer of plates for silence (ch03 s2); Лута on «на равных», why she kept silent, «Куда он пойдёт — не знаю, пока нет свежей борозды»; Верек «Не надо меня вместо брата» (card).
- Thin: ch04 s1 «Слева… справа» for the two fires became «у одного / у другого»; ch04 s2 «Если Гордея закрыла костёр в вечер 3» is never defined in ch03 (written as «если с вечера 3 Гордея держится от отряда в стороне»); ch02 s2 speaker of «Тише. Слышишь?…» ambiguous (Лута, or the lookout's own thought); ch03 s3 «Он взял тех, кто уходил» belongs to the lookout, a player hero (direction); Оксинья's secret of giving the seventh share to strangers on purpose is not covered by her reveal (kept); Нена's water stock is never given.

### red-dune-post ch05-08

- New: voices from the shared voices.json; opening lines — Тая (the sign by the bench, «почте рада, а экскурсии — нет»), Лея «ответы несу, говорят они сами», Борис «осталось самое простое — люди», Мира's first-flight line, Эн on the state of the road, Эльда «пустой стул я как-нибудь переживу», «сперва допишите книгу»; Тая «не знаю почему», no need to break threads for samples, a repair promise needs separate consent, calls her guess about Лея her own assumption (ch05 s1); Мира admits haste about the council (card allows); Борис «жаль, но покупать людей не стану»; Эн: the runners are stubborn, not dangerous; Лея wants to see Тая «без сцены» (ch06 s1).
- Thin: clues and handouts listed but never mentioned (left out): ch05 reply-line, keeper-postcard; ch06 invitation-margin; ch07 viewing-loop, council-form; ch08 signed-correction; handouts attached where the text only implies them (ch06 archive-sheet; ch08 ens-note, north-letter, archive-sheet); ch08 s3 Тая, Лея and Сева meet «only if they confirmed the format» with no lines; ch08 s1 lists Леон but writes only Орен's reaction to his answer; ch07 s2 read-aloud has «Справа, вдоль поручней» (source).

### room-608 ch05-08

- New: voices from the shared voices.json (one extra tone for Зинаида speaking of her sister, from the source); opening lines — Инна «Сначала карточка, потом ножницы…» (ch05), «Двенадцать стульев — не обязательство…» (ch07), «Новости у меня на бумаге, а не на словах» (ch08); Мила on the books already given out and the archive she won't show whole (members' addresses); Инна: a vague suspicion of the staff is no ground to cut the seal; Софья on the stopper card and the morning photo of the inventory; Егор «в 20:27… сказал Инне у двери номера»; Зинаида sends the 20:24 question to her lawyer, «ношу их по дюжине» about the handkerchief; Мила «Он был знаменитость, а я секретарь»; Антон on what he will sign; Тимур «про гостевую дверь говорил»; Нина «Не звать меня больше в тот коридор»; looks from cards for Нина, Тимур, Антон, Зинаида (ch07).
- Thin: ch07 never says how Нина, Тимур, Антон and Зинаида get into the small hall (optional entrances, Зинаида's lines only if invited); ch05 optional fight «Порог согласованного осмотра» appears only in the DM note (placed in s1); the book guide entry «если хозяин сумки навсегда отказал в осмотре» contradicts the evening, where the police sealed the bag (not carried over); ch08 s2 clue «Два лишних комплекта» never mentioned (optional); ch08 s3 Мила is always present but her only line depends on the published correction; ch07 the line Инна repeats in the finale is defined only in the evening note (step at the end of s3).

### room-608 ch01-04

- New: shared voices.json for all 10 carded people (Григорий is dead; his voice exists only in his letters); voices repeated at each person's first appearance per evening; openings — Инна on what happened (20:33 / 20:35), why the group was called (the family asked for an independent inspection), her «four entries»; Антон on his brother and the envelope (unopened until evening 4, «Даже не открыл»); Софья on who walks the service side, «покажу на месте, у лестницы»; Егор «Тайного… нет. Есть рабочее», admits he put off fixing the work key; Инна «держит человека доказательство, а не я и не вы»; Нина «Сначала журнал. Потом — как договоримся», her private account limited to «как она била — не видела»; Тимур «Не моя рука…»; Павел on the thud with no words; Зинаида's spare key out 20:05, back 20:31, «Остальное — через поверенного»; spotlight names (Кирилл, Галина, Матвей, Дина, Рая, Арсен, Полина) as «или любой участник».
- Thin: ch01 appears to be the murder night itself («записано сегодня», ch02 «опечатала вчера») — written «сегодня в двадцать тридцать три»; Тимур's card says he signed «никто не входил», but ch01 says that line is in another ink under his signature and he reads it for the first time (neutral answer); ch04 s2 unclear whether Нина is present («Если Нина разрешила схему»); ch01 s2 the ceramic fragment appears, but clue cuff-clasp («Два обломка застёжки») is not listed for ch01 and its name hints at the second piece (described in a talk step); handout key-record listed for ch03 but unused there (used in ch02 s2); ch02 s2 «пропустите фразу о вешалке» comes after the read-aloud was already read; ch02 the bag may be opened «earlier than scheduled» (points to evening 5's scene).

### salt-meridian ch05-08

- New: openings — Евдокия on «Сверка» and the deep side (ch05), Варвара «Третья ступень уйдёт под воду к полудню» (ch06), Евдокия on the three Устья and «Филат остался на Чаше» (ch07), Тар on the plan at the Камень and what to do if he falls (ch08); Варвара on «3; шесть», the case of survey records, «флажной азбуки не учила»; Кречет «прибит на каждой доске… Читать умеете?»; Тар «Не читал. Моё дело — везти», «Р-раз — тяни», «Моя цепь. Сам ставил», reads the back of Варвара's sheet (word for word from clue tide-back); Ольгер's four answers from his card («в бой не пойду»); Инна on why the blockade, where the journal is, how the admiral died, her secret order to the patrols (only on talk of the Чаша people or Убеждение Сл 13); uncarded patrol and pickets «Чья вода?», skipper of «Две Сёстры» («широкий, в мокрой зюйдвестке»); Кречет's confession kept until he surrenders in ch08.
- Thin: ch06 s3 does not say what happens at «Чья вода?» if Тар is not with the crew (players answer, the check decides); ch05 guide «Если „Складень“ заблаговременно сняли с мели» sits oddly with s2, where the flagship always pins the ship («Если…» step in s2); ch08 ending: read only the outcome that came up; ch08 s2 many rules in the check line (split into map, chain, blockade, water, signal steps); battle-map cells kept.

### salt-widows ch05-08

- New: Острем «Воды нет сорок лет, риски остались…», «Имён на стене нет. Только линии» (his broken board and silence to the captains kept); Демид names Гордея's people at the rope as something he saw, not who ordered it, asks not to be named without consent, saw the jars, not who carried them; Ива «Семь долей было в артели. Седьмую всегда брали чужие. Садитесь в свою», the extra setting «Для того, кто не придёт», «Знала… Поздно сняла», «Это не возмещение», a possible refusal «Я своё на зубе отстояла. Печь кто-то должен топить»; Гордея admits the rope order only when asked directly (card) «Я. Мы держали место над линькой… Счёт закрыт», the box only must not go to Оксинья; Радан admits the water only for an empty jar returned or work offered (card); uncarded night boarders (silent, whisper and signal); looks for Верек, Гордея, Радан on the hull; ch06 Демид «Я там был, у Клыка. К Котлу не хочу. Можно я останусь здесь, у печи?».
- Thin: ch05 DM note «при 0–2 ещё −1» does not say 0–2 of what (written as the trail, per s3 and ch06 — check); ch05 kerchiefs only «сезоны по стене и платкам» (only Томил named; the Black Net detail left out so as not to give away Радан's secret); ch05 s3 Острем's «Стена подождёт» sits in failForward when the party is already in the blizzard (moved to his goodbye); ch06 inviting Ива onto the boat has «механики нет», yet she is absent from ch08 (DM's call); ch06 s3 Радан «держит свою шлюпку» only in the note (put into the fight step); ch08 s2 the failForward about leaving the line only makes sense during the fight.
