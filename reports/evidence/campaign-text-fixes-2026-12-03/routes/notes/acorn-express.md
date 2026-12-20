# acorn-express — маршруты стола

Ссылки (refs.json): `discovery.chapter` 1 → 2 (улика «Свежий корешок» появляется только во втором вечере, у моста); `discovery.followup.location` bridge → raincity (после второго вечера следующий шаг — рынок Города Под Зонтом, где проверяют слух о краже). `defeat` (вечер 1, «Садовники багажа», вокзал) и `refusal.followup.location` (мост — первая остановка) верны. Проверено `routes.py --check`: 0 проблем; `spread.py --check`: 0 ошибок, 3 предупреждения о минимуме 45 слов для `ending`, оставлены намеренно: бриф ограничивает их 40 словами.

- table-routes.json#.decision — дом выбирает сам Тош: Поляна, роща у Береста, открытый станционный сад или передвижной питомник; проход открыт, колокол не должен стать тюрьмой; тепло городов от выбора не зависит (act-4.json#[1].consequences[0–3]; act-4.json#[1].scenes[0].play; act-4.json#[1].scenes[2].play; world.json#.truth[8]).
- table-routes.json#.refusal.choice — если герои не хотят расследовать, они едут пассажирами (act-1.json#[0].consequences[2]).
- table-routes.json#.refusal.ending — за паузу никого не наказывают; Вельт считает стеклянный сад достаточно хорошим, чтобы держать в нём существо ради энергии линии (act-1.json#[0].consequences[2]; world.json#.truth[3]).
- table-routes.json#.refusal.followup.choice — при следующем знакомстве с мостом герои увидят маленького зверька; мост — первая остановка (act-1.json#[0].consequences[2]; world.json#.routes[2]).
- table-routes.json#.discovery.choice — сравнить царапины изнутри дверцы и янтарный блеск у свежего корня (clues.json#[0].appearance; clues.json#[3].appearance).
- table-routes.json#.discovery.inference — дверцу отодвинули изнутри, взлома снаружи нет; живой рост у ручья связан с тем же янтарём, что в колыбели (clues.json#[0].statement; clues.json#[3].statement; world.json#.truth[0]).
- table-routes.json#.discovery.ending — если команда поняла, что он живой лесовик, подтвердите догадку: дальше важнее доказать это другим и разобраться с планом Вельта (act-1.json#[1].dmNote; world.json#.truth[3]).
- table-routes.json#.discovery.followup.choice — на рынке Города Под Зонтом висит слух, что куница утащила солнце; Капель сравнивает следы по табличке (act-1.json#[2].scenes[0].play; clues.json#[5].statement).
- table-routes.json#.defeat.cost — тележки мягко оттесняют команду на свободную площадку; поражение — безопасное отступление, хиты восстанавливают обычный отдых и лечение (act-1.json#[0].scenes[2].failForward; maps.html «Садовники багажа»; act-1.json#[0].rest).
- table-routes.json#.defeat.ending — Марфа останавливает погрузку и после разговора даёт служебный допуск; бой не нужен для билета (act-1.json#[0].scenes[2].failForward).
- table-routes.json#.defeat.followup.choice — можно описать Марфе неверное условие тележек; Марфа спрашивает, едут ли герои поездом или идут пешком к мосту (act-1.json#[0].scenes[2].play).
- table-routes.json#.chapters[0].choice — сначала проверить факты, потом обвинять Ри (act-1.json#[0].consequences[0].if; act-1.json#[0].scenes[1].play).
- table-routes.json#.chapters[0].result — Ри предлагает ехать помощником и не скрывает снятый чехол (act-1.json#[0].consequences[0].then).
- table-routes.json#.chapters[1].choice — предложить воду и подождать, оставляя Тошу выбор и расстояние (act-1.json#[1].scenes[0].choices[0]; act-1.json#[1].consequences[0].if).
- table-routes.json#.chapters[1].result — Тош сам подходит; позже чаще подходит и яснее показывает интерес (act-1.json#[1].scenes[0].failForward; act-1.json#[1].consequences[0].then).
- table-routes.json#.chapters[2].choice — на рынке проверить слух и передать точную версию (act-1.json#[2].scenes[0].choices[0]; act-1.json#[2].scenes[0].play).
- table-routes.json#.chapters[2].result — торговец снимает неточную табличку или вешает рядом исправление до свидетельства Марфы (act-1.json#[2].scenes[0].check).
- table-routes.json#.chapters[3].choice — договориться о посильной доле и работниках (act-2.json#[0].scenes[2].choices[2]; act-2.json#[0].scenes[2].play).
- table-routes.json#.chapters[3].result — Морошка готовит рассадник; в девятом вечере не с нуля (act-2.json#[0].consequences[0].then).
- table-routes.json#.chapters[4].choice — тихая мелодия у одного открытого прохода, звуки леса у другого (act-2.json#[1].scenes[1].play).
- table-routes.json#.chapters[4].result — ответ меняется по выбору самого зверька; схема и квитанция показывают, что Ива исследовала живой выбор, а не накопление смолы (act-2.json#[1].scenes[1].play; clues.json#[8].statement; clues.json#[9].statement).
- table-routes.json#.chapters[5].choice — снять перегородку, открыть секции, проверить ленту под колоколом (act-2.json#[2].scenes[1].play; act-2.json#[2].puzzle.solution).
- table-routes.json#.chapters[5].result — Ива зачёркивает «достаточны» и пишет «вода, воздух и свободное место; предпочтение жителя проверим на месте» (act-2.json#[2].scenes[1].play).
- table-routes.json#.chapters[6].choice — отправить точные просьбы с понятным объёмом (act-3.json#[0].consequences[0].if; act-3.json#[0].scenes[0].choices[2]).
- table-routes.json#.chapters[6].result — в девятом вечере приходят ответы с конкретными людьми и вещами (act-3.json#[0].consequences[0].then).
- table-routes.json#.chapters[7].choice — представить друзей, показать наблюдения, спросить о первой роще Береста (act-3.json#[1].scenes[0].choices[0–1]).
- table-routes.json#.chapters[7].result — Берест подтверждает вид, но единственного адреса не даёт (act-3.json#[1].scenes[0].play; act-3.json#[1].scenes[2].play; clues.json#[15].statement).
- table-routes.json#.chapters[8].choice — выбрать два проекта и распределить действия до грозы (act-3.json#[2].scenes[0].choices[0]; act-3.json#[2].scenes[0].play).
- table-routes.json#.chapters[8].result — два направления и люди для ухода: Вельт не может честно называть закрытый колокол единственным выходом (act-3.json#[2].consequences[0]).
- table-routes.json#.chapters[9].choice — сверить маршрут с почтовым планом и послать предупреждение раньше поезда (act-4.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[9].result — состав останавливается до моста; сад встречает героев утром отдохнувшими, жители отмечают предотвращённую аварию (act-4.json#[0].scenes[0].play; act-4.json#[0].consequences[0].then).
- table-routes.json#.chapters[10].choice — герои отходят от двери, проход открыт в обе стороны (act-4.json#[1].scenes[2].play).
- table-routes.json#.chapters[10].result — Тош может пройти к воде, вернуться к стоянке или уснуть в выбранном уголке (act-4.json#[1].scenes[2].play).
- table-routes.json#.chapters[11].choice — за пирогом каждый называет любимый момент другого героя (act-4.json#[2].scenes[2].play).
- table-routes.json#.chapters[11].result — финальный арт с чашками не изображает заранее судьбу Тоша; каждый дописывает строку «Письма с открытой датой»; книга закрывается без крючка (act-4.json#[2].scenes[2].play).
