# Scene scripts: library batch 2, 2026-12-06

Owner request: `reviews/OWNER_SCENE_SCRIPT_2026-12-06.json` («Весь «Маяк», потом все»), ADR 0110.
Stacked on batch 1 (PR 213).

## What was done

Five books are scripted: `acorn-express` (12 openings, 36 scenes), `bellwether-hollow`,
`black-sun-forge`, `cedar-tournament` and `clockwork-carnival` (8 openings and 24 scenes each).
Eleven same-model writers followed the brief of batch 1. Every file passed `steps.py --check`, and
the text audit is clean for the whole library.

The audit's cross-campaign rule no longer reads a step's `text`. That field is the DM's direction,
which repeats by design in every book (for example «бой — только по вашему решению… карточка на
странице стола»). A step's look, line and bridge are still checked.

## For the owner to decide

- `clockwork-carnival`, evening 8: the ending holds three alternative outcomes, but the book shows
  the whole ending under «Прочтите вслух в конце вечера». A step tells the DM to read only the
  outcome that happened. Should the ending be split?

## New text and thin places, per book

The notes below come from the writers' reports. "New" lists only what the source did not say.
"Thin" lists places where the source is unclear or contradicts itself; those places were not
changed.

### clockwork-carnival ch01-04

- New: Felix answers in openings (complaint, Copper Boundary); answers from cards for Agrippina, Grusha, Bronk (curtsy only on direct question), Serafima, Tesha, Bibi, Marta, Blam; uncarded: guest in the bell hat (ch02 s3), Kadilnikov brothers Foma and Kuzma voices + Kuzma's answer (ch03 s2).
- Thin: Serafima's card says Blam invited her «on the third crossing» but evening 2 is the second (answer moved to keep); ch01 s3 wanted-sheet example assumes a noisy evening; ch04 s1 has no check; ch03 s1 Blam only a voice from the pipes (card shown); Agafya and grandpa Efim (ch04) have no cards; ch04 s1 DM note to mark who heard the basket plan (ch05 needs it).

### bellwether-hollow ch01-04

- New: voices for every carded person (cards have none): Орса, Дарья, Борун, Тейка, Лавр, Весна, Севир, Ада, Гость; opening talks (Орса, Тейка, Весна, Ада); the Guest (ch04 s3) «Только если…», speaks only in the «Чужой голос» state; spotlight lines as «X или любой другой игрок».
- Thin: Дарья in ch01 comes by invitation or note, but scene 1 has her speaking and scene 2 introduces her again (handled: her words read as a note if not invited; nod in s2); Севир in ch03 likewise (captions on the drawing); Лавр's card cloak hangs in the orchard since ch02 (ch04 look leaves it out); the Guest's card look is set under the belfry; ch03 finale text says «слева/справа» about journal pages; clue witness-knots names `rina-candle`, no such card; ch03 people lists off (Орса listed but absent, Весна missing).

### acorn-express ch05-08

- New: uncarded voices: hedgehog lamplighter (ch05), automaton gardeners (ch06), owl postmistress and old hare postman (ch07); secrets in keep (Соль's own play, Вельт's bell order, Марфа's tired-crew story, Берест's knot); Ива's answer on the removed pages («срок и грант», card allows); jokes in openings (the spoon «кланяется охотнее скрипки», letter «Тому, кто наконец присядет»); Ива's look in ch05 s3 from card.
- Thin: ch06 s3 Марфа speaks but is not in the chapter's people (step «Если Марфа с героями»); ch06 s1 switch and Ива's token — where is not said; ch05 s3 receipt and address repeat in the evening's ending (step gives only the sails offer); ch07 s2 conductor and worker undescribed, «дежурный» drawing schemes given to the old postman; ch08 s3 Nature check has no DC (no roll); ch07 s2 «письмо Береста» appears nowhere earlier.

### acorn-express ch09-12

- New: uncarded: mouse helper, beaver foreman (ch09 s2), Estakada dispatcher (ch10 s1), old track-walker woman (ch10 s2), repair gardeners «Бесхозный груз — на склад!» (ch10 s2, only if the table wants a fight), walker with a rake (ch11 s1), hedgehog keeper (ch11 s3); Марфа's fourth cup «сорок лет на линии»; Ри's lines «вот будка у моста» (ch10 s1) and «Можно ещё раз — по порядку?» (ch12 s3); secrets of Марфа, Вельт, Капель, Морошка in keep.
- Thin: ch09 who wrote the three letters is not said (tied to places by drawings, the stream letter's author left unnamed); ch09 s2 Берест in the choices but not in the scene; ch10 Ри and Вельт may be anywhere (steps start with «Если…»); ch12 s1 «посетить через несколько дней монтажом» told as a short retelling; ch12 dmNote on prepared letters became an opening step.

### cedar-tournament ch01-04

- New: uncarded «Ученица Камня» (ev2 s2, «Фигурка — для разбора. Рукавица — для пробы»), grumbling spectator (ev3 s2); Ива names schools by ribbon colour, tells of her first lost tournament (reveal); Сэн offers a mutual trial lesson; Даро «Нет. Паузы покажу — это не слабость, это договор»; Уна, Нэо, Пао answers from cards; small additions: Ива's line about the third invitation and Даро's «не выходит повторяться».
- Thin: ev3 rules sheet and stop-sign clue listed but never used in scenes (placed in the opening); ev4 «Две Скамьи» listed as a clue but only the handout is mentioned (clue step on Уна's entrance); ev4 s2 Даро and Ами have no lines (one short line written); Тао, Мира, Орен appear only in ev1 s1.

### black-sun-forge ch05-08

- New: uncarded walker (ch05 s1) «Мне велено ходить… Что видел — говорить»; Вейра's carriers (ch06 s2, ch07 s3, ch08 s1, «Нам за неё заплачено…»); answers of Сива, Рунн, Неда, Отта, Соррен, Тейр from cards; looks for Соррен, Вейра, Тейр (ch06 s1), Неда (ch08 s1); secrets in keep (Сива's instruction to Ивен, Рунн's bowl, Неда's undone thread, Вейра's faked image, Тейр's separate order).
- Thin: ch06 opening read-aloud has nobody in it; ch07 s3 exchange offer «…пластинки наведения ваши» is only an example (DM substitutes a real item); ch07 s3 mentions the fight «Носильщики последней формы», which belongs to ch08; ch08 s2 Рунн advises at the lower turn while holding the winch in s1; ch08 s3 names only three heroes.

### black-sun-forge ch01-04

- New: Соррен's entrance in the ch01 opening (look from card, promise in keep); optional step leaving a stone by the custom of предел Ирд; uncarded watcher with the lantern (ch01 s3); Тейр's answers; walker «Ходок Вейры» (ch02); worker on the lower bunk and walker on the stairs (ch03); Неда on why she keeps the rings; Авар's answers; Вейра names the weapon «against border warlords», admits why she needs a real enemy only after the experiment; Сива enters only if the heroes don't know the lower path.
- Thin: ch01 s2 offers the optional fight «Стражи соединения» but the chapter lists no encounter (it belongs to evening 3); ch03 lists `thread-watch` but the text never mentions it («Только если…» step from encounters.json); ch04 allows force against Вейра with no fight listed; ch01 s3 the signaller is called both «наблюдатель» and «ходок»; ch02 Отта joins only «если уже встречена», evenings 2–4 in any order; ch03 s1 Отта's request has no line.

### cedar-tournament ch05-08

- New: voices for every carded person (cards have none); uncarded: Stone apprentice laying cushions (ch05), whispering spectator in a turquoise ribbon (ch06); Сэн «Урок — это урок, а финал — это финал», «Хороший сигнал не стыдно оставить»; Нэо, Ива, Ами («Первого места»), Руэ, Уна («Не знаю, и никто не знает») answers; Ами asks for a seat near the middle; Уна promises tea after the final; rivals' seat rules and tie preferences moved from dmNote to steps.
- Thin: checks named by skill only; abilities added (Сила (Атлетика) etc.); ch05 handout «Что считает турнир» listed but not in text (optional show in s2); ch06/07 clue `equal-titles` describes the tea house, not the Lantern Room; ch08 refers to branches «Возвращение без кубка» and «Своя мера участия» that the evening's guide (empty) does not have.

### acorn-express ch01-04

- New: Ри's answers (jam «С ночного бутерброда — я назвал его „Тихий перрон“», inner latch, green receipt from the Crystal Orangery; silent about the cover until asked calmly); Марфа «Пассажиров у меня в багаж не сдают»; Тош answers with actions and «Тум. Тум-тум»; Капель «Счёт этого не говорит…»; Морошка «сначала работа, потом чай», «говорить за меня — нет»; uncarded: baker, old street sweeper, bridge keeper, mushroom seller, two workers in aprons; Ри's line for the sandwich «Пещера с двумя каплями» (ch04).
- Thin: ch01 s1 «Марфа объясняет перерывы» is vague; old man with the cane has no words; ch01 s2 whether Ри came back with the station keeper is not said; ch02 s2 the new root depends on Тош (if absent, the root is already at the pillar); ch03 s3 «туда» = Театр Тысячи Крыльев (name taken from ch05); ch04 s3 Persuasion roll has no DC.

### bellwether-hollow ch05-08

- New: Борун's answers in the ch05 opening (plan to carry the sacks in keep until the reveal question); the Guest's entrance in ch05 s2 (DM repeats word for word the heroes' own evening-1 promise); the Guest in ch07: «Слова — тоже звон. Смотрите, что я сделаю», «Мне не называли имён. Так было правильно»; ch06–08 branch by the chosen plan (trap / truce / banishment); ch08 epilogue uses the answers given to Весна in ch06.
- Thin: clues listed but absent from text («Знак ветви», «Отклик пустого крыльца», «Круг незавершённых царапин») became optional steps; ch05 «Порог двух фонарей» belongs to the bell house, scene is on the square (fallback used); ch05 s1 «памятка» unclear; Орса listed in ch06 s2 and ch07 s3 people but absent in the text.

### clockwork-carnival ch05-08

- New: Felix answers «Что у нас сегодня?», «Как бабушка?»; Марта «Жалоба, бирки, сторож с причала. Три дела — три пары рук»; uncarded «Латник у будки» «Сбор принят к сведению. Предъявите основание»; Пафнутий answers before he is named the inventor; Серафима tells who else goes to Блям; Грушa «на борт — ни ногой»; Кузьма Кадильников's look and voice invented; Бронк's night-door answer carried to ev8. Felix's secret always in keep, admits only the ribbon. Scenes are long (12–19 steps): prices, knee clocks, leg rules kept.
- Thin: ch08 ending text holds three alternative outcomes but the book shows it as «Прочтите вслух в конце вечера» — a step says read only the outcome that happened; owner to decide the wording; ch05 night visit: failForward has Марта tell it in s3, ch06 only on a direct question (made conditional); ch05 s1 allows opening Felix's box but the evening has no receipt handout (`blam-receipt` step added); some handouts mentioned in the text are not in the evening's list; ch06 leg card handed out after the finale.
