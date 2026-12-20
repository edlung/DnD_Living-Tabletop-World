# Маршруты стола: lighthouse

Ссылки (refs.json): `discovery.chapter` 1 → 4 (Реестр правок впервые находят в вечер 4, Маршрутную пластину — в вечер 2; act-2.json#[0].clues, act-1.json#[1].clues); `discovery.followup.location` harbor → market (на обороте каталога Библиотеки — адреса Кузницы, Базара и Омба, путь библиотека → базар — «Почтовая линия»; act-2.json#[0].scenes[2].play, clues.json#[8].statement, world.json#.routes[3]). `defeat.chapter` 1 и `defeat.encounter` dock-keepers верны (бой «Смотрители причала» — вечер 1).

- table-routes.json#.decision — финал выбирают у пульта четырёх ветров: обновляемый общий Маяк со сменяемыми хранителями, сеть местных фонарей, короткая добровольная пауза с датой выключения, свой гибрид; без плана — безопасная стоянка, острова на якорных стоянках (act-4.json#[1].scenes[2].choices; act-4.json#[1].scenes[2].failForward; act-4.json#[1].consequences; handouts.json#[11].text; world.json#.truth[6]).
- table-routes.json#.refusal.choice — отказ в книге: «Герои предпочли остаться на празднике»; стол у фонтана, «Чайник» у пятого причала (act-1.json#[0].consequences[1].if; world.json#.opening; act-1.json#[0].scenes[2].play).
- table-routes.json#.refusal.ending — «Позвольте им закончить вечер. Утром Руна приносит письмо от садовника; задача ждёт, никто не погибает»; Северин сам продлевает Сохранённую минуту, задержка растёт (act-1.json#[0].consequences[1].then; world.json#.truth[1]; world.json#.truth[3]; world.json#.history[2]; clues.json#[18].statement).
- table-routes.json#.refusal.followup.choice — письмо садовника (Пома) и «Чайник» у пятого причала (act-1.json#[0].consequences[1].then; act-1.json#[1].scenes[2].choices[2]; act-1.json#[0].scenes[2].play).
- table-routes.json#.discovery.choice — дуга «ветер» на Маршрутной пластине у штурвала и пустые строки Реестра правок (clues.json#[3].appearance; clues.json#[8].appearance).
- table-routes.json#.discovery.inference — «Острова дрейфуют: наблюдение сегодняшнего ветра точнее неподвижной старой линии» + «Шесть лет в Атлас не поступают новые правки»; «знакомые дороги ведут на вчерашние острова» (clues.json#[3].statement; clues.json#[8].statement; world.json#.pitch).
- table-routes.json#.discovery.ending — кто перестал принимать правки, открывается позже (Северин, вечер 10); Маяку нужны свежие наблюдения, а не редкие драгоценности; открытый раздел «Наблюдения жителей. Можно дописывать» (world.json#.history[2]; cast.json#.npcs[0].knows[2]; act-2.json#[0].scenes[2].play; act-2.json#[0].dmNote).
- table-routes.json#.discovery.followup.choice — адреса Омба, Кузницы и Зеркального Базара у Сафры; «Почтовая линия» библиотека → базар; вечер 5 — Базар (clues.json#[8].statement; world.json#.routes[3]; act-2.json#[1].location).
- table-routes.json#.defeat.cost — «Смотрители выталкивают героев на безопасную площадь и возвращаются к воротам»; поражение — отступление или задержка (act-1.json#[0].scenes[2].failForward; world.json#.safety).
- table-routes.json#.defeat.ending — «Руна открывает служебный вход, после чего можно попробовать другой подход»; мирные пути: билет на сегодня, ручной рычаг на боку смотрителя; «Чайник» у пятого причала (act-1.json#[0].scenes[2].failForward; act-1.json#[0].scenes[2].play; encounters dock-keepers trigger).
- table-routes.json#.defeat.followup.choice — служебный вход Руны и временный билет «сегодня» (act-1.json#[0].scenes[2].failForward; act-1.json#[0].scenes[2].play; handouts.json#[1].text).
- table-routes.json#.chapters[0].choice — «Переставить ярлыки при участии грузчиков» без боя (act-1.json#[0].scenes[2].choices[1]).
- table-routes.json#.chapters[0].result — «загружают припасы и называют экипаж „временными специалистами по завтра“» (act-1.json#[0].consequences[0].then).
- table-routes.json#.chapters[1].choice — «Испытать маршрут маленьким предметом», подсказка про пустую бумажную лодочку; рисунок на карте старше полёта (act-1.json#[1].scenes[1].choices[0]; act-1.json#[1].puzzle.hints[2]; act-1.json#[1].puzzle.solution).
- table-routes.json#.chapters[1].result — «Команда проверила новый путь → позже сможет привести собственное наблюдение на совете, даже если пропустит часть островов» (act-1.json#[1].consequences[0]).
- table-routes.json#.chapters[2].choice — воду можно направить в обход датчика по старому открытому желобу (clues.json#[5].statement; act-1.json#[2].scenes[0].failForward; act-1.json#[2].scenes[1].choices[0]).
- table-routes.json#.chapters[2].result — «Сад получил устойчивый полив → на совет прибывает корзина нового сорта, названного игроками» (act-1.json#[2].consequences[0]).
- table-routes.json#.chapters[3].choice — «Написать Руне прямой вопрос»; буква Р под протоколом (act-2.json#[0].scenes[1].choices[1]; act-2.json#[0].end).
- table-routes.json#.chapters[3].result — «Она признаётся сейчас. Вечер 9 станет обсуждением ответственности, а не повторным искусственным разоблачением» (act-2.json#[0].consequences[0].then).
- table-routes.json#.chapters[4].choice — развилка вечера 5 — чьим именем назвать обход: «Назвать всех соавторов», путь показали и грузчики (act-2.json#[1].scenes[2].choices[0]; act-2.json#[1].scenes[2].play).
- table-routes.json#.chapters[4].result — «карта получит имя, а грузчики запомнят отношение»; «Только про нас не забудьте» (act-2.json#[1].scenes[2].play).
- table-routes.json#.chapters[5].choice — «Герои договорились о проверяемом плане» с Ильером (act-2.json#[2].consequences[0].if; act-2.json#[2].scenes[2].choices[3]).
- table-routes.json#.chapters[5].result — «Ильер подготовит нужные детали; это помощь с монтажом, а не автоматическая победа» (act-2.json#[2].consequences[0].then).
- table-routes.json#.chapters[6].choice — почтовые сумки Омба перепутаны, «Разобрать почту» (act-3.json#[0].scenes[0].play; act-3.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[6].result — «Помогли почте → на совет своевременно приходят ответы союзников» (act-3.json#[0].consequences[0]).
- table-routes.json#.chapters[7].choice — сова-сторож просит «окошко тишины» для своего квартала (act-3.json#[1].scenes[2].play; act-3.json#[1].scenes[2].choices[0]).
- table-routes.json#.chapters[7].result — «Учтено тихое окно → сторож пришлёт записку благодарности и первым увидит безопасный подход к Маяку» (act-3.json#[1].consequences[0]).
- table-routes.json#.chapters[8].choice — «Принять помощь с ограничениями» от Руны на совете (act-3.json#[2].scenes[1].choices[1]).
- table-routes.json#.chapters[8].result — «Руне доверили ограниченную роль → она обеспечивает связь и принимает проверку; не управляет финалом» (act-3.json#[2].consequences[0]).
- table-routes.json#.chapters[9].choice — развилка вечера 10 — роль Северина: «Пригласить Северина только как специалиста» (act-4.json#[0].scenes[2].choices[1]).
- table-routes.json#.chapters[9].result — «Он ждёт команды на конкретную операцию и признаёт ведущую роль героев» (act-4.json#[0].consequences[0].then).
- table-routes.json#.chapters[10].choice — развилка вечера 11 — устройство мира: «Обновляемый общий Маяк» со сменяемыми хранителями (act-4.json#[1].scenes[2].choices[0]; act-4.json#[1].scenes[2].play).
- table-routes.json#.chapters[10].result — «Дороги быстро открываются. Появляется обязанность регулярно собирать сведения и менять хранителей» (act-4.json#[1].consequences[0].then).
- table-routes.json#.chapters[11].choice — «Оставить корабль общим домом»; Шпуль просит написать в своей книге адрес «Дом — Чайник» (act-4.json#[2].scenes[2].choices[0]; act-4.json#[2].scenes[2].play; cast.json#.npcs[1].change).
- table-routes.json#.chapters[11].result — «Это мой первый собственный адрес»; Руна: «Корабль ваш, пока вы хотите» (act-4.json#[2].scenes[2].play).

Предупреждения проверки: «Чайнике» и «Капитан» ушли вместе с выдуманными строками (лампа «дежурных», «капитаны видят поправку»), «Чайник» остаётся в маршрутах; длина завершений 23–30 слов — по заданию (≤ 40), не по минимуму стандарта.
