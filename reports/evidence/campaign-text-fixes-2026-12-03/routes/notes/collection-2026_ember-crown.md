# collection-2026/ember-crown — маршруты стола: основания

Ссылки (ключи и номера) не менялись: обе улики находки появляются в вечер 1, бой «Крюки на зубцах» — вечер 1, место `north-gate` для продолжения отказа верно; refs = {}.

- table-routes.json#.decision — финал решает, встанет ли «Серый молот» на Коронных ступенях и впустят ли соседей криком «В ворота!»; знамя на ступенях даёт «Уход по Камышовой» или «Пощаду», победа оплачивается соседями, отданным кварталом или рабочими Журны (world.json#.endings[0–2], sessions-4.json#[1].goal, sessions-4.json#[1].scenes[2].play).
- table-routes.json#.refusal.choice — если партия уходит к домам, семьи слободы получают проводников к выходу, а выход из слободы в город один — Колодезный переулок (encounters.json#[0].peaceful, world.json#.locations[9].description, sessions-2.json#[1].scenes[0].readAloud).
- table-routes.json#.refusal.ending — штурмовики занимают незащищённые зубцы; каждая лестница, стоящая после раунда 4, — «Восток −1», старт Востока 3, 0 — прорван, серая фишка — на прорванном участке (encounters.json#[0].peaceful, encounters.json#[0].objective, sessions-1.json#[0].dmNote, world.json#.tableGuidance[0]).
- table-routes.json#.refusal.followup.choice — Угольная сотня ночью ушла к Северным воротам; спросить Харвена, где она, — он показывает дощечку (sessions-1.json#[0].scenes[0].play, clues.json#[1].discovery, sessions-1.json#[0].scenes[2].play).
- table-routes.json#.discovery.choice — клеймо «К-Ж» на наконечниках и дощечка Харвена находятся в вечер 1 (clues.json#[0].discovery, clues.json#[1].discovery).
- table-routes.json#.discovery.inference — квартирмейстер Риорда вперёд оплатил мастерским Журны наконечники в ту весну, когда маршал закрыл дороги; Харвен сам снял Угольную сотню к воротам и держит Рынок и слободу «до востребования»; предателя среди защитников нет (clues.json#[0].statement, clues.json#[1].statement, world.json#.truth[0], world.json#.truth[4], README «Темы и границы»).
- table-routes.json#.discovery.ending — если Угольную сотню вернули на Восток, в вечер 3 Харвен кладёт план «две сотни с Рынка на ворота» на стол и ждёт слова, иначе фишки уже стоят (sessions-1.json#[0].consequences[0], sessions-2.json#[0].scenes[0].play).
- table-routes.json#.discovery.followup.choice — наконечник можно показать Журне наедине; её признание о заказе — без броска (sessions-1.json#[0].scenes[1].choices[0], sessions-1.json#[0].scenes[1].check, world.json#.locations[4].description).
- table-routes.json#.defeat.cost — каждая лестница, стоящая в конце раунда 4, — сразу «Восток −1» (старт 3, 0 — прорван); упавших героев оттаскивают к Угловой башне старики Угольной сотни, лежачих не бьют (encounters.json#[0].objective, sessions-1.json#[0].dmNote).
- table-routes.json#.defeat.ending — после боя серые знамёна отходят к Вдове, во дворе Восток ставят как «3 минус устоявшие лестницы»; чем ниже Восток к полудню вечера 4, тем больше семей слободы в проломе (sessions-1.json#[0].scenes[0].play, sessions-1.json#[0].scenes[1].play, sessions-1.json#[0].consequences[2]).
- table-routes.json#.defeat.followup.choice — после боя любой герой может поднять копьё с клеймом и взять его ко двору, к схеме Ильвары (sessions-1.json#[0].scenes[0].choices[2], sessions-1.json#[0].scenes[0].check).
- table-routes.json#.chapters[0].choice — вернуть Угольную сотню на Восток (sessions-1.json#[0].scenes[2].choices[0]).
- table-routes.json#.chapters[0].result — «Ворота −1, Восток +1»; в вечер 3 план Харвена приходит столу на решение (sessions-1.json#[0].scenes[2].play, sessions-1.json#[0].consequences[0]).
- table-routes.json#.chapters[1].choice — обещать Боруку убежище и взять лист обоза (sessions-1.json#[1].scenes[1].choices[0]).
- table-routes.json#.chapters[1].result — укрытый Борук в вечер 4 узнаёт ленту гонца, в вечер 5 открыто идёт к обломкам за сумкой (sessions-1.json#[1].consequences[0], clues.json#[7].discovery).
- table-routes.json#.chapters[2].choice — отвергнуть план Харвена и послать пару на Холм Знамён (sessions-2.json#[0].scenes[0].choices[1], sessions-2.json#[0].scenes[0].choices[2]).
- table-routes.json#.chapters[2].result — сотни остаются на Рынке; пара Холма в ночь 3 «за стеной», в вечер 6 условия соседей уже записаны (sessions-2.json#[0].scenes[0].play, sessions-2.json#[0].consequences[1]).
- table-routes.json#.chapters[3].choice — утром увести семьи слободы в приют Радеи (sessions-2.json#[1].scenes[0].choices[0]).
- table-routes.json#.chapters[3].result — стена падает в полдень при любой игре; уведённые утром семьи дают в «Проломе у Угольной башни» на одну группу меньше (world.json#.truth[3], sessions-2.json#[1].scenes[2].play, sessions-2.json#[1].dmNote).
- table-routes.json#.chapters[4].choice — прочитать полный текст пощады на Рынке и в Мастерских (sessions-3.json#[0].scenes[3].choices[0]).
- table-routes.json#.chapters[4].result — «Рынок +1, Мастерские +1», прорванным не даётся; полный текст прибит к створу ворот (sessions-3.json#[0].consequences[0]).
- table-routes.json#.chapters[5].choice — в бою «Гвардия в проходной» гвардейцы идут клином к корыту, где остывает цепь (sessions-3.json#[1].scenes[2].play, sessions-3.json#[1].scenes[2].choices[0]).
- table-routes.json#.chapters[5].result — цепь цела — «Мастерские +1»; у упавшего гвардейца приказ о горне, Журна: «Ему нужны не стены. Ему нужны мы» (sessions-3.json#[1].scenes[2].play, clues.json#[9].statement).
- table-routes.json#.chapters[6].choice — колонна Мейры уходит по Камышовой дороге, пара героев ведёт её и ночью за стеной (sessions-4.json#[0].scenes[1].play, sessions-4.json#[0].scenes[1].choices[0]).
- table-routes.json#.chapters[6].result — «Рынок −1», семьи Рынка и Пристани выведены, в битве — носильщики Мейры (sessions-4.json#[0].consequences[1]).
- table-routes.json#.chapters[7].choice — держать Коронные ступени и крикнуть «В ворота!», когда арка пуста (sessions-4.json#[1].scenes[2].choices[0], sessions-4.json#[1].scenes[2].choices[1]).
- table-routes.json#.chapters[7].result — при пустой арке и крике «В ворота!» соседи входят и держат арку; цена «соседи» берётся, только если их не впустили за арку (sessions-4.json#[1].scenes[2].play, world.json#.endings[0].cost).
