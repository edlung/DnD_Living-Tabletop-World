# Маршруты стола: noir-2026/false-verdict

Ссылки (refs.json): `discovery.chapter` 1 → 4 (лист общего опроса открывается только в вечере 4, clues.json#[2]; sessions-2.json#[1].clues); `discovery.clues` + `first-statements` (вечер 2, повторно в вечере 4) к `group-notes` и `confession-leaf` (вечер 1): три улики вместе — путь показаний и опора на признание (case.json#.routes[0]; clues.json#[7].statement). Остальные ссылки верны: `defeat.chapter` 3 = вечер «Прохода к стене» (encounters.json#[0].trigger); места `claims-office` и `survey-room` — места вечеров 1 и 3.

- table-routes.json#.decision — финал выбирает между раскрытием известных ограничений с просьбой о пересмотре без новой вины, удержанием общего опроса ради заказчицы и требованием вины Зои по одной продаже (world.json#.endings[0].requires; world.json#.endings[1].requires; world.json#.endings[2].requires; sessions-4.json#[1].consequences[0–2]).
- table-routes.json#.refusal.choice — Софья платит только за чертёж и просит не трогать свидетелей (sessions-1.json#[0].scenes[0].play; sessions-1.json#[0].scenes[0].readAloud «За одну линию»).
- table-routes.json#.refusal.ending — без артели приговор стоит; Софья хочет исключить лишь чертёж, сохранив версию о независимых свидетелях; доступ Зои к задней упаковочной никто не проверяет (world.json#.truth[3]; case.json#.timeline[11]; clues.json#[9].statement).
- table-routes.json#.refusal.followup.choice — можно работать без оплаты, копия при любом решении остаётся у артели (sessions-1.json#[0].scenes[0].choices[2]; sessions-1.json#[0].scenes[0].play «копия остаётся у артели»; sessions-1.json#[0].scenes[0].check).
- table-routes.json#.discovery.choice — три улики к концу вечера 4: первые заявления, лист общего опроса, признание с вопросом следователя; спор о броске через фрамугу (clues.json#[1], #[2], #[7]; case.json#.centralQuestion).
- table-routes.json#.discovery.inference — в первых заявлениях нет Марека и броска; сходные поздние подробности — после разговора Софьи с рисунком; фрамуга уже в вопросе следователя (clues.json#[1].statement; clues.json#[2].statement; world.json#.truth[2]; clues.json#[7].statement).
- table-routes.json#.discovery.ending — путь показаний опровергает независимость подтверждений, не доказывает ложь свидетелей и не устанавливает поджигателя; любой проверенный маршрут даёт предмет слушания (case.json#.routes[0].reasoning; world.json#.truth[4]; sessions-4.json#[0].dmNote).
- table-routes.json#.discovery.followup.choice — конверт для Марека в конце вечера 4; Марек сам решает, что из допроса писать (sessions-2.json#[1].ending; sessions-4.json#[0].scenes[2].play; clues.json#[7].fallback).
- table-routes.json#.defeat.cost — сторожа не преследуют за восточную арку, принимают сдачу и не изымают законные копии; при неудаче Эмиль закрывает двор для частного визита (encounters.json#[0].objective; encounters.json#[0].tactics; encounters.json#[0].peaceful; sessions-2.json#[0].scenes[1].failForward).
- table-routes.json#.defeat.ending — двор закрыт: настольное сравнение по старому обмеру с допущениями; проектный маршрут уже пригоден для разбора (case.json#.failureRecovery[4]; sessions-2.json#[0].scenes[1].failForward; sessions-2.json#[0].dmNote).
- table-routes.json#.defeat.followup.choice — Мила: сопровождаемый осмотр записывают через Лидию Ост; сцены вечера 3 возвращаются к столу палаты (sessions-2.json#[0].scenes[1].play; sessions-2.json#[0].participants).
- table-routes.json#.chapters[0].choice — принять оплату с оговорённым правом проверять любые источники (sessions-1.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[0].result — сохранённое право на независимый отчёт: Софья не ссылается на нарушение договора, но может прекратить взносы (sessions-1.json#[0].consequences[1]).
- table-routes.json#.chapters[1].choice — два отдельных разговора, признание пределов обзора (sessions-1.json#[1].scenes[0].choices[0]; sessions-1.json#[1].consequences[1].if).
- table-routes.json#.chapters[1].result — Савел готов разрешить чтение своей записи в зале (sessions-1.json#[1].consequences[1].then).
- table-routes.json#.chapters[2].choice — сравнить изображения до объяснений автора проекта Антона (sessions-2.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[2].result — на судебной копии подпись «Проект будущих работ»; пунктир — предлагаемое раскрытие (sessions-2.json#[0].ending; clues.json#[3].statement; находка критика F22).
- table-routes.json#.chapters[3].choice — раскрыть действия Софьи точно, без обвинения в поджоге (sessions-2.json#[1].consequences[1].if).
- table-routes.json#.chapters[3].result — Дина исправляет запись без навязанного признания лжи; Софья — оспаривающая сторона (sessions-2.json#[1].consequences[1].then).
- table-routes.json#.chapters[4].choice — негатив, журнал и расписка вместо одного отпечатка (sessions-3.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[4].result — снимок за день до пожара, сплошная кладка, швы совпадают с фрагментом (clues.json#[6].statement).
- table-routes.json#.chapters[5].choice — проверить право на списание через карточку владельца (sessions-3.json#[1].scenes[0].choices[0]).
- table-routes.json#.chapters[5].result — в карточке разрешения нет; продажа — мотив скрыть недостачу, не доказательство поджога (clues.json#[8].statement; sessions-3.json#[1].scenes[0].play).
- table-routes.json#.chapters[6].choice — материальная пара основой, ограничения раскрыты, стороны проверяют копии (sessions-4.json#[0].scenes[0].choices[0]; sessions-4.json#[0].consequences[0].if).
- table-routes.json#.chapters[6].result — спор идёт о существе, а не о внезапности предъявления (sessions-4.json#[0].consequences[0].then).
- table-routes.json#.chapters[7].choice — предъявить материальную пару и дать оппоненту проверить участок (sessions-4.json#[1].scenes[0].choices[0]).
- table-routes.json#.chapters[7].result — «Исправление без подмены»: опору исключают, пересмотр без автоматического оправдания (sessions-4.json#[1].consequences[0].then; world.json#.endings[0].outcome).
