# Вдовы соляного моря — маршруты стола

Ссылки (refs.json): `discovery.clues` → knife-scars (вечер 1) + rearward-furrow (вечер 2): «Светлый шов» (вечер 3) больше не нужен, открытие стоит на вечере 2 честно; `refusal.followup.location` → dry-return; `defeat.followup.location` → three-wells. Проверено `routes.py --check`: 0 проблем.

- table-routes.json#.decision — исходы решаются полным зарядом в шов, разведённый гарпунами; «Засада» — выход на черту раньше зверя, приманка, линь к полозу; цена «Шва» — конец промысла; «свободной линии отхода» в книге нет (world.json#.endings[0], world.json#.truth[3], world.json#.truth[6], sessions-4.json#[1].goal, sessions-4.json#[1].scenes[0].choices[1], world.json#.endings[0].cost)
- table-routes.json#.refusal.choice — книга знает один отказ: стол поворачивает ладью (world.json#.tableGuidance[4], world.json#.truth[7])
- table-routes.json#.refusal.ending — разворот не обходит бой: путь к перевалу через черту, зверь на следу, финал «Застигнуты», ведущий говорит прямо, не наказывая (world.json#.tableGuidance[4], world.json#.truth[7]); «прибывает без добычи» и «вывоз людей со стоянок» убраны — стоянки пусты (sessions-1.json#[0].scenes[2].play)
- table-routes.json#.refusal.followup.choice — дошедший до Сухого перевала вернулся; малая плата за возвращение с точным рассказом (world.json#.locations[11].description, clues.json#[0].statement, world.json#.endings[2].cost)
- table-routes.json#.discovery.choice — стол сверяет кольцо обратного следа с надрезами шкуры (clues.json#[4].statement, clues.json#[1].statement)
- table-routes.json#.discovery.inference — зверь выходит на путь отхода за спину охоте; седьмая доля всегда восточная, у начала отхода, её отдают чужим; Оксинья зовёт это «доля такая», правда — выучка зверя (clues.json#[4].statement, clues.json#[1].statement, sessions-1.json#[0].scenes[1].failForward, world.json#.truth[2])
- table-routes.json#.discovery.ending — обхода нет; кольцо — первая часть рассказа следа, дальше стена Острема и платки черты (world.json#.truth[7], sessions-1.json#[1].dmNote, world.json#.truth[6], clues.json#[16].statement)
- table-routes.json#.discovery.followup.choice — на Клыке Бурь и в башне за ним читают, где и когда зверь выходил на отход (sessions-3.json#[0].goal, sessions-2.json#[1].scenes[2].play, clues.json#[11].statement)
- table-routes.json#.defeat.cost — не вынесенные бочки тонут (вода −1 за каждую), не освобождённая к концу раунда 5 шлюпка тонет, последняя с пробоиной ходит на шестах (encounters.json#[0].tactics, sessions-1.json#[1].scenes[2].check)
- table-routes.json#.defeat.ending — отряд ночует на камне ослабленным, но живым; утонувшая шлюпка — шлюпкой меньше в финале; при воде 0 степень истощения (sessions-1.json#[1].scenes[2].failForward, sessions-3.json#[1].consequences[3].then, sessions-3.json#[1].scenes[0].check)
- table-routes.json#.defeat.followup.choice — воду возвращают у Нены: +2 за работу у сосудов или долг до возвращения (sessions-2.json#[1].scenes[0].play, sessions-2.json#[1].scenes[0].check)
- table-routes.json#.chapters[0].choice — нож по старым надрезам, восточная седьмая (sessions-1.json#[0].scenes[0].choices[0])
- table-routes.json#.chapters[0].result — Оксинья ставит восьмую бочку; в вечере 4 Гордея предлагает долю за молчание (sessions-1.json#[0].scenes[0].choices[0], sessions-1.json#[0].consequences[0].then)
- table-routes.json#.chapters[1].result — верное чтение след +1, ошибка +2, кольцо находят в любом случае (sessions-1.json#[1].scenes[0].check, sessions-1.json#[1].scenes[0].failForward)
- table-routes.json#.chapters[2].choice — оттиск и пластина миром за обещание не называть Верека Гордее (sessions-2.json#[0].scenes[1].choices[0])
- table-routes.json#.chapters[2].result — при сдержанном слове Верек предупреждает на закате вечера 6 и бросает нож (sessions-2.json#[0].consequences[1].then, sessions-3.json#[1].consequences[0].then)
- table-routes.json#.chapters[3].choice — рассказать Радану про венец, спросить о мачте (sessions-2.json#[1].scenes[1].choices[0], sessions-2.json#[1].scenes[1].play)
- table-routes.json#.chapters[3].result — Радан рассказывает о Томиле («Вяжите к полозу») и уходит той же ночью к Котлу; «делёж воды у костров» в книге нет — воду покупают у Нены (sessions-2.json#[1].scenes[1].choices[0], sessions-2.json#[1].scenes[1].play)
- table-routes.json#.chapters[4].choice — вода и место Демиду до Пустой поварни; «пая» в книге нет (sessions-3.json#[0].scenes[0].choices[0])
- table-routes.json#.chapters[4].result — вода −1; Демид на борту идёт к Иве первым, Ива встаёт навстречу (sessions-3.json#[0].scenes[0].check, sessions-3.json#[0].consequences[0].then, sessions-3.json#[1].scenes[0].play)
- table-routes.json#.chapters[5].choice — условие Ивы: премия вдовьим домам (sessions-3.json#[1].scenes[1].choices[0], world.json#.truth[4])
- table-routes.json#.chapters[5].result — зуб и ящик у отряда; ночью за ним лезут люди «Чёрной Сети»; «Ива решает, открывать ли ящик» противоречило её условию (sessions-3.json#[1].scenes[1].check, sessions-3.json#[1].scenes[1].failForward, sessions-3.json#[1].scenes[2].play)
- table-routes.json#.chapters[6].choice — спасать людей Радана приманкой; выбора «оставить воду на обратную дорогу» нет (sessions-4.json#[0].scenes[1].choices[1])
- table-routes.json#.chapters[6].result — лишняя шлюпка, Радан ведёт её приманкой и клянётся вязать к полозу (sessions-4.json#[0].consequences[0].then)
- table-routes.json#.chapters[7].choice — идти на черту раньше зверя, а не в старый полукруг (sessions-4.json#[1].scenes[0].choices[1], sessions-4.json#[1].scenes[0].choices[0])
- table-routes.json#.chapters[7].result — «Засада» при рассказе следа и следе ниже 12, ведущий заранее говорит, откуда выйдет зверь; «свободного отхода» в книге нет (sessions-4.json#[1].scenes[0].choices[1], sessions-4.json#[1].scenes[1].check)

Предупреждения проверки: три окончания (refusal, discovery, defeat) короче «минимума 45 слов» стандарта — оставлены по брифу (≤ 40 слов). Слово «Тарон» сохранено в главе 2.
