# collection-2026/ash-testament — маршруты стола

Ссылки (refs.json): `discovery.chapter` 2 → 6 (письмо Румы и завет появляются в вечер 6); `discovery.clues` → «Жетоны «К. О.»», «Пепел во дворе», «Письмо Румы», «Завет Ефима» (вечера 2, 5, 6, 6); `discovery.followup.location` Двор демобилизованных → Две вехи (следующий шаг после вечера 6 — вечер 7 у вех); `defeat.followup.location` Верёвочная → Скол (после «Жезла в пепле» отряд идёт под мачту Скола). Проверено `routes.py --check`: 0 проблем.

- table-routes.json#.decision — финал решает бой на настиле: ящик Чаши у стола, копии из пакета или ничего; ящик сгорел или у Румы — спасает только пакет (world.json#.endings[0–2].requires; sessions-4.json#[1].goal; README «Три исхода»).
- table-routes.json#.refusal.choice — отказ от сдачи: жезл не подняли; герои шли к пристани за расчётом (sessions-1.json#[0].scenes[0].choices[3]; world.json#.opening; cast.json#.heroes[0].hook).
- table-routes.json#.refusal.ending — Ефим идёт в десяти шагах позади, «Я прошу дойти»; дозор выйдет в любом случае, «Интендант Сажин — к майору»; если Ефима держат при отходе, его бросают, колонна +1 (sessions-1.json#[0].scenes[0].play; sessions-1.json#[0].scenes[1].play; encounters.json#[0].objective).
- table-routes.json#.refusal.followup.choice — у Горелой мачты герои сами решают, преградить ли путь дозору; можно уступить дорогу (encounters.json#[0].trigger; encounters.json#[0].peaceful).
- table-routes.json#.discovery.choice — стол сводит письмо Румы, жетоны Кондрата, костёр и завет (clues.json#[8], [3], [7], [10]).
- table-routes.json#.discovery.inference — Рума пишет, что пикет приведёт Ефима живым; завет называет конвой, караул и подпись Кондрата под отказом; ему платят люди с жетонами «К. О.»; он подбрасывал ящики архива в костёр; Кондрат хочет, чтобы не дошли ни Ефим, ни бумаги (clues.json#[8].statement; clues.json#[10].statement; clues.json#[3].statement; clues.json#[7].statement; cast.json#.npcs[2].want; world.json#.truth[6]).
- table-routes.json#.discovery.ending — на настиле стрелки Кондрата бьют по ящику горящими стрелами, ветераны берут его в руки; завет называет и майора (world.json#.truth[6]; sessions-4.json#[1].scenes[1].play).
- table-routes.json#.discovery.followup.choice — у Двух вех стол решает, кто несёт ящик, кто встаёт рядом и где идёт носитель пакета; «Сбить пламя» — действие рядом (sessions-4.json#[0].scenes[1].play; handouts.json#[8].text).
- table-routes.json#.defeat.cost — Ефим в руках дозорного при отходе: «Отчитаемся флагом», колонна +1, флаг на Сухом мосту, Р = 2 (encounters.json#[0].objective; sessions-1.json#[0].consequences[0].then; sessions-1.json#[0].scenes[2].play).
- table-routes.json#.defeat.ending — дозор уходит, Ефим остаётся с отрядом, сумка старшего дозора лежит в пепле; все разрывы дальше на 1 меньше; разрыв вечера 7 решает приход колонны и место Ефима (Р 3+ — Две вехи) (encounters.json#[0].objective; sessions-1.json#[0].consequences[0].then; world.json#.truth[7]).
- table-routes.json#.defeat.followup.choice — ночь у мачты Скола; письмо Нелле Арк с Фёклой (sessions-1.json#[0].scenes[2].play; sessions-1.json#[0].scenes[2].choices[0]).
- table-routes.json#.chapters[0].choice — поднять жезл; решить вслух, кому отдать пакет (sessions-1.json#[0].scenes[0].choices[0–1]).
- table-routes.json#.chapters[0].result — по закону мачты Ефим за тем, кто держит жезл, до окружного стола; пакет решает финал (sessions-1.json#[0].scenes[0].choices[0]; world.json#.tableGuidance[7]).
- table-routes.json#.chapters[1].choice — первым заговорить с Семёном: «Мой новый подручный» (sessions-1.json#[1].scenes[1].play).
- table-routes.json#.chapters[1].result — после «Ты перевозил, я подписывал» Семён заклинивает дальний ворот, −1; канат цел (sessions-1.json#[1].scenes[2].check; encounters.json#[1].peaceful).
- table-routes.json#.chapters[2].choice — подвести Ефима к верстаку Олета (sessions-2.json#[0].scenes[1].choices[1]).
- table-routes.json#.chapters[2].result — «Значит, знал»; Олет закрывает ворота, отказывает Руме, −1 (sessions-2.json#[0].scenes[1].check; sessions-2.json#[0].dmNote).
- table-routes.json#.chapters[3].choice — дать Агафье и Арсену спросить Ефима при всех (sessions-2.json#[1].scenes[1].play; choices[0]).
- table-routes.json#.chapters[3].result — Ефим записывает «Арсен Луг»; повозка с курткой уходит по дороге Чаши, «Ложный след» −1 (sessions-2.json#[1].scenes[1].play; sessions-2.json#[1].consequences[2]).
- table-routes.json#.chapters[4].choice — оставить мосток целым, лоскут у Игната (sessions-3.json#[0].scenes[0].choices[1]; sessions-3.json#[0].scenes[1].choices[1]).
- table-routes.json#.chapters[4].result — лоскут без броска; в вечер 7 «Повёрнутая веха» без броска, −1 (items.json#[9].use; sessions-3.json#[0].consequences[1]).
- table-routes.json#.chapters[5].choice — ветка А2: идти в рощу, показать жетон «К. О.» до первого выстрела (sessions-3.json#[1].scenes[2].choices[1]; encounters.json#[2].peaceful).
- table-routes.json#.chapters[5].result — «Не наша ночь», расписка за жетон; Платон отпускает отца; вернувшись, Ефим пишет завет (encounters.json#[2].peaceful; encounters.json#[2].objective; sessions-3.json#[1].scenes[2].play).
- table-routes.json#.chapters[6].choice — лоскут на сухой дороге и знак вышке зеркальцем (sessions-4.json#[0].scenes[1].choices[0–1]).
- table-routes.json#.chapters[6].result — веха −1, вышка смотрит на настил; ночной разрыв решает, куда на рассвете уходит Ефим (sessions-4.json#[0].scenes[1].check; sessions-4.json#[0].scenes[2].play).
- table-routes.json#.chapters[7].choice — нести ящик по хребту, Заслон, «Сбить пламя» (sessions-4.json#[1].scenes[1].choices[0–2]).
- table-routes.json#.chapters[7].result — «Ящик у стола»: Нелла считает двадцать семь бирок и читает завет (world.json#.endings[0].outcome; sessions-4.json#[1].scenes[2].play).

Проверка `spread.py --check`: 0 ошибок; 3 предупреждения о минимуме 45 слов для `ending` (refusal, discovery, defeat), это сознательно: задание ограничивает их 40 словами.
