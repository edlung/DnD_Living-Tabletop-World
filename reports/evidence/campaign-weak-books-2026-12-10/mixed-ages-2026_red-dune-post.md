# «Почта Красной Дюны» (mixed-ages-2026/red-dune-post): структурный ремонт

Патч: `out/mixed-ages-2026_red-dune-post.json`, 373 полей. Проверка `spread.py … --check`: «checked 373 fields: nothing written», ни одной ошибки и ни одного предупреждения. Аудит, прогнанный в памяти на исправленных источниках (файлы не писались), находит только `route-book-copy` ×5. Это ожидаемо: копии маршрутов в `book.json` обновит сам `spread.py`, когда патч применят. Все 24 сценических текста для чтения укладываются в 60–120 слов.

## (a) План ремонта

1. **Время и ставка.** Первый вечер — канун Круга. Вечера 2–8 — один день Круга, от первого звонка до последнего: утро, полдень на террасах, закат в Гавани, вечер на тракте, ночь в саду. Новое правило Круга: личный конверт вручают только из рук в руки, обычный рейс его не берёт, а к последнему звонку невручённый конверт возвращается отправителю с пометкой «не застали». Отсюда цена каждого «пусть довезёт рейс».
2. **Противник — Борис Хэй и его праздник «Все снова вместе!».** У Бориса честное противоположное желание: звать людей громко, при всех, с музыкой. Его ходы видны и нарастают:
   - вечер 1: снимает копию объявления Миры;
   - вечер 2: афиши на Развилке и Ступенях записывают кружок в выступающие;
   - вечер 3: записка Леону — повесить старый анонс «как традицию»;
   - вечер 5: афиша с докладом Таи и экскурсией коротким путём;
   - вечер 6: требует себе общий ящик, стоит спиной к квитанции, на доске — план парада через северный двор;
   - вечер 7: плакат Эна оказывается перекрашенным плакатом прощального парада.
3. **Главная тайна открывается по частям, а седьмой вечер её переворачивает.** Наружная записка обещает «все снова соберутся». Вечер 2: альбом Севы — старое приглашение разрешало не приходить. Вечер 3: архив — Эльда сама зачеркнула фразу. Вечер 4: копия Искры — вернуть отказ тоже значит доставить. Вечер 7: письмо северной лестницы — девятнадцать лет назад парад Бориса прошёл через их двор, жителей поставили за ленту, снимок сделали без них, и стол опустел. «Все» их никогда не включало.
4. **Находки вместо признаний:**
   - четвёртая подпись Миры на карточке регистрации;
   - карточка седьмого года у Орена с двумя почерками;
   - квитанция за спиной Бориса;
   - штамп «дом закрыт» на открытках Искры;
   - черновик Таи;
   - старый слой краски на плакате Эна.
5. **Ответы адресатов зависят от того, как им вручили письмо, и доходят до финала.**
   - Леон: «Полку проверим вместе. В пятницу» или «Исправление принято. Писать мне больше не нужно».
   - Сева: приходит сам или присылает только рисунок.
   - Лея и Тая: встреча или молчание.
   - Северная лестница: двое гостей приходят, если парад отменён.
   - Борис: отменяет парад сам или под нажимом.
6. **Развязка не выбирается.** Её читают по листу вечеров в жёстком порядке; условия `requires` у концовок не тронуты.
7. **У каждого героя своя нить в цепи; в эпилоге возвращаются личные вопросы.**
   - Ася: подпись бабушки в письме северной лестницы.
   - Тим: карточка девятого года.
   - Рада: строка «приду обязательно» в гостевом листе прощания.
   - Мир: Синий полдень.
   - Ника: её водяная рама на вторничных снимках.
   - Федя: его карточка в альбоме кружка.
   - Леви: фанфара Бориса.
8. **Красная лента и соперники.** У ленты появилось правило: пять отметок скорости, нужны три, и в каждом вечере своя цена за быструю дорогу. Появились дружелюбные соперники для колорита — близнецы из Гавани, которые берут красную ленту, но не белую.

## (b) По находкам

- **F01** (варианты, которые следующий вечер не играет). Ветка «открытку Тае — рейсом» доиграна: Тая уже держит открытку и ждёт курьеров, а её ответ — личный конверт, рейс его не возьмёт (`sessions-3.json#[0].scenes[0].play`, `…steps[0].text`, `…steps[1].bridge`). Выбор «ждать обычный рейс» в шестом вечере заменён на «выйти на тракт последними»: он стоит отметки скорости, и Эн ждёт в павильоне (`sessions-3.json#[1].scenes[2].choices[2]`, `failForward`, `clues.json#[13].fallback`). Конец четвёртого вечера и выбор у Искры переписаны: `sessions-2.json#[1].ending`, `…scenes[2].choices[1–2]`.
- **F02** (главная разгадка выдана в первой раздатке). Наружная записка больше не содержит права на отказ: `handouts.json#[0].text`, `clues.json#[1].statement`. Утверждение `parcel-inventory` сужено до «вручить из рук в руки». Части разгадки разнесены по вечерам 2/3/4, переворот — в вечере 7: `world.json#.truth[2]`, `clues.json#[4]/[6]/[9]/[13]`, `sessions-4.json#[0].scenes[2].play`. Маршрут `table-routes.json#.chapters[0].result` теперь говорит правду о первом вечере.
- **F03** (нет ставки, всё довезёт «обычный рейс»):
  - правило «из рук в руки / не застали» — `handouts.json#[1].text`, `sessions-1.json#[0].scenes[1].*`;
  - все упоминания рейса как страховки переписаны — scan по «обычн* рейс» в неизменённых полях чист, кроме выбора отказа в маршруте, который теперь честно ведёт к «не застали»: `table-routes.json#.refusal.ending`;
  - добавлены часы последнего звонка и противник.
- **F04** (один и тот же ход «исправить анонс» трижды). Теперь это одна растущая линия: Мира списала фразу с записки → Борис снял копию для афиши → афиши на Развилке и Ступенях → записка Леону → афиша у Таи → общий ящик и парад в Гавани. Решение первого вечера (уточнение ночным рейсом) видно на афишах: `sessions-1.json#[0].consequences`, `sessions-1.json#[1].scenes[1].*`, `sessions-2.json#[0].scenes[0–1].*`, `sessions-3.json#[1].scenes[1].*`.
- **F05** (кого собирают «снова»). Назван вторничный стол: Орен, Леон, северная лестница, учительница кружка. Об этом говорят `world.json#.truth[1]`, реплика Леона и второй конверт «Архиву Отзвука» (`sessions-2.json#[0].scenes[0].play`, `handouts.json#[0].text`).
- **F06** (личные конверты без адресатов). В описи четыре адресованных конверта, и каждый вручается:
  - кружку — вечер 2, `sessions-1.json#[1].scenes[1]`;
  - архиву — вечер 3, `sessions-2.json#[0].scenes[0]`;
  - смотрителю — вечер 4;
  - диспетчеру Развилки — вечер 2, `sessions-1.json#[1].scenes[0].play`.

  Источники: `handouts.json#[0].text`, `cast.json#.npcs[4].knows[1]`, `world.json#.pitch`.

- **F07** (противоречие с адресом Искры). Почта закрыла ящик оранжереи вместе с ней; ответы Искры возвращались со штампом «дом закрыт, обратного адреса нет». Эльда подписывает «дом снова принимает письма»: `clues.json#[8].*`, `cast.json#.npcs[5].*`, `sessions-2.json#[0].ending`, `sessions-2.json#[1].scenes[1].*`.
- **F08** (выборы не меняют исхода). Ответы с двумя заранее написанными вариантами и показ их в финале:
  - Леон — `sessions-2.json#[0].scenes[0].*`, `sessions-4.json#[1].scenes[0].play/steps[3]`, `cast.json#.npcs[3].reveal`;
  - Сева — `sessions-1.json#[1].scenes[1–2].*`, `sessions-4.json#[1].scenes[2].*`;
  - Лея — `sessions-3.json#[1].scenes[0].play`;
  - северная лестница и Борис — `sessions-4.json#[0].scenes[2].*`, `sessions-4.json#[1].scenes[0].*`.

  «Уже согласованный план» убран. Письмо Орена, которое не взяли, больше не приходит само: Орен держит его до финала.

- **F09** (Круг без часов, правила и соперников):
  - часы — последний звонок;
  - правило красной ленты — 3 из 5, с ценой на каждом участке: `handouts.json#[1].text`, `sessions-1.json#[1].scenes[0].play`, `sessions-2.json#[0]…`, `sessions-3.json#[0].scenes[1].*`, `sessions-3.json#[1].scenes[0].play`, `sessions-4.json#[0].scenes[1].steps[2].text`;
  - соперники — близнецы из Гавани: `handouts.json#[1].text`, `sessions-1.json#[1].scenes[0].play`, `sessions-3.json#[1].scenes[0].play`, `sessions-4.json#[1].scenes[2].play`.

  Строку README про «сюжетный двигатель» менять нельзя: README в патч не входит.

- **F10** (финал по меню). Итог читается по листу вечеров в порядке «Обещание с новым сроком» → «Ответ вместо возвращения» → «Пять маленьких чаепитий» → «Стол с запасным местом». Условия `requires` не тронуты: `sessions-4.json#[1].scenes[1].play`, `…steps[8].text`, `dmNote`, `table-routes.json#.decision`.
- **F11** (у героев нет своей истории). Hooks, bonds и spotlight героев (`cast.json#.heroes[*]`) связаны с вечерами (см. план, п. 7). Ответы на личные вопросы возвращаются в эпилог: `sessions-4.json#[1].scenes[2].play`, `…steps[5].text`. Строки о классе героев везде заменены на «класс — на листе героя».
- **F12** (тайны НИП не добываются игрой). Все признания спрятаны за находками (см. план, п. 4): `cast.json#.npcs[0/1/3/5/6/7/9].secret/reveal`, `clues.json#[0]/[2]/[8]/[12]`, `sessions-1.json#[0].scenes[0].*`, `sessions-1.json#[1].scenes[0].*`, `sessions-3.json#[1].scenes[1].*`, `sessions-4.json#[0].readAloud/scenes[0].*`. «Не изобретайте новый кризис» и «Это я заказал» убраны.
- **F13** (у всех НИП одна мораль). Цитаты-афоризмы из находки в нынешнем тексте уже не встречаются. Противоположные желания с сильным доводом получили:
  - Борис — «Думаете, люди приходят сами?..» и отец, который ждал брата (`sessions-3.json#[1].scenes[1].play`, `cast.json#.npcs[7].want`);
  - Эльда — шпалера: «может, людям нужно просто сесть за один стол» (`sessions-2.json#[0].scenes[1].play`);
  - Орен — «Это что же, теперь все обязаны друг друга простить?».
- **F16** (обещанные отклики не доходят до финала):
  - Искра приезжает к финишу с репликой «Я не гость, я ответ…»;
  - оттиск оранжереи ставится в финишную книгу;
  - первая чашка чая достаётся последнему курьеру;
  - Мира напоминает о правиле в вечере 6.

  Адреса: `sessions-4.json#[1].scenes[2].play/steps[0]`, `handouts.json#[1].text`, `sessions-2.json#[1].*`, `sessions-3.json#[1].scenes[1].steps[5].text`.

- **Попутно, вне списка подтверждённых:**
  - F19 — бокс третьей сцены вечера 7 не предполагает разделения группы;
  - F20 — террасы под старым решётчатым куполом с плёнкой (`sessions-3.json#[0].readAloud`);
  - F21 — «фантастический» убран из внешности героев и описаний автоматов (`cast.json#.heroes[0]/[6].look`, `encounters.json#[0–2].foeDescription`);
  - F25 — проверка Леона теперь реально удержала посылку от возврата (`world.json#.truth[0]`, `clues.json#[2]`);
  - F26 — время задано: один день Круга;
  - F28 — линия собрания и делегата доиграна притязанием Бориса на ящик.
  - F27 (три бокса подряд в первом вечере) смягчена лишь частично, см. (e). F15 (Синий полдень без последствий) сознательно оставлен факультативным, как требует `world.json#.truth[5]`; связь с сюжетом дана через афишу Бориса и экскурсию коротким путём.

## (c) Изменённые адреса

| Раздел                          | Где                                 | Полей | Поля                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------- | ----------------------------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cast.json`                     |                                     | 41    | heroes[0].hook, heroes[0].look, heroes[0].spotlight, heroes[1].hook, heroes[1].spotlight, heroes[2].hook, heroes[2].spotlight, heroes[3].spotlight, heroes[4].bond, heroes[4].hook, heroes[4].spotlight, heroes[5].hook, heroes[5].spotlight, heroes[6].hook, heroes[6].look, heroes[6].spotlight, npcs[0].knows[0], npcs[0].reveal, npcs[0].secret, npcs[1].knows[2], npcs[1].knows[3], npcs[1].reveal, npcs[1].secret, npcs[2].secret, npcs[3].reveal, npcs[3].secret, npcs[4].knows[1], npcs[4].knows[2], npcs[4].reveal, npcs[4].secret, npcs[5].knows[3], npcs[5].reveal, npcs[5].secret, npcs[6].reveal, npcs[6].secret, npcs[7].reveal, npcs[7].secret, npcs[7].want, npcs[8].knows[2], npcs[9].reveal, npcs[9].secret |
| `clues.json`                    |                                     | 20    | [0].appearance, [0].discovery, [0].statement, [12].appearance, [12].discovery, [12].statement, [13].fallback, [13].statement, [1].statement, [2].appearance, [2].discovery, [2].statement, [4].statement, [6].fallback, [6].statement, [8].appearance, [8].discovery, [8].statement, [9].appearance, [9].statement                                                                                                                                                                                                                                                                                                                                                                                                            |
| `encounters.json`               |                                     | 5     | [0].foeDescription, [1].foeDescription, [2].foeDescription, [2].objective, [2].peaceful                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `handouts.json`                 |                                     | 7     | [0].text, [10].text, [11].text, [1].text, [5].text, [6].text, [8].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `pocket.json`                   |                                     | 2     | rumours[0].note, rumours[9].note                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `sessions-1.json#[0]`           | вечер 1, вечер целиком и вступление | 12    | consequences[0].if, consequences[0].then, consequences[1].if, consequences[1].then, consequences[2].if, consequences[2].then, dmNote, ending, readAloud, steps[0].keep, steps[0].topics[0].say, steps[0].topics[2].say                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `sessions-1.json#[0].scenes[0]` | вечер 1, сцена 1                    | 14    | check, choices[0], choices[1], choices[2], failForward, play, steps[1].text, steps[2].keep, steps[2].line, steps[2].topics[0].ask, steps[2].topics[0].say, steps[5].text, steps[6].text, steps[7].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `sessions-1.json#[0].scenes[1]` | вечер 1, сцена 2                    | 8     | choices[0], choices[1], choices[2], play, steps[1].topics[0].say, steps[2].text, steps[3].text, steps[5].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `sessions-1.json#[0].scenes[2]` | вечер 1, сцена 3                    | 12    | check, choices[0], choices[1], choices[2], failForward, play, readAloud, steps[0].line, steps[0].when, steps[2].text, steps[5].text, steps[8].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `sessions-1.json#[1]`           | вечер 2, вечер целиком и вступление | 11    | consequences[0].if, consequences[0].then, consequences[1].if, consequences[1].then, consequences[2].then, dmNote, ending, goal, readAloud, steps[0].keep, steps[1].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `sessions-1.json#[1].scenes[0]` | вечер 2, сцена 1                    | 16    | check, choices[2], failForward, play, steps[0].line, steps[1].text, steps[2].when, steps[3].line, steps[3].topics[0].ask, steps[3].topics[0].say, steps[3].when, steps[4].keep, steps[4].line, steps[4].when, steps[5].text, steps[9].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `sessions-1.json#[1].scenes[1]` | вечер 2, сцена 2                    | 8     | choices[2], play, readAloud, steps[0].text, steps[0].when, steps[1].text, steps[4].text, steps[7].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `sessions-1.json#[1].scenes[2]` | вечер 2, сцена 3                    | 7     | choices[0], choices[1], choices[2], failForward, play, steps[2].text, steps[5].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `sessions-2.json#[0]`           | вечер 3, вечер целиком и вступление | 11    | consequences[0].if, consequences[0].then, consequences[1].if, consequences[1].then, consequences[2].if, consequences[2].then, dmNote, ending, goal, steps[0].keep, steps[1].keep                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `sessions-2.json#[0].scenes[0]` | вечер 3, сцена 1                    | 18    | choices[0], choices[1], choices[2], failForward, play, steps[0].text, steps[10].text, steps[1].look, steps[1].when, steps[4].keep, steps[4].line, steps[4].when, steps[5].line, steps[6].text, steps[7].line, steps[7].text, steps[7].when, steps[9].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `sessions-2.json#[0].scenes[1]` | вечер 3, сцена 2                    | 10    | check, choices[0], choices[1], choices[2], play, steps[0].text, steps[11].text, steps[12].text, steps[4].when, steps[5].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `sessions-2.json#[0].scenes[2]` | вечер 3, сцена 3                    | 9     | choices[0], choices[1], failForward, play, steps[3].text, steps[6].line, steps[6].topics[0].say, steps[6].when, steps[7].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `sessions-2.json#[1]`           | вечер 4, вечер целиком и вступление | 5     | consequences[0].then, dmNote, ending, goal, steps[0].keep                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `sessions-2.json#[1].scenes[0]` | вечер 4, сцена 1                    | 5     | choices[0], play, steps[2].text, steps[5].text, steps[6].when                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `sessions-2.json#[1].scenes[1]` | вечер 4, сцена 2                    | 11    | check, choices[1], play, steps[0].text, steps[10].text, steps[3].line, steps[3].text, steps[6].text, steps[7].line, steps[7].when, steps[8].when                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `sessions-2.json#[1].scenes[2]` | вечер 4, сцена 3                    | 7     | choices[1], choices[2], play, steps[0].line, steps[0].topics[1].say, steps[1].text, steps[6].line                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `sessions-3.json#[0]`           | вечер 5, вечер целиком и вступление | 9     | consequences[0].if, consequences[0].then, consequences[1].then, dmNote, ending, goal, readAloud, steps[0].keep, steps[1].bridge                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `sessions-3.json#[0].scenes[0]` | вечер 5, сцена 1                    | 14    | choices[2], play, readAloud, steps[0].text, steps[0].when, steps[1].topics[0].ask, steps[1].topics[0].say, steps[2].keep, steps[2].line, steps[2].text, steps[2].topics[0].ask, steps[2].topics[0].say, steps[2].when, steps[3].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `sessions-3.json#[0].scenes[1]` | вечер 5, сцена 2                    | 7     | choices[0], choices[1], choices[2], play, steps[0].text, steps[10].text, steps[6].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `sessions-3.json#[0].scenes[2]` | вечер 5, сцена 3                    | 5     | choices[1], play, steps[0].line, steps[1].text, steps[6].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `sessions-3.json#[1]`           | вечер 6, вечер целиком и вступление | 6     | consequences[1].if, consequences[1].then, dmNote, ending, goal, readAloud                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `sessions-3.json#[1].scenes[0]` | вечер 6, сцена 1                    | 10    | choices[0], choices[1], play, steps[0].when, steps[10].text, steps[1].text, steps[2].text, steps[3].text, steps[4].text, steps[6].topics[0].say                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `sessions-3.json#[1].scenes[1]` | вечер 6, сцена 2                    | 16    | check, choices[0], choices[1], choices[2], failForward, play, readAloud, steps[0].line, steps[0].text, steps[0].when, steps[10].text, steps[1].when, steps[2].text, steps[3].topics[1].ask, steps[3].topics[1].say, steps[5].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `sessions-3.json#[1].scenes[2]` | вечер 6, сцена 3                    | 5     | choices[2], failForward, play, steps[1].text, steps[5].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `sessions-4.json#[0]`           | вечер 7, вечер целиком и вступление | 8     | consequences[1].if, consequences[1].then, consequences[2].if, consequences[2].then, dmNote, ending, goal, readAloud                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `sessions-4.json#[0].scenes[0]` | вечер 7, сцена 1                    | 5     | choices[2], play, steps[0].line, steps[1].text, steps[3].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `sessions-4.json#[0].scenes[1]` | вечер 7, сцена 2                    | 3     | choices[1], steps[2].text, steps[6].when                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `sessions-4.json#[0].scenes[2]` | вечер 7, сцена 3                    | 6     | play, readAloud, steps[1].text, steps[4].text, steps[7].text, steps[8].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `sessions-4.json#[1]`           | вечер 8, вечер целиком и вступление | 4     | dmNote, ending, goal, readAloud                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `sessions-4.json#[1].scenes[0]` | вечер 8, сцена 1                    | 5     | play, steps[2].text, steps[3].text, steps[3].when, steps[5].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `sessions-4.json#[1].scenes[1]` | вечер 8, сцена 2                    | 9     | choices[0], choices[2], play, readAloud, steps[2].line, steps[2].text, steps[2].when, steps[3].text, steps[8].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `sessions-4.json#[1].scenes[2]` | вечер 8, сцена 3                    | 5     | play, steps[0].text, steps[3].text, steps[4].text, steps[5].text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `table-routes.json`             |                                     | 10    | chapters[0].result, chapters[2].result, chapters[5].choice, chapters[5].result, chapters[6].result, decision, discovery.choice, discovery.ending, discovery.inference, refusal.ending                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `world.json`                    |                                     | 7     | pitch, tableGuidance[7], truth[0], truth[1], truth[2], truth[3], truth[4]                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

## (d) Оставленные предупреждения

Нет: последняя проверка прошла без единого WARN и ERROR. По пути исправлены временные предупреждения: пропавшие имена («Мира», «Сева», «Леон», «Орен», «Эльда», «Лея», «Борис»), заголовки в «…» и минимальная длина двух текстов маршрутов.

## (e) Что не удалось в пределах существующих полей

- README в патч не входит. Его строки о классах героев («воин, плут, жрец и волшебник») и о «сюжетном двигателе» нужно поправить вручную; в самой книге классы теперь везде «на листе героя».
- F27 закрыт лишь частично: три бокса подряд в начале первого вечера (`world.json#.opening`, `sessions-1.json#[0].readAloud`, бокс первой сцены) остались. Шагов и полей не удаляли, переписаны только повторы.
- Соперники-близнецы — только колорит в четырёх полях. Отдельной сцены и улики у них нет (новые ключи невозможны).
- Шаблон «вина наставника» (Эльда сняла открытки кружка, торопливая фраза) сохранён: на нём держатся улики `invitation-margin` и `signed-correction`.
- Инструмент Grep в этой сессии был недоступен, поэтому поиск шёл через `grep`/`sed` и встроенный `python3` в Bash, только на чтение. Файлы, кроме двух выходных, не писались.
- В маршруте (`table-routes.json`) вечера открытия (2) и проигранного боя (2) не сдвигались; тексты маршрута переписаны под новые факты. Копии в `book.json` обновит `spread.py`.

## Второй проход

Итоговый патч: `out/mixed-ages-2026_red-dune-post.final.json`, 385 полей (в первом проходе было 373, добавлено 12). Проверка `spread.py … --check`: «checked 385 fields: nothing written» — ни ERROR, ни WARN.

Что ещё проверено:

- Аудит в памяти: только `route-book-copy` ×5. Это копии маршрутов в `book.json`, их обновит `spread.py`.
- Совпадающих старых текстов внутри патча нет. Неизменённых полей с тем же текстом, что и у изменяемых, тоже нет.
- Каждый `play` содержит не меньше двух реплик «…» по 12+ знаков и укладывается в 260 слов.

### Исправлено (все три major и 18 minor)

1. **major — путь Севы не доходит до финала.**
   - Сева приходит до последнего звонка. Условие: под афишей дописали «кружок не выступает» либо в третьем вечере письмо Эльды вернули ему в руки.
   - Письмо кружку, которое везли до финиша (или которое оставила у себя Эльда), вручают ему в первой сцене восьмого вечера.
   - Если Сева не пришёл, письмо явно уходит в «вернуть» с пометкой «не застали» как незавершённое поручение.
   - Третья сцена показывает его у пустого стула или рисунок с «не приду».
   - Выбор третьего вечера называет эту цену.
   - Адреса: `sessions-4.json#[1].scenes[0].play`, `…steps[2].text`, `sessions-4.json#[1].scenes[2].play`, `…steps[3].text`, `sessions-2.json#[0].scenes[2].choices[1]`.
2. **major — выборы последней сцены повторяют четыре концовки.**
   - Выборы стали способами вручения: за общим столом, в тихом углу, закрытым письмом. Четвёртый выбор — что делать, если по листу выходит «Обещание с новым сроком».
   - `steps[9].when` теперь «когда итог прочитан по листу».
   - `failForward` ведёт к итогу по листу.
   - Адреса: `sessions-4.json#[1].scenes[1].choices[0–3]`, `…steps[9].when`, `…failForward`.
3. **major — оставленные в первом вечере конверты вручались без условия.** Во всех четырёх сценах «Вручите…» стало условием, и для каждой есть замена:
   - Развилка: Орен узнаёт ящик и без конверта, строка диспетчера в тетради пустая (`sessions-1.json#[1].scenes[0].play`, `…steps[1].text`).
   - Ступени: Сева видит только афишу и говорит «не приду», но альбом показывает по просьбе (`sessions-1.json#[1].scenes[1].play`, `…steps[1].text`).
   - Архив: Леон снимает с полки свой оригинал снимка (`sessions-2.json#[0].scenes[0].play`, `…steps[6].text`).
   - Оранжерея: Искра читает только записку и спрашивает «Мне ещё кто-нибудь пишет?» (`sessions-2.json#[1].scenes[0].play`, `…steps[5].text`, `…steps[6].when`, `sessions-2.json#[1].goal`).

   Лист первого вечера и так записывает, какие конверты взяты. `table-routes.json#.refusal.followup.choice` оставлен: «ограниченный набор» теперь играется.

4. **minor — вступление цитирует старую записку.** Цитата заменена текстом раздатки (`world.json#.opening`).
5. **minor — «третья часть разгадки» в четвёртом вечере повторяет архив.** Теперь сцена прямо говорит: правило повторяет архивный лист, а новое — пометка о дне праздника. Адреса: `sessions-2.json#[1].scenes[1].play`, `…steps[0].text`, `…steps[3].text`, `world.json#.truth[2]`.
6. **minor — ветка «ящик у Бориса».** Ветка убрана: ящик всегда у Миры. Довод героев решает только, останется ли на площади слово Бориса «ящик почты без схода». Адреса: `sessions-3.json#[1].scenes[1].play`, `…steps[0].text`, `sessions-3.json#[1].dmNote` (из листа убрано «у кого ящик»).
7. **minor — знание Бориса о параде.** Борис помнит парад как удачный праздник и не знает, что жителей поставили за ленту. Эльда узнаёт об этой ленте из письма. Адреса: `sessions-3.json#[1].dmNote`, `cast.json#.npcs[7].reveal`, `…npcs[7].secret`, `…npcs[4].reveal`.
8. **minor — плакат с «вчерашней» фразой.** Свежий слой теперь «Большой парад Круга!». Перекраску Борис заказал в прошлом месяце, забрать плакат попросил Эна. Адреса: `sessions-4.json#[0].scenes[0].play`, `…steps[1].text`, `cast.json#.npcs[7].secret`.
9. **minor — полдень после возврата в Ступени.**
   - Конец четвёртого вечера верен при любом пути.
   - Это условие добавлено в dmNote четвёртого вечера.
   - Тем же способом исправлен бокс пятого вечера: «До полудня остаётся совсем немного» → «Солнце… стоит высоко».
   - Адреса: `sessions-2.json#[1].ending`, `sessions-2.json#[1].dmNote`, `sessions-3.json#[0].readAloud`.
10. **minor — три пути тайны Миры.** Путь теперь один: Мира сама карточку не выкладывает. Без броска её сравнивает герой; если не сравнил никто, подпись находит Борис в шестом вечере. Адреса: `sessions-1.json#[0].scenes[0].steps[7].text`, `…failForward`.
11. **minor — строка Рады.** Её строка теперь в гостевом листе из архива Леона, а не в тетради. Адреса: `sessions-4.json#[1].scenes[1].play`, `…steps[3].text`.
12. **minor — утренняя реплика Миры на закате.** Адреса: `sessions-3.json#[1].steps[2].line`, `…steps[2].when`, `sessions-3.json#[1].readAloud`, `sessions-3.json#[0].ending`.
13. **minor — отказ от посредничества и запечатанный ответ Леона.** Обе ветки доведены до финала: `sessions-4.json#[1].scenes[0].steps[3].when`, `…play`.
14. **minor — ставка Таи в финале.** Если отказ не довезли, Борис объявляет с рамы её доклад и экскурсию, а стул Таи пустует. Адреса: `sessions-4.json#[1].scenes[0].steps[5].text`, `…play`. В лист шестого вечера добавлено «довезён ли отказ Таи».
15. **minor — речь Бориса раньше находки квитанции.** В `steps[0].line` оставлено только требование ящика. Речь об отце перенесена в `sessions-3.json#[1].scenes[1].steps[3].line`, а `steps[3].text` говорит «когда квитанция открыта». У `steps[1]` (шаг улики) поля `line` нет, поэтому выбран следующий шаг-разговор Бориса.
16. **minor — две причины снятых открыток.** Обе соединены: «ради сцены и сказала при всех, что они „не для серьёзной оранжереи“». Адреса: `world.json#.truth[1]`, `cast.json#.npcs[4].knows[2]`.
17. **minor — порядок «оранжерея раньше архива».** В dmNote второго вечера сказано, где Эльда пишет записку: `sessions-1.json#[1].dmNote`.
18. **minor — Ася и парад.** Бабушка закрывает ставни, когда через двор идёт музыка, а почему, не рассказывает. Адреса: `cast.json#.heroes[0].hook`, `world.json#.truth[1]`.
19. **minor — общие связи Мира, Феди, Леви.** Связи переписаны на конкретные: `cast.json#.heroes[3].bond`, `…heroes[5].bond`, `…heroes[6].bond`.
20. **minor — приветствие открытки Искры.** Теперь оно подходит к любому адресу: `handouts.json#[5].text`.
21. **minor — длина четырёх play.** Убраны реплики, которые повторяют шаги: таблички «сюда» (в play осталось одно слово ради заголовка), «Склад примет щиты…», журнал Миры, «Они не сердятся…». Сокращена реплика Орена. Все play укладываются в 260 слов.

### Отклонено

- В находке 5 предлагалось затронуть и правило карточки Круга «Отказ адресата, записанный его словами, засчитывается как точная доставка» (`handouts.json#[1].text`). Правило оставлено. Это правило счёта ленты, а не смысл поручения Эльды: стол знает с первого вечера, как засчитают отказ, но не знает, хотела ли Эльда отказов. Это открывается по частям. Без правила белая лента теряет определение.

### Предупреждения

Нет. Временные предупреждения второго прохода исправлены: «Мира» в двух полях первого вечера и в play шестого, заголовок «сюда» в play второго вечера.

## Третий проход

Патч: `out/mixed-ages-2026_red-dune-post.fix.json`, 36 полей. Каждый новый текст написан поверх нынешнего текста в источниках рабочей копии.

Проверка `spread.py … --check`: «checked 36 fields: nothing written», ни ERROR, ни WARN. Остальные проверки:

- аудит в памяти на исправленных источниках чист, бокс каждой из 24 сцен укладывается в 60–120 слов;
- совпадающих нынешних текстов внутри патча нет;
- неизменённых полей с таким же текстом в книге нет;
- в каждом изменённом `play` не меньше двух реплик «…» по 12+ знаков.

Вердикты проверяющего: F01 и F06 подтверждены как major; F04, F07, F12 подтверждены частично и остаются major; остальные находки F01–F13 понижены до minor.

### Исправлено

- **F01** (major, тайна четвёртого вечера раскрыта в третьем):
  - Эльда больше не знает причины возвратов: «Я ни разу не получила от Искры ни строчки. Не знаю, писал ли он вообще…»;
  - причину герои находят по штампу сами;
  - правило «пока дом закрыт, смотритель его не покидает и отдаёт письма только почте» объясняет, почему Искра не ответил Тае у двери. Тая оставляла снимки на рассвете, пока зал заперт;
  - вторая реплика Искры больше не повторяет первую (попутно закрывает часть F19).

  Поля:
  - `sessions-2.json#[0].scenes[2].play`, `…scenes[2].steps[6].line`;
  - `sessions-2.json#[1].goal`, `sessions-2.json#[1].scenes[1].steps[7].line`;
  - `sessions-2.json#[1].scenes[2].play`, `…scenes[2].steps[0].line`;
  - `cast.json#.npcs[5].knows[3]`.

- **F02** (minor, нет повода у письма лестницы; не названо, кто спросил жителей). Утром, уходя в Гавань, Лея рассказала лестнице о посылке Эльды и о плане парада. Жители писали всем подъездом и отдали конверт Эну, который шёл встречным. Поля: `cast.json#.npcs[8].knows[2]`, `sessions-3.json#[1].scenes[2].play`, `…scenes[2].steps[0].text`.
- **F04** (major, у всех один узел «записали выступать — отказывается»): исправлено частично. Лея больше не отказывается от сцены: «Придёт — я с ней хоть на сцену выйду, мне не страшно». Это сталкивает её желание с нежеланием Таи. Поле: `sessions-3.json#[1].scenes[0].steps[11].line`. Остальное — см. «Пропущено».
- **F06** (major, финал решает любой конверт «не застали»):
  - Итог теперь читается по новому порядку: сначала кульминация. Если ответ северной лестницы не вручён Эльде целиком или парад всё ещё идёт через двор, условия последнего адресата не выполнены, и итог — «Обещание с новым сроком».
  - Дальше «Ответ вместо возвращения»: Леон закрыл переписку, и вдобавок Сева или Лея отказались от встречи. Одного поспешного ответа теперь мало.
  - Дальше решает план Гавани: маленькие столы или почтовый финиш — «Пять маленьких чаепитий», общий чай — «Стол с запасным местом».
  - Конверты «не застали» итог не меняют: Мира вписывает их в расписку строкой «вернуть».
  - `requires` всех концовок не тронуты.

  Поля: `sessions-4.json#[1].scenes[1].play`, `…steps[8].text`, `…steps[6].text` (устаревшее «выбирается … финал»), `sessions-4.json#[1].dmNote`, `sessions-4.json#[1].scenes[0].play`.

- **F07** (major):
  - Старый анонс из архива теперь доходит до Гавани. Борис кладёт его копию на скамью: «Вот, традиция!» — и без датированной поправки площадь ему верит.
  - Рисунок Таи с её отказом — довод: Борис сам вычёркивает экскурсию.

  Поля: `sessions-3.json#[1].scenes[1].steps[8].when`, `…steps[8].text`, `…steps[2].text`, `…play`.

- **F08** (minor, вариант «закрытым» противоречит следующей сцене; правило вскрытия ни на что не влияет):
  - Конверты лежат в наружном кармане, и Мира выдаёт их по описи. Цена закрытого ящика — снимки и чашку до архива никто не видит.
  - Правило вскрытия в седьмом вечере решает, читает ли Лея вслух у стола (Эн узнаёт про свой плакат) или одна у поручня.

  Поля: `sessions-1.json#[0].scenes[0].steps[5].text`, `sessions-4.json#[0].scenes[2].steps[0].text`, `…scenes[2].play`.

- **F09** (minor, дыра с плакатом). Борис читает старый слой, «если плакат привезли». Поля: `sessions-4.json#[1].scenes[0].play`, `…steps[5].text`.
- **F10** (minor, память Ники противоречит истине). Ника помнит только пустой стол, «почему — не помнит». В седьмом вечере она узнаёт подписи и вспоминает, что сама стояла за лентой. Поля: `sessions-2.json#[0].scenes[0].play`, `…steps[6].text`, `sessions-4.json#[0].scenes[2].play`.
- **F12** (major, Борис уступает с первой просьбы):
  - Парад в Гавани Борис отменяет, только если кто-то из героев встанет и сам объяснит собранию, за что Гавань платила.
  - В саду при чтении письма на публике Борис упирается: «При всех меня судить? Парад пойдёт, как заказан».
  - Если письмо ему не показали, парад уходит с последним звонком, и это ведёт к «Обещанию с новым сроком».

  Поля: `sessions-3.json#[1].scenes[1].steps[3].topics[1].say`, `…steps[2].text`, `…play`, `sessions-4.json#[1].scenes[0].play`, `…steps[5].text`.

- **F14** (minor, ложные утверждения в концовках). В концовке седьмого вечера «старая надпись уже не тайна» заменено на «старая буква… темнеет под лампой». В концовке второго вечера «в сумке лежит первый ответ» стало «первая запись тетради», а развилка про афишу убрана. Поля: `sessions-4.json#[0].ending`, `sessions-1.json#[1].ending`.
- **F15** (minor, синяя лента «за этот участок» противоречит правилу «на всю команду»). Теперь везде: «синей ленты команде уже не видать». Поля: `sessions-3.json#[0].scenes[1].choices[2]`, `…scenes[1].play`, `…scenes[1].steps[0].text`, `sessions-3.json#[0].consequences[1].then`, `sessions-4.json#[1].consequences[2].then`.
- **F21** (minor, письмо Орена не существует на запасном пути). Орен догоняет курьеров у ворот с письмом. Поля: `clues.json#[2].fallback`, `cast.json#.npcs[1].knows[3]`.

### Пропущено (в отчёт владельцу)

- **F03** — середина трижды даёт одно правило. Нужна перестройка середины вокруг стола: другая цель вечеров 3–5 и новые находки.
- **F04** (остаток) — по-разному развести желания Севы, Таи и лестницы значит менять суть их сцен и то, что доказывают улики «Поле рядом с приглашением» и «Ответ северной лестницы». Это перестройка персонажей.
- **F05** — один голос методички у разных НИП. Стилистическая правка многих реплик и раздаток, к категориям третьего прохода не относится.
- **F09** (остаток) — «Лист вечеров» как раздатка для мастера требует новой раздатки.
- **F10** (остаток) — нить Феди в финале не продолжается. Это не противоречие, а новая сюжетная отдача; свой момент у Феди есть в третьем вечере.
- **F11** — цепь «адресат выбирает следующий адрес» и трудное письмо самих героев. Нужна перестройка маршрута и новые шаги.
- **F13** — три бокса подряд в первом вечере. Это темп и шлифовка, а не противоречие.
- **F16, F17, F18, F19** (кроме сделанного в F01), **F20**:
  - F16–F18 — язык и стиль: «ты/вы», двусмысленное «кружку», мелкая грамматика;
  - F19 — частота «девятнадцать лет»;
  - F20 — новая механика вместо боёв и разные карты (числа и раскладки).

### Предупреждения

Нет. Временные WARN «имя пропало» (Тая, Лея) исправлены по ходу.

## Четвёртый проход

Патч: `v5/out/mixed-ages-2026_red-dune-post.fix2.json`, 23 поля, написан поверх текущего текста рабочей копии (третий проход уже в ней). `requires` всех концовок не тронуты: по указанию координатора текст подстроен под них, а не наоборот.

### Новые проблемы проверяющего

1. **major — порядок чтения итога противоречит `requires`**. Сделано. Новый порядок:
   - **«Обещание с новым сроком»**, если выполнено одно из условий:
     - не выполнены условия последнего адресата: ответ северной лестницы не вручён Эльде целиком или парад идёт через их двор;
     - не завершено поручение команды: взятый командой конверт вернулся «не застали» (например, письмо кружку, когда Сева не пришёл) или искажённое условие не исправили до подписи;
     - группа сама остановила цепь: вернула неподтверждённое или назначила новый срок (выборы первой сцены восьмого вечера).
   - **«Ответ вместо возвращения»**, если хотя бы один адресат закрыл переписку (Леон: «Писать мне больше не нужно»), ответ вручён без смягчения и отправитель принял границу. «И вдобавок Сева или Лея» убрано. Добавлено явно: отказ от сцены или встречи (Сева, Лея) переписку не закрывает.
   - **План Гавани.** Маленькие столы или почтовый финиш дают «Пять маленьких чаепитий», общий чай даёт «Стол с запасным местом».
   - **Конверты, оставленные на почте в первом вечере.** Это не поручения команды: Мира вписывает их строкой «вернуть», итог они не меняют. Так сохранён главный пример F06: честный выбор первого вечера не решает финал за семь вечеров.
   - **Ветка «всё вручено, но парад прошёл».** У `endings[3].outcome` появилась своя причина: «невыполненное условие адресата записывают в расписку его словами».
   - **Поспешный ответ Леона.** Совет проверяющего перевести его в строку расписки не принят: в этой книге «Писать мне больше не нужно» звучит только тогда, когда Леона торопили. Иначе «Ответ вместо возвращения» стал бы недостижим, и вышло бы новое расхождение с `requires`. Кульминация по-прежнему читается первой, а условие «вручён без смягчения, отправитель принял» решается в восьмом вечере.

   Поля:
   - `sessions-4.json#[1].scenes[1].play` — порядок; сокращены повторы шагов, деталь о двоих с лестницы осталась в третьей сцене;
   - `sessions-4.json#[1].scenes[1].steps[8].text`;
   - `sessions-4.json#[1].dmNote`;
   - `sessions-4.json#[1].scenes[0].play` и `…steps[2].text` — конверт, который везла команда и который вернулся «не застали», — незавершённое поручение;
   - `world.json#.endings[3].outcome`;
   - `sessions-4.json#[1].consequences[1].if` — «невручённые письма из сумки команды»;
   - `sessions-2.json#[0].scenes[2].choices[1]` и `…steps[7].text` — цена «везти письмо кружку до финиша» видна заранее: если Сева не придёт, поручение останется незавершённым.

2. **minor — желание Леи не разыграно**. Сделано. Если Тая и Лея встречаются в саду, Лея зовёт Таю к раме: «Выйдешь со мной? Мне не страшно». Тая отвечает: «Не выступаю. А чай — да». Лея при всех соглашается и садится рядом, то есть отказ от сцены — не отказ от дружбы. Поля: `sessions-4.json#[1].scenes[2].steps[3].text`, `…scenes[2].play`. Строка «встретилась ли с ней Лея» добавлена в `dmNote`.
3. **minor — откуда Лея знает про запечатанный конверт**. Сделано: «днём с рейсом ей пришла записка: конверт у Эна…». Реплика теперь явно её: «Лея: «Запечатан…»». Поля: `sessions-3.json#[1].scenes[2].play`, `…scenes[2].steps[0].text`, `cast.json#.npcs[8].knows[2]`.
4. **minor — цена закрытого ящика мнимая; конверты «в ящике»**. Сделано.
   - Цена: «ящик едет закрытым… сквозь плёнку видны только опись, верхний снимок и бок чашки, а остальных фотографий стола до архива никто не увидит».
   - В `statement` личные конверты теперь «в наружном кармане под шпагатом». Что доказывает улика, не изменилось.
   - «Надпись на дне чашки» из совета проверяющего не добавлена: такой детали в книге нет, и это была бы новая находка.

   Поля: `sessions-1.json#[0].scenes[0].steps[5].text`, `clues.json#[1].statement`.

5. **minor — проверка и выбор [0] отменяют парад без цены**. Сделано, Сл 12 сохранена.
   - Проверка: «успех помогает Борису понятно объявить изменение… а парад через двор он отменяет, только если герой встал с места и сам объяснил собранию, за что Гавань платила».
   - Выбор [0]: «кому-то из героев придётся встать и объяснить собранию, за что Гавань платила».

   Поля: `sessions-3.json#[1].scenes[1].check`, `sessions-3.json#[1].scenes[1].choices[0]`. `steps[2].text` уже содержал это правило и не менялся.

### Крупные замечания со статусом «частично»

- **F01 — сделано.**
  - Эльда больше не называет половину причины: «почта закрыла ящик оранжереи вместе с ней» убрано. Строка «пусть дом снова принимает письма» осталась: на ней держатся ещё четыре поля книги.
  - Механизм возврата объяснён правилом почты: без обратного адреса письмо в рейс не берут, потому что «не застали» вернуть было бы некуда. Поэтому почта возвращала письма Искры прямо у двери, не отправив. Штамп «возврат: дом закрыт, обратного адреса нет» теперь читается буквально и не тронут.

  Поля: `sessions-2.json#[0].scenes[2].play` и `…steps[6].line` (одна новая реплика в обоих), `handouts.json#[11].text`, `clues.json#[8].statement`, `cast.json#.npcs[5].secret`.

- **F04 — остаток не сделан.** Развести Севу, Таю и северную лестницу по разным желаниям значит менять суть их сцен и то, что доказывают улики «Поле рядом с приглашением» и «Ответ северной лестницы». Это перестройка персонажей, решение владельца. Новое желание Леи теперь разыграно (новая проблема 2).
- **F06, F07, F12** проверяющий признал исправленными. F06 затронута новой проблемой 1, см. выше.

### Проверки

- `spread.py … fix2.json --check`: «checked 23 fields: nothing written». Ни ERROR, ни WARN.
- Временные ERROR и WARN по ходу исправлены:
  - play восьмого вечера превысил 1800 знаков, сокращён до 1734;
  - «имя пропало» (Лея, Сева, Мира) и «название пропало» («не застали») возвращены.
- Проверки в памяти:
  - DUP-OLD и COPY-LEFT пусты;
  - в каждом изменённом play от 3 до 11 реплик «…» длиной от 12 знаков;
  - audit книги после патча без находок;
  - зачитываемые тексты сцен: 24 из 24 в пределах 60–120 слов (не менялись).
- Нет «ДМ» и нет перечня «воин, плут, жрец и волшебник».

### Предупреждения

Нет.

## Пятый проход

Патч: `v5/out/mixed-ages-2026_red-dune-post.fix5.json`, 16 полей, написан поверх текущего текста рабочей копии (четвёртый проход уже в ней). `requires` концовок не тронуты. Каждое утверждение проверяющего сверено с источником; все три новые проблемы подтвердились.

### Новые проблемы второго проверяющего

1. **Выбор третьего вечера «везти письмо кружку до финиша» решает финал** — сделано.
   - Проверено: если кружок оставили на афише, Сева приходит в сад, только если письмо Эльды вернули ему в руки в третьем вечере (`sessions-4.json#[1].scenes[0].play`, `sessions-1.json#[1].consequences[1].then`). Значит, выбор «везти до финиша» при неисправленной афише закрепляет «Обещание с новым сроком».
   - По указанию координатора выбор теперь прямо говорит это столу: «а придёт он, только если во втором вечере под афишей дописали «кружок не выступает»; иначе письмо вернётся «не застали»… и итогом кампании станет «Обещание с новым сроком»».
   - В шаге добавлено «Скажите это столу до выбора».
   - Поля: `sessions-2.json#[0].scenes[2].choices[1]`, `…steps[7].text`, `…play`.
   - Тот же принцип применён к выборам восьмого вечера, которые после четвёртого прохода останавливают цепь: «Вернуть неподтверждённые поручения» и «Согласовать новый срок». Теперь они говорят «по листу выйдет «Обещание с новым сроком»». Поля: `sessions-4.json#[1].scenes[0].choices[1]`, `…choices[2]`, `…steps[7].text`.
   - Вопрос владельцу остаётся: считать ли письмо кружку «частью поручений» из `requires` или вести его строкой расписки, как конверты первого вечера.
2. **Тая в саду при пустом стуле; публичность встречи** — сделано.
   - Лея зовёт Таю к раме только в ветке «Тая в саду (её отказ Борису довезли)». В этой ветке Борис вычёркивает её доклад и не объявляет его с рамы.
   - Если стул Таи пустует, Лея после звонка уходит к ней в тихое место, как Тая просила в письме «Чай без доклада».
   - «При всех» осталось только там, где Тая пришла сама.
   - В `play` для места сокращена фраза о первой чашке чая; смысл сохранён, длина 1795 знаков.
   - Поля: `sessions-4.json#[1].scenes[2].steps[3].text`, `…scenes[2].play`.
3. **Конверты то внутри ящика, то снаружи** — сделано, выбрано одно место: снаружи, под шпагатом. Это нужно, чтобы вариант «везти ящик закрытым» работал.
   - Раздатка: «ВНУТРИ: фотографии стола, глиняная чашка, тетрадь для ответов. ПОД ШПАГАТОМ: четыре личных конверта».
   - Конец первого вечера: «под его шпагатом».
   - Улика: в appearance «под ним — четыре надписанных конверта», в statement «снаружи, под шпагатом». Что улика доказывает, не изменилось.
   - Шаг: «лежат снаружи, под шпагатом». Слова «наружный карман» убраны: в прозрачном кармане видны опись и снимок, конвертов там нет.
   - Поиск по книге нашёл ещё три места, где конверты лежали «внутри». Там «Внутри» и «в ящике» заменены на «В ней» и «В посылке»: pitch, truth[0] и слух в кармане мастера.
   - Поля: `handouts.json#[0].text`, `sessions-1.json#[0].ending`, `clues.json#[1].appearance`, `clues.json#[1].statement`, `sessions-1.json#[0].scenes[0].steps[5].text`, `world.json#.pitch`, `world.json#.truth[0]`, `pocket.json#.rumours[1].note`.

### Прежние пункты

- **F01, новые 1, 2, 3, 5 четвёртой проверки** — закрыты, не трогал.
- **Новая 4 четвёртой проверки** (место конвертов) — закрыта пунктом 3 выше.
- **Остаток F04** — не сделан, причина прежняя: перестройка персонажей и того, что доказывают улики, решение владельца.
- **Путь с торопливым Леоном.** Он сужает финал: «Писать мне больше не нужно» исключает «Стол с запасным местом» и «Пять маленьких чаепитий». Но это не выбор из списка, а поведение за столом, и проверяющий его не отметил. Оставлено как вопрос владельцу вместе с вопросом о письме кружку.

### Проверки

- `spread.py … fix5.json --check`: «checked 16 fields: nothing written». Ни ERROR, ни WARN.
- DUP-OLD и COPY-LEFT пусты.
- В двух изменённых play по 6 реплик «…» длиной от 12 знаков; длина 1397 и 1795.
- audit книги после патча без находок.
- Зачитываемые тексты сцен: 24 из 24 в пределах 60–120 слов (не менялись).
- Нет «ДМ».

### Предупреждения

Нет.
