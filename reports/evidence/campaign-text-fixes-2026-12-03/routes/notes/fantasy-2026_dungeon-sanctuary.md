# fantasy-2026/dungeon-sanctuary — маршруты стола

Ссылки (refs.json): `discovery.chapter` 1 → 3 («Три обещания на одно утро» впервые появляются в вечер 3, sessions-2.json#[0].clues); улики, бой (`chalk-goats`, вечер 4) и места не менялись. Проверено: `spread.py --check` — 0 ошибок, 3 WARN о минимуме 45 слов для `ending` (бриф требует ≤ 40, длина намеренная); `routes.py --check` — 0 проблем. Убраны чужие для книги факты: «вещи одной семьи», «пробный ночлег на полке», «поменяться сменами», «после пробной ночи», «приглашение заканчивается утром».

- table-routes.json#.decision — после пробного дня вечер 8 выбирает размер дома: гостевой порог на проверенной части, тихое убежище, два соседних дома или отсрочка открытия (sessions-4.json#[1].scenes[1].choices[0–3]; world.json#.endings[0–3]; sessions-4.json#[1].readAloud «Наутро после пробного дня»).
- table-routes.json#.refusal.choice — дело героев: устроить дом вместе с жителями; отказ — не браться за него (world.json#.opening; world.json#.setting).
- table-routes.json#.refusal.ending — без героев остаётся первый чертёж Века с коротким проходом через спальню, а Кед берёт больше работы, чем успевает (world.json#.opening «каждый удобный проход идёт через чью-нибудь спальню»; cast.json#.npcs[1].secret; world.json#.truth[3]).
- table-routes.json#.refusal.followup.choice — малый шаг: пройти план ногами с Веком и один обратимый ночлег (cast.json#.npcs[1].reveal; sessions-1.json#[0].goal).
- table-routes.json#.discovery.choice — сверить доску ночлегов с доской поручений и спросить Кеда о работе на сегодня (clues.json#[0].discovery; cast.json#.npcs[6].reveal; sessions-2.json#[0].scenes[2].play).
- table-routes.json#.discovery.inference — совместимы соседние разные условия с отдельной дорожкой; задержка — от трёх работ к одному утру, виноватого нет (clues.json#[0].statement; clues.json#[7].statement; world.json#.truth[0]; world.json#.truth[3]).
- table-routes.json#.discovery.ending — Кед признаёт три обещания и выбирает одну работу; одна перегородка за смену, бортики разводят влажный край и сухую дорожку (cast.json#.npcs[6].reveal; cast.json#.npcs[6].knows[1]; cast.json#.npcs[6].knows[2]).
- table-routes.json#.discovery.followup.choice — Кед сам выбирает работу; остальное — добровольцам по согласию или перенос (cast.json#.npcs[6].boundary; clues.json#[7].statement).
- table-routes.json#.defeat.cost — цель боя: освободить проход для людей и пустого сундука; сундуки занимают место разворота (encounters.json#[0].objective; clues.json#[10].statement; cast.json#.npcs[5].knows[1]).
- table-routes.json#.defeat.ending — отступление на крыльцо, верх закрыт; примерка на крыльце, полка лишь на плане; без потери сведений (encounters.json#[0].objective; sessions-2.json#[1].scenes[2].play; encounters.json#[0].trigger; README «без потери сведений»).
- table-routes.json#.defeat.followup.choice — на крыльце дощечки посетителей, предварительный и запасной вариант финального дня (sessions-2.json#[1].scenes[2].play; sessions-2.json#[1].scenes[2].check).
- table-routes.json#.chapters[0].choice — сначала личные места, отказ Века уважен (sessions-1.json#[0].scenes[0].choices[0]; sessions-1.json#[0].consequences[0].if).
- table-routes.json#.chapters[0].result — во второй встрече Век приносит мерную верёвку; проход через его постель закрыт (sessions-1.json#[0].consequences[0].then).
- table-routes.json#.chapters[1].choice — освободить длинный наружный обход, проверить чашей (sessions-1.json#[1].scenes[0].choices[0]; sessions-1.json#[1].consequences[0].if).
- table-routes.json#.chapters[1].result — дорожки без входа в спальни; хранение тары не решено (sessions-1.json#[1].consequences[0].then).
- table-routes.json#.chapters[2].choice — пробный час Лиски и Века, песня к долине (sessions-2.json#[0].consequences[0].if; sessions-2.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[2].result — Ланге показывают обычный день с пением, без вечной тишины (sessions-2.json#[0].consequences[0].then).
- table-routes.json#.chapters[3].choice — Ланге пробный вечер и реальные часы пения (sessions-2.json#[1].consequences[0].if).
- table-routes.json#.chapters[3].result — Ланга даёт отзыв о сне; проба не даёт права заселиться и не обязывает остаться (sessions-2.json#[1].consequences[0].then; clues.json#[8].statement).
- table-routes.json#.chapters[4].choice — общий маршрут вокруг закрытой комнаты (sessions-3.json#[0].scenes[2].choices[0]).
- table-routes.json#.chapters[4].result — общий выход доступен, изменение согласия испытывают без перестройки маршрута (sessions-3.json#[0].consequences[0]).
- table-routes.json#.chapters[5].choice — сократить программу на отменённую беседу Арка (sessions-3.json#[1].scenes[0].choices[0]; sessions-3.json#[1].scenes[0].play).
- table-routes.json#.chapters[5].result — отказ Арка уважен без замены; в финальный день он сосед или отдыхает (sessions-3.json#[1].consequences[0]).
- table-routes.json#.chapters[6].choice — проверенный независимый обход, путь длиннее (sessions-4.json#[0].scenes[1].choices[0]).
- table-routes.json#.chapters[6].result — участок подтверждён опытом; Веста при присутствии описывает безопасным только его (sessions-4.json#[0].consequences[0].then).
- table-routes.json#.chapters[7].choice — после пробного дня исправить один недостаток и повторить этот проход (sessions-4.json#[1].scenes[0].choices[0]; sessions-4.json#[1].readAloud).
- table-routes.json#.chapters[7].result — новый факт, большая программа сама не возобновляется (sessions-4.json#[1].scenes[0].choices[0]).
