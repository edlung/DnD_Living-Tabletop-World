# Маршруты стола: collection-2026/sky-archipelago

Ссылки (refs.json): `discovery.chapter` 2 → 3 (журнал выдачи мела впервые читают в вечер 3, clues.json#[3]; sessions-2.json#[0].clues); `discovery.followup.location` judges-terrace → wind-school (следующий путь к мелу — слово Феи в Школе ветров, sessions-3.json#[0].scenes[0].choices[1]); `refusal.followup.location` judges-terrace → port-helium (отказ звучит до старта, в Порту Гелий; терраса — место вечера 7); `defeat.followup.location` upside-quay → lattice-crossing (после боя у гнезда герои доходят до Тройного перевала, где подают протест, sessions-1.json#[1].scenes[1].failForward).

- table-routes.json#.decision — у верхних ворот Нери срывается; повернуть стоит 14 минут, −2 за вторую страховку, −2 за площадку Гедды, не меньше 10; не повернули — её через двадцать минут снимает лодка Весты (world.json#.truth[6]; world.json#.endings[0].requires; world.json#.endings[2].outcome; sessions-4.json#[1].scenes[1].check).
- table-routes.json#.refusal.choice — «Стриж» стоит у восьмого места в Порту Гелий, старт — со стартовых тросов (world.json#.opening; sessions-1.json#[0].readAloud).
- table-routes.json#.refusal.ending — Тобель тайно помогает Дарии: победа Дарии зачитывается в долг, иначе откроется пустая касса; ночные правки знаков; у ворот к Нери может повернуть только «Стриж», без него — лодка Весты и двадцать минут на тросе (world.json#.truth[1]; world.json#.truth[3]; world.json#.truth[6]).
- table-routes.json#.refusal.followup.choice — Веста вручает ленту с номером «Восьмое место»; вопрос о двух колоколах на балке (sessions-1.json#[0].readAloud; sessions-1.json#[0].scenes[0].choices[3]).
- table-routes.json#.discovery.choice — две улики: искра на наконечнике стрелки причала и запись журнала «Т. Ист — для проверки» (clues.json#[1].statement; clues.json#[3].statement; sessions-2.json#[0].scenes[0].check).
- table-routes.json#.discovery.inference — наконечник перерисован знаковым мелом правой рукой поверх левого штриха Орина, не маршалом; маршалы сдали ящики накануне первого колокола; в ночь перед вторым участком ящик вскрывал только Т. Ист (clues.json#[1].statement; clues.json#[3].statement; sessions-1.json#[1].scenes[0].play).
- table-routes.json#.discovery.ending — Тобель: «Я проверял, не отсырел ли мел»; Веста: «Судью здесь не снимают. Ленты — у колокола»; протест с вещью — спорная строка «стрелка причала», без вещи +2 (sessions-2.json#[0].scenes[0].play; sessions-3.json#[1].scenes[0].play; sessions-1.json#[1].scenes[1].check; sessions-1.json#[0].dmNote).
- table-routes.json#.discovery.followup.choice — Фея на вопрос о знаковом меле называет судью; второй из трёх путей к мелу (sessions-3.json#[0].scenes[0].choices[1]; sessions-3.json#[0].scenes[0].play; README «Раскрытие»).
- table-routes.json#.defeat.cost — бой проигран: орлы отгоняют «Стриж» с карниза, +4 на короткой линии, +7 на ложной (sessions-1.json#[1].scenes[1].failForward; sessions-1.json#[1].scenes[1].check).
- table-routes.json#.defeat.ending — герои в любом случае доходят до перевала, где остаются спорная строка и слово Орина; проигранный бой не входит в список «подвели Нери»; ящик инструментов −2 один раз после боя у гнезда (sessions-1.json#[1].scenes[1].failForward; sessions-1.json#[0].dmNote [cont.]; sessions-1.json#[0].scenes[0].check).
- table-routes.json#.defeat.followup.choice — на перевале протест с вещью: искра, слово Орина, записка змея (sessions-1.json#[1].scenes[1].choices[6]).
- table-routes.json#.chapters[0].choice — поймать трос «Киновари» на шквале (sessions-1.json#[0].scenes[1].choices[1]).
- table-routes.json#.chapters[0].result — героям +3, Нери 58 без потерь; на У3 её счёт порывов −2, у колокола финала — белая лента (sessions-1.json#[0].scenes[1].check; sessions-1.json#[0].consequences[0].then).
- table-routes.json#.chapters[1].choice — ракета отзыва вдогонку «Киновари» и «Ночной Моли» (sessions-1.json#[1].scenes[0].choices[0]).
- table-routes.json#.chapters[1].result — героям +1, им не прибавится +6; Нери поднимет ленту, Сарош на вечере 6 отдаст промер Пустой вершины даром (sessions-1.json#[1].consequences[0].then).
- table-routes.json#.chapters[2].choice — смотреть журнал открыто, при Тобеле (sessions-2.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[2].result — запись «Т. Ист — для проверки» прочитана; судья видел, и на вечере 7 его сделка щедрее (−4 вместо −3) (sessions-2.json#[0].scenes[0].check; sessions-2.json#[0].scenes[0].failForward; sessions-2.json#[0].dmNote).
- table-routes.json#.chapters[3].choice — отбить «Белый Кречет» у налётчиков на Стеклянной отмели (sessions-2.json#[1].scenes[1].choices[0]).
- table-routes.json#.chapters[3].result — героям +3; пакет вернулся, Дария вскрывает его при героях, на У5 подскажет столбы, Наим поднимет ленту (sessions-2.json#[1].scenes[1].play; sessions-2.json#[1].consequences[0].then).
- table-routes.json#.chapters[4].choice — сесть у столбов развилки и развернуть стрелки (sessions-3.json#[0].scenes[1].choices[0]).
- table-routes.json#.chapters[4].result — +5 (+3 с подсказкой Дарии); никто не обманут, шесть капитанов поднимут ленты (sessions-3.json#[0].scenes[1].choices[0]; sessions-3.json#[0].consequences[0].then).
- table-routes.json#.chapters[5].choice — опротестовать штраф за правку знаков с обломком (sessions-3.json#[1].scenes[0].choices[0]).
- table-routes.json#.chapters[5].result — штраф +5 Тобеля уходит в спорную строку («правка знаков — Стриж — обломок»); ленты у колокола решают только строку (sessions-3.json#[0].consequences[0].then; sessions-1.json#[0].dmNote; world.json#.truth[7]).
- table-routes.json#.chapters[6].choice — отказать в сделке Тобеля на Судейской террасе (sessions-4.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[6].result — поправки ветра −3 нет; спорная строка остаётся и исполняется при четырёх лентах у колокола (sessions-4.json#[0].consequences[1].then; sessions-4.json#[0].scenes[0].play).
- table-routes.json#.chapters[7].choice — повернуть к Нери у верхних ворот (sessions-4.json#[1].scenes[1].choices[0]).
- table-routes.json#.chapters[7].result — цена поворота 14, со скидками не меньше 10; спасение удаётся всегда, у Нери в протоколе время; место решают часы гонки (sessions-4.json#[1].scenes[1].check; world.json#.endings[0].outcome; world.json#.endings[1].requires).

Проверка: `spread.py … --check` — 0 ошибок; 3 предупреждения о длине ниже «стандартного минимума 45 слов» у трёх концовок оставлены намеренно: бриф требует ≤ 40 слов. Предупреждений о потерянных именах нет.
