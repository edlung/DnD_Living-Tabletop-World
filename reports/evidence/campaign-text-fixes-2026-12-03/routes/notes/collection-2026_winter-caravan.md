# collection-2026/winter-caravan — маршруты стола

Ссылки (refs.json): `discovery.chapter` 2 → 5 (улика «След поверх следа» впервые появляется в вечер 5, «Стая на льду» — в вечер 2; вечер 5 — вечер раскрытия); `discovery.followup.location` Дымный Разъезд → Зимовье Шерстяная Стена (следующий шаг после раскрытия — рассказать Явре в вечер 6). `defeat.chapter` 2 и `refusal.followup.location` Кедровая Кромка верны. `defeat.stakes` не тронут (ключ, не текст). Проверено: `routes.py --check` — 0 проблем; `spread.py --check` — 0 ошибок, 3 WARN «меньше 45 слов» у `refusal/discovery/defeat.ending` — это общий минимум для концовок вечеров; задание требует у маршрутов не больше 40 слов, прежние тексты были 14–18 слов.

Убраны выдуманные «обратные сани», «семьи», «колонны», «сани отрезаны на северном берегу», «переправа обходится временем», «в путь при свете», «линия раскопа».

- table-routes.json#.decision — исход решают люди, потерянные в беге; в беге бросают сани и груз, несут упавших, откапывают засыпанных; Лощина засеет столько полей, сколько ящиков донесли (world.json#.endings[0–2].requires, world.json#.endings[0].cost, sessions-4.json#[1].scenes[1].choices[3–4], sessions-4.json#[1].scenes[2].choices[0], cast.json#.npcs[7].reveal).
- table-routes.json#.refusal.choice — обоз выходит из Войлочного Двора, у каждого есть дорога назад (world.json#.opening, world.json#.setting).
- table-routes.json#.refusal.ending — Бреша, Херет и Сельда назад не уходят; Белая гонит стаю за обозом под нагруженные склоны: Скальная Полка, карниз над Белым Желобом, где ждёт обоз (cast.json#.npcs[0].boundary, npcs[3].boundary, npcs[2].boundary; world.json#.truth[2]).
- table-routes.json#.refusal.followup.choice — буран ставит обоз в круг на первом подъёме у Кедровой Кромки, где избушка Херета для застигнутых бураном (sessions-1.json#[0].scenes[0].play, world.json#.locations[2].description).
- table-routes.json#.discovery.choice — «Стая на льду»: стая бежит мимо мулов; «След поверх следа»: огромные следы шагом поверх волчьих на гребне над туром (clues.json#[1].appearance, clues.json#[8].appearance).
- table-routes.json#.discovery.inference — кто-то большой гонит стаю сзади и сверху; стая не охотится на обоз, обоз у неё на дороге; пропущенная уходит (clues.json#[8].statement, clues.json#[1].statement, clues.json#[4].statement).
- table-routes.json#.discovery.ending — Херет: «Дайте им место на широком — пробегут мимо. Как у брода»; открывается «пропустить стаю» (только на Морене), в вечер 6 есть что рассказать Явре (sessions-3.json#[0].scenes[1].play, sessions-3.json#[0].consequences[0].then, handouts.json#[8].text).
- table-routes.json#.discovery.followup.choice — Явра рассказывает о Белой, если ей рассказать про загнанную стаю или показать рисунок Севара или мерку Кеи с замером (cast.json#.npcs[6].reveal, sessions-3.json#[1].scenes[1].choices[2–3]).
- table-routes.json#.defeat.cost — проигрыш «Стаи у брода»: первый мул у тонкого льда, «Еда −2: мешки под лёд», мул цел (encounters.json#[0].objective, sessions-1.json#[1].scenes[1].play).
- table-routes.json#.defeat.ending — стая всё равно уходит вниз по реке, на запад, к ночи лежит на колее за амбаром; улика «Стая на льду» открывается в любом случае, и в бою тоже (sessions-1.json#[1].consequences[2].then, sessions-1.json#[1].scenes[1].check, clues.json#[1].discovery).
- table-routes.json#.defeat.followup.choice — у Ошвена тюк шерсти меняют на мешки (Еда +3, Тепло +1), его спрашивают, что гонит стаю (sessions-1.json#[1].scenes[2].choices[0], choices[2]).
- table-routes.json#.chapters[0].choice — маяк, большой костёр для Шерстяных саней Глафиры (sessions-1.json#[0].scenes[1].choices[0]).
- table-routes.json#.chapters[0].result — Глафира выходит на свет быстро, Тепло −1; ночью стая у края света, дозор видит глаза (sessions-1.json#[0].scenes[1].choices[0], sessions-1.json#[0].consequences[0].then).
- table-routes.json#.chapters[1].choice — увести мулов назад, на северный берег, и пропустить стаю (sessions-1.json#[1].scenes[1].choices[0]).
- table-routes.json#.chapters[1].result — стая пробегает по льду, цены нет; Ошвен сам кладёт книгу на стол (encounters.json#[0].peaceful, sessions-1.json#[1].consequences[0].then).
- table-routes.json#.chapters[2].choice — ждать утра под скалой; Херет Полку после полудня не берёт (sessions-2.json#[0].scenes[0].choices[1], cast.json#.npcs[3].voice).
- table-routes.json#.chapters[2].result — лишняя ночь: Тепло −1 и паёк; утром карниз всё равно сходит, счёт лавины тот же (sessions-2.json#[0].consequences[0].then, sessions-2.json#[0].dmNote).
- table-routes.json#.chapters[3].choice — подняться к линии отрыва; Кея меряет, Севар рисует (sessions-2.json#[1].scenes[0].choices[3], clues.json#[4].discovery).
- table-routes.json#.chapters[3].result — лапа в полторы ладони, это не волк; рисунок или мерка открывают у Явры рассказ о Белой и факелы (sessions-2.json#[1].spotlight[0], sessions-2.json#[1].consequences[1].then).
- table-routes.json#.chapters[4].choice — «След поверх следа» на гребне над туром кладовки (clues.json#[8].discovery, sessions-3.json#[0].scenes[1].choices[1]).
- table-routes.json#.chapters[4].result — стол понял, что стаю гонят; Херет учит дать стае место — в беге открыт «пропустить стаю» (sessions-3.json#[0].consequences[0].then).
- table-routes.json#.chapters[5].choice — показать Явре рисунок следов Севара, без броска (sessions-3.json#[1].scenes[1].choices[2]).
- table-routes.json#.chapters[5].result — рассказ про Белую и отца, два смоляных факела, строка «огонь на Отроге» в «Если знаете» (sessions-3.json#[1].scenes[1].play, sessions-3.json#[1].consequences[0].then).
- table-routes.json#.chapters[6].choice — решить, что оставить у Явры до весны (sessions-4.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[6].result — оставленное сохранится до весны, но в Лощину не дойдёт; на санях и мулах места для людей (sessions-4.json#[0].consequences[1].then, sessions-4.json#[0].scenes[0].play, cast.json#.npcs[1].knows[1]).
- table-routes.json#.chapters[7].choice — трубить в рог Ошвена три раза на Горле (sessions-4.json#[1].scenes[2].choices[2], items.json#[6].use).
- table-routes.json#.chapters[7].result — люди Лощины поднимаются по скату с факелами и ведут несомых и ослабевших (sessions-4.json#[1].consequences[4].then, sessions-4.json#[1].scenes[2].play, cast.json#.npcs[7].knows[1]).
