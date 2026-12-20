# collection-2026/clockwork-carnival — маршруты стола

Ссылки (refs.json): discovery.chapter 2 → 3 (улика «Красный гусь и белая жестянка» впервые на вечере 3: sessions-2.json#[0].clues, sessions-2.json#[0].scenes[2].check); discovery.followup.location prize-square → copper-till (следующий шаг — клятва и слепок у окошка Биби, sessions-2.json#[1].scenes[1].choices[2]); defeat.followup.location ribbon-market → echo-salon (сцена «Счёт Бронка» идёт в Салоне, sessions-1.json#[1].scenes[2].play).

- table-routes.json#.decision — исход решает, сошло ли хоть одно настоящее яйцо на хартийную землю и где Феликс, когда последняя ступня его ноги встала за Рубежом (world.json#.endings[0..2].requires, sessions-4.json#[1].ending)
- table-routes.json#.refusal.choice — в книге отказа нет; приз — девяносто талеров победителям конкурса (world.json#.opening, world.json#.pitch)
- table-routes.json#.refusal.ending — без экипажа Блям переходит Рубеж с фондом: за Рубежом хартия молчит, победители не получают ничего, требовать за них некому (world.json#.truth[1], cast.json#.npcs[0].want, world.json#.endings[2].outcome, world.json#.endings[2].cost)
- table-routes.json#.refusal.followup.choice — табличка столба: призовые талеры, сошедшие на хартийную землю, принадлежат победителям (clues.json#[1].statement, sessions-1.json#[0].scenes[0].play)
- table-routes.json#.discovery.choice — у гнезда Биби: «Яиц девять, по десять талеров»; афиша обещала девяносто (sessions-2.json#[0].scenes[2].play, clues.json#[0].statement)
- table-routes.json#.discovery.inference — в гусе призовой фонд, приписка без подписей победителей; белая жестянка — заработок четырнадцати служащих (clues.json#[0].statement, clues.json#[6].statement)
- table-routes.json#.discovery.ending — Биби показывает копию обещания тому, кто отделяет фонд от заработка, и после клятвы о жестянке «не видит» слепок (cast.json#.npcs[1].secret, cast.json#.npcs[1].reveal)
- table-routes.json#.discovery.followup.choice — вечер 4: «Дать Биби клятву не трогать белую жестянку и просить слепок честно» (sessions-2.json#[1].scenes[1].choices[2])
- table-routes.json#.defeat.cost — латники «провожают гостя к выходу»; бой при гостях +3, у дравшихся флажок «лицо» (encounters.json#[0].objective, sessions-1.json#[1].consequences[1].then)
- table-routes.json#.defeat.ending — «Провал не отнимает добычу»: одна шестерёнка вынесена, вторая на доске, Бронк пишет недостачу; Блям запоминает лица дравшихся (sessions-1.json#[1].scenes[1].failForward, sessions-1.json#[1].scenes[2].play)
- table-routes.json#.defeat.followup.choice — пока Бронк считает доску, пожилую гостью зажало в складном пролёте лестницы (sessions-1.json#[1].scenes[2].play, sessions-1.json#[1].scenes[2].choices[0])
- table-routes.json#.chapters[0].choice — «Польстить Бляму: тост длиннее его собственного» (sessions-1.json#[0].scenes[2].choices[0])
- table-routes.json#.chapters[0].result — лесть: Блям сам читает страницу и на вечере 2 зовёт «ценителей» на утреннюю заводку (sessions-1.json#[0].scenes[2].check, sessions-1.json#[0].consequences[0].then)
- table-routes.json#.chapters[1].choice — помощь гостье стоит недостачи сегодня (sessions-1.json#[1].scenes[2].choices[0])
- table-routes.json#.chapters[1].result — с вечера 6 Бронк сам расскажет о ночной двери (sessions-1.json#[1].consequences[0].then)
- table-routes.json#.chapters[2].choice — «Пообещать братьям не трогать белую жестянку» (sessions-2.json#[0].scenes[1].choices[1])
- table-routes.json#.chapters[2].result — братья отдают маски; цена уговора — тост за них или Кузьма у кассы на прощальном поклоне (sessions-2.json#[0].consequences[0].then)
- table-routes.json#.chapters[3].choice — «Дать Биби клятву не трогать белую жестянку и просить слепок честно» (sessions-2.json#[1].scenes[1].choices[2])
- table-routes.json#.chapters[3].result — Биби «не видит», копию отливают за ночь, цена не растёт (sessions-2.json#[1].scenes[1].check, sessions-2.json#[1].consequences[1].then)
- table-routes.json#.chapters[4].choice — цель вечера 5: вернуть Марте вылетные бирки из будки сбора (sessions-3.json#[0].goal)
- table-routes.json#.chapters[4].result — Марта даёт Полине на время зонтичную верёвку («Вернёшь после Рубежа») и рассказывает о задних ногах (sessions-3.json#[0].scenes[2].play, cast.json#.npcs[6].reveal)
- table-routes.json#.chapters[5].choice — цель вечера 6: вороток лодыжки из масляной ниши (sessions-3.json#[1].goal)
- table-routes.json#.chapters[5].result — без воротка люк на ступне откроют только двое, потратив действие, и в ту ступню не сойдут (sessions-3.json#[1].scenes[0].play, sessions-3.json#[1].scenes[1].failForward)
- table-routes.json#.chapters[6].choice — три приметы: скол на левом крыле, царапина на клюве, обрывок в хвосте (sessions-4.json#[0].scenes[1].check)
- table-routes.json#.chapters[6].result — Теша перекрасила двойника, копия проходит первый взгляд Бляма на вечере 8 (sessions-4.json#[0].consequences[0].then)
- table-routes.json#.chapters[7].choice — носильщики сходят на хартийной ступне с яйцами до ступни за Рубежом (encounters.json#[2].objective, sessions-4.json#[1].goal)
- table-routes.json#.chapters[7].result — «у кого на хартийной стороне хоть одно настоящее медное яйцо и где фигурка Феликса» (sessions-4.json#[1].ending, table-guide.json#[0].text)

Проверка: spread.py --check — 0 ошибок; 3 предупреждения о минимуме 45 слов для `ending` относятся к завершениям вечеров, а в задании для маршрутов предел ≤ 40 слов.
