# mixed-ages-2026/dream-orchestra — маршруты стола: основания

Ссылки: находка остаётся на вечере 2 (ступень моста — вечер 1, образцы Левона — вечер 2), бой «Осколки лишнего эха» — вечер 2, место продолжения отказа (Пустой просцениум) верно. Изменены два места продолжения: после находки следующий шаг книги — море (`upright-sea`), после проигранного боя — выход из карьера (`ringing-quarry`). Убраны оркестр, музыканты, партитура, «маленький состав», кулиса и потерянная поверхность — в книге их нет (критика F13).

- table-routes.json#.decision — конечная задача: исполнить выбранный поворот перед зрителями или честно показать фрагмент или остановиться; цена: видимые швы, скрытая волной середина или малый масштаб петли; отзывы выводятся из показанного (README «Двигатель истории», world.json#.endings[0–3], world.json#.truth[5], sessions-4.json#[1].scenes[2].play).
- table-routes.json#.refusal.choice — Мира предлагает поставить «Изнанку горизонта», уйти можно через белую дверь из любой сцены (world.json#.opening, sessions-1.json#[0].scenes[0].play, clues.json#[15].appearance).
- table-routes.json#.refusal.ending — сон не карает, возвращение без платы, работа остаётся на столе; берег свободен на восьмой вечер для добровольного показа, без работы показа нет (world.json#.setting, world.json#.endings[3].outcome, clues.json#[15].statement, cast.json#.npcs[0].knows[0]).
- table-routes.json#.refusal.followup.choice — вернувшийся попадает к столу эскизов; лист выдаётся, если герои приняли приглашение или решили показать собственный вариант представления (clues.json#[15].statement, handouts.json#[0].unlock, world.json#.locations[1].description).
- table-routes.json#.discovery.choice — ступень моста и два образца Левона — два независимых пути к закону; одна часть не бывает гибкой и несущей сразу (clues.json#[0].statement, clues.json#[2].statement, world.json#.truth[2]).
- table-routes.json#.discovery.inference — повтор держит, изменение гнёт, пауза открывает шов, общий повтор сшивает; гигантское кольцо нельзя вывернуть непрерывно всей гладкой несущей поверхностью (clues.json#[0].statement, clues.json#[2].statement, handouts.json#[1].text, world.json#.truth[1]).
- table-routes.json#.discovery.ending — «Это не ошибка замысла — это характер материала»; варианты: секции с видимыми швами, скрытые переходы, внешняя рама, уменьшение до петли (sessions-1.json#[1].scenes[2].play, sessions-1.json#[1].scenes[2].choices[0–2], world.json#.truth[1]).
- table-routes.json#.discovery.followup.choice — следующий вечер переносит созданную вещь над водой; белая черта сравнивается за полосой и за высокой волной Дори (sessions-1.json#[1].ending, sessions-1.json#[1].scenes[2].play, clues.json#[4].discovery).
- table-routes.json#.defeat.cost — цель встречи: донести пустую монтажную рамку к противоположному краю; любое падение — мягкая посадка на белый настил (encounters.json#[0].objective, world.json#.boundaries[2]).
- table-routes.json#.defeat.ending — карточка паузы, Левон убирает осколки; при отступлении Левон даёт обычную рамку, фактура и улики не теряются; части переносят по настилу (encounters.json#[0].peaceful, sessions-1.json#[1].scenes[1].failForward, sessions-1.json#[1].scenes[1].check).
- table-routes.json#.defeat.followup.choice — следующая сцена: поверхность на белом настиле у выхода из карьера, труппа замыкает ленту вокруг пустого центра (sessions-1.json#[1].scenes[2].readAloud, sessions-1.json#[1].scenes[2].play).
- table-routes.json#.chapters[0].choice — выбрать тяжёлый широкий контур (sessions-1.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[0].result — на мосту широкий контур требует бокового разворота; в карьере — работа с большой гранью (sessions-1.json#[0].scenes[1].play, sessions-1.json#[0].consequences[0]).
- table-routes.json#.chapters[1].choice — сохранить большой размер и отметить будущие разрезы (sessions-1.json#[1].scenes[2].choices[0]).
- table-routes.json#.chapters[1].result — поворот потребует отдельных секций; открытые секции в третьем вечере ведут над низкой водой (sessions-1.json#[1].scenes[2].choices[0], sessions-1.json#[1].consequences[1]).
- table-routes.json#.chapters[2].choice — сделать низкую полосу воды (sessions-2.json#[0].scenes[1].choices[1]).
- table-routes.json#.chapters[2].result — движение читается, канаты видны; разрезы четвёртого вечера — часть видимого рисунка (sessions-2.json#[0].scenes[1].choices[1], sessions-2.json#[0].consequences[1]).
- table-routes.json#.chapters[3].result — широкое окно: удобный проход, заметная прорезь; широкий шов — путь для эха в пятом вечере (sessions-2.json#[1].scenes[0].choices[0], sessions-2.json#[1].consequences[0]).
- table-routes.json#.chapters[4].choice — пропустить эхо через существующий широкий шов (sessions-3.json#[0].scenes[0].choices[1]).
- table-routes.json#.chapters[4].result — два жеста связаны, разрез заметнее и остаётся заметен на большом кольце (sessions-3.json#[0].scenes[0].choices[1], sessions-2.json#[1].consequences[0]).
- table-routes.json#.chapters[5].choice — выбрать большое открытое выворачивание (sessions-3.json#[1].scenes[1].choices[1]).
- table-routes.json#.chapters[5].result — назвать потерю бесшовного контура; при обещании открытого варианта генеральный проход строится по новой афише (sessions-3.json#[1].scenes[1].choices[1], sessions-3.json#[1].consequences[1]).
- table-routes.json#.chapters[6].choice — поставить большой обод с видимыми боковыми рамами (sessions-4.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[6].result — надёжный путь, открытая поддержка; полный проход без зрителей записывают со всеми несовершенствами (sessions-4.json#[0].scenes[0].choices[0], sessions-4.json#[0].scenes[1].title, sessions-4.json#[0].scenes[1].play).
- table-routes.json#.chapters[7].choice — довести большой обод через открытые секции (sessions-4.json#[1].scenes[1].choices[0]).
- table-routes.json#.chapters[7].result — золотая сторона появляется вместе с видимыми швами; финал «Золотая изнанка, открытые швы» (sessions-4.json#[1].scenes[1].choices[0], sessions-4.json#[1].consequences[0]).

Проверка: `spread.py … --check` — 0 ошибок; предупреждения: «names gone: Оста» — ложное совпадение со словами «Останемся»/«Оставляем» в старых текстах; «minimum 45» у трёх `ending` — бриф ограничивает их 40 словами. `routes.py … refs --check` — 0 проблем.
