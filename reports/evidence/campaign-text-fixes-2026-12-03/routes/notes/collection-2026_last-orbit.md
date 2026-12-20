# collection-2026/last-orbit — маршруты стола

Ссылки (refs.json): `discovery.chapter` 2 → 3 — «Страница журнала Двадцатого» впервые появляется в вечере 3 (sessions-2.json#[0].clues); `refusal.followup.location` → block-b — выбор ночлега Т-20-00 решается на вечерней перекличке в блоке Б (sessions-1.json#[0].scenes[2]); `defeat.followup.location` → communal-mess — Якова и Розу узнают за Длинным столом (sessions-2.json#[0].scenes[1].play).

- table-routes.json#.decision — исход решает, кто из вышедших на обшивку на борту «Инея» к сирене; спутники — Эш, Яков, Роза, место есть инспектору; недоведённых конвой заводит в шлюз 3 живыми (world.json#.endings[0–2].requires, world.json#.truth[7], encounters.json#[3].objective, world.json#.themes[3]).
- table-routes.json#.refusal.choice — цель вечера 1: решить, что делать с лишним номером Т-20-00; перевод назначен на день 8 (sessions-1.json#[0].goal, clues.json#[0].statement).
- table-routes.json#.refusal.ending — отвернувшийся экипаж: Эш в конце строя, утром дня 2 «не на месте» +1; отчёт подшит на третий день, Эш в нём «нулевой» зачинщик, повреждение Двадцатого — первое действие мятежа; строк комендант не меняет (sessions-1.json#[0].scenes[0].failForward, sessions-1.json#[0].consequences[0], world.json#.truth[2], world.json#.truth[3], cast.json#.npcs[0].boundary).
- table-routes.json#.refusal.followup.choice — на вечерней Кая требует решить, где спит Т-20-00: камера экипажа или наблюдение у Ханы (sessions-1.json#[0].scenes[2].play, sessions-1.json#[0].scenes[2].choices[0–1]).
- table-routes.json#.discovery.choice — фраза Эша совпадает с вызовом; страница журнала лежит у Адели в папке девятнадцать (clues.json#[2].statement, clues.json#[7].discovery, cast.json#.npcs[2].knows[4], sessions-2.json#[0].scenes[1].play).
- table-routes.json#.discovery.inference — «Пломба по устному приказу коменданта. На борту парома 31 человек. Э. Лар»; Эш сам позвал «Стриж» (clues.json#[7].statement, clues.json#[2].statement, world.json#.truth[0]).
- table-routes.json#.discovery.ending — Эш рассказывает сам, если его не гонят; Адель о его записи: «Подшивают то, что было. Это было» (cast.json#.npcs[7].reveal, sessions-2.json#[0].scenes[1].play, world.json#.truth[0]).
- table-routes.json#.discovery.followup.choice — пломба в окне 3 датирована 03:10, «Стриж» подошёл в 05:40 (clues.json#[5].statement, clues.json#[5].discovery).
- table-routes.json#.defeat.cost — цель обыска — не отдать книжку лиц; бой +2 палочками к утренней дня 3; без книжки прикрытие узнанных недоступно (encounters.json#[0].objective, sessions-1.json#[1].scenes[2].check, sessions-1.json#[1].consequences[0]).
- table-routes.json#.defeat.ending — Мир за ночь рисует десять лиц, среди них Яков и Роза, путь В идёт через его рассказ; комендант записывает журнал уничтоженным экипажем (sessions-1.json#[1].scenes[2].failForward, sessions-1.json#[1].scenes[2].play).
- table-routes.json#.defeat.followup.choice — за Длинным столом Мир по книжке узнаёт Якова и Розу (sessions-2.json#[0].scenes[1].play, items.json#[0].use).
- table-routes.json#.chapters[0].choice — «Эш спит в камере экипажа: Бор или Севра встают рядом с ним» (sessions-1.json#[0].scenes[2].choices[0]).
- table-routes.json#.chapters[0].result — Кая пишет его в камеру экипажа; ночью Эш: «Я вас позвал» (sessions-1.json#[0].scenes[2].check, sessions-1.json#[0].ending).
- table-routes.json#.chapters[1].choice — честный ответ Кае о Двадцатом (sessions-1.json#[1].scenes[0].choices[2]).
- table-routes.json#.chapters[1].result — поправка «прикомандирован к экипажу до выяснения», услуга дня −1 (sessions-1.json#[1].consequences[3]).
- table-routes.json#.chapters[2].choice — сказать Арону правду о риске: сколько людей, когда и что за ними (sessions-2.json#[0].scenes[1].choices[1]).
- table-routes.json#.chapters[2].result — в вечере 6 он даёт запасной баллон и стук без нового разговора (sessions-2.json#[0].consequences[1]).
- table-routes.json#.chapters[3].choice — Адель: «Своё дело просите как люди или как номера?» (sessions-2.json#[1].scenes[2].play, clues.json#[14].discovery).
- table-routes.json#.chapters[3].result — папка двадцать, «Принято, день три, 18:10», события дней 5–8; копию Адель отдаёт Севре (sessions-2.json#[1].scenes[2].play, clues.json#[14].statement).
- table-routes.json#.chapters[4].choice — увести Эша в дверь лазарета, когда Хана её откроет (sessions-3.json#[0].scenes[1].choices[1], encounters.json#[1].objective).
- table-routes.json#.chapters[4].result — «Увели Эша в дверь без ударов — +1, ✗ и трещина (Хана видела)»; за западную дверь конвой не преследует (encounters.json#[1].objective, encounters.json#[1].tactics).
- table-routes.json#.chapters[5].choice — Мир пишет заявление на Вельда и Лоус, конверты рядовым (sessions-3.json#[1].scenes[0].choices[1], sessions-3.json#[1].consequences[0].if).
- table-routes.json#.chapters[5].result — утром дня 7 ответ вручают лично: внутри строка 8, путь А открыт (sessions-3.json#[1].consequences[0].then, sessions-4.json#[0].scenes[0].play).
- table-routes.json#.chapters[6].choice — отдать Илоне копию в 09:00 в Тихом лазарете (sessions-4.json#[0].scenes[0].choices[0], sessions-4.json#[0].scenes[0].play).
- table-routes.json#.chapters[6].result — «Я не подпишу это»; после осмотра в 15:00 Илона остаётся на борту «Инея» (sessions-4.json#[0].scenes[0].play, sessions-4.json#[0].consequences[1]).
- table-routes.json#.chapters[7].choice — «по строке»: на перекличку перевода, Прощальный причал (sessions-4.json#[1].scenes[0].choices[0], sessions-4.json#[1].scenes[1].play).
- table-routes.json#.chapters[7].result — по знаку Эша или Севры экипаж срывается, охрана отходит к стенам, как по разметке (sessions-4.json#[1].scenes[1].play).

Проверка spread.py --check: 0 ошибок, 3 предупреждения «standard minimum 45» для refusal/discovery/defeat ending — бриф задаёт для маршрутов ≤ 40 слов, предупреждения намеренные. routes.py --check с refs.json: 0 проблем.
