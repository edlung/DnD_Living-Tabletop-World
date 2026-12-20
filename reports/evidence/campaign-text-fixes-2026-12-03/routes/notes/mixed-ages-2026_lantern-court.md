# Суд Фонарей — маршруты стола: основания правок

- table-routes.json#.decision — исход решает большинство скамьи, выбрав правило при столкновении: целое знамя Карду, сожжение по праву выдоха или разрез с отдельным основанием, с названной ценой; без большинства — «Дело без разрешения» (world.json#.truth[6], world.json#.endings[0]–[3], sessions-4.json#[0].scenes[2].failForward). Прежнее «разрез только при согласии имеющих право» спорило с endings[2].
- table-routes.json#.refusal.choice — отказ в книге — это не взять свечу и не принять мандат; «представлять сторону» скамья не должна (sessions-1.json#[0].scenes[0].title, sessions-1.json#[0].scenes[0].play, sessions-1.json#[0].scenes[0].choices[1]).
- table-routes.json#.refusal.ending — Эйра спокойно забирает свечи и благодарит; герои не определяют судьбу Штандарта и не получают признания, знамя сохраняется в прежнем состоянии, дальше личные эпилоги (sessions-1.json#[0].scenes[0].play, world.json#.endings[4].cost, table-guide.json#[0].text, sessions-1.json#[0].consequences[2].then).
- table-routes.json#.refusal.followup.choice — сторонам передают только разрешённые записи, каждый называет, кому поможет без полномочий суда; «доверенности» и «секретаря» в книге нет (world.json#.endings[4].outcome, world.json#.endings[4].cost).
- table-routes.json#.discovery.choice — печать целого трофея сверяют через заверенный оттиск, у Норса спрашивают, что удостоверяют подпись и порядок строк (clues.json#[1].fallback, clues.json#[8].discovery).
- table-routes.json#.discovery.ending — подделки и виновного хранителя нет, вопрос нельзя свести к разоблачению; скамье остаётся решить, что делать с двумя правами (world.json#.truth[2], sessions-2.json#[0].ending, sessions-2.json#[1].ending). Обвинения в краже в книге нет.
- table-routes.json#.discovery.inference — Норс записал обе формулы на одной странице, порядок записи не установлен как приоритет; печать целости не содержит отказа от выдоха (clues.json#[8].statement, clues.json#[1].statement, world.json#.truth[2]).
- table-routes.json#.discovery.followup.choice — на слушании признают обе нормы и спорят о приоритете, а не о подделке (sessions-3.json#[1].scenes[1].choices[0], sessions-3.json#[1].scenes[2].choices[0]); вместо выдуманного «секретаря» — запись Норса (cast.json#.npcs[6].name).
- table-routes.json#.defeat.cost — бой у выхода из Дома остывшей искры с угольными задирами; отход кончается без потери улик, поручение Веш доступно, мандат не теряется (encounters.json#[0].location, encounters.json#[0].objective, encounters.json#[0].scaling, sessions-2.json#[0].scenes[2].failForward). Слушания на третьем вечере нет.
- table-routes.json#.defeat.ending — задиры не бьют лежащих и не хватают документы, при сдаче стычка прекращается и Веш освобождает проход; на слушании можно признать поспешность, не теряя мандат (encounters.json#[0].tactics, sessions-2.json#[0].scenes[2].failForward).
- table-routes.json#.defeat.followup.choice — после третьего вечера книга ведёт на Тростниковый балкон к Норсу за полным протоколом (sessions-2.json#[0].ending, sessions-2.json#[1].location); ссылка перенесена, см. refs.
- table-routes.json#.chapters[0].choice — принять мандат после уточнения границ (sessions-1.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[0].result — право решать и обязанность назвать цену; ни одна печать пока не объявлена главнее (sessions-1.json#[0].scenes[0].choices[0], sessions-1.json#[0].ending).
- table-routes.json#.chapters[1].choice — оставить в деле только наблюдавшиеся действия (sessions-1.json#[1].scenes[0].choices[0]).
- table-routes.json#.chapters[1].result — вопрос о честной победе получил опору, что она разрешает сейчас — открыто (sessions-1.json#[1].ending).
- table-routes.json#.chapters[2].choice — проверить мандат Веш публично, личный выбор Реми оставить частным (sessions-2.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[2].result — Веш уполномочена; Реми благодарит и на финале сам решает, присутствовать ли (clues.json#[10].statement, sessions-2.json#[0].consequences[0].then).
- table-routes.json#.chapters[3].choice — исключить только неподтверждённую цитату Пики (sessions-2.json#[1].scenes[1].choices[0]).
- table-routes.json#.chapters[3].result — на шестом вечере спор о цитате занимает один ответ, стороны переходят к столкновению норм (sessions-2.json#[1].consequences[0].then).
- table-routes.json#.chapters[4].choice — честно признать цену любимой меры (sessions-3.json#[0].scenes[2].title, sessions-3.json#[0].consequences[0].if).
- table-routes.json#.chapters[4].result — на седьмом вечере стороны спорят с основанием, а не раскрывают спрятанную потерю (sessions-3.json#[0].consequences[0].then).
- table-routes.json#.chapters[5].choice — признать обе подлинные нормы, отказаться от удобного разоблачения (sessions-3.json#[1].scenes[2].choices[0]).
- table-routes.json#.chapters[5].result — седьмой вечер начинается с выбора основания, а не с повторного расследования (sessions-3.json#[1].consequences[0].then).
- table-routes.json#.chapters[6].choice — утвердить подготовленный текст большинством (sessions-4.json#[0].scenes[2].choices[0]).
- table-routes.json#.chapters[6].result — Эйра передаёт лист Беле, исполнять будут на Ступенях решения (sessions-4.json#[0].ending).
- table-routes.json#.chapters[7].choice — письменно разъяснить Аске узкий предел прецедента (sessions-4.json#[1].scenes[1].choices[0], sessions-4.json#[1].scenes[1].play).
- table-routes.json#.chapters[7].result — Аска убирает слишком широкую надпись, у прецедента видимая граница (sessions-4.json#[1].consequences[1].then).

## Ссылки (refs.json)

- discovery.chapter: 1 → 4 — улика «Открытая запись передачи» впервые появляется на четвёртом вечере (sessions-2.json#[1].clues); его завершение — «скамье осталось решить не что было, а что с этим делать» (sessions-2.json#[1].ending). Улики trophy-seal и transfer-record оставлены.
- defeat.followup.location: petition-porch → reed-balcony — после боя третьего вечера книга ведёт на Тростниковый балкон (sessions-2.json#[0].ending, sessions-2.json#[1].location); к Крыльцу прошений ничто не возвращает.

## Проверка

spread.py --check: 0 ошибок; 3 предупреждения «standard minimum 45» для refusal.ending, discovery.ending, defeat.ending — это нижняя граница стандарта для завершений вечеров, а бриф ограничивает эти поля 40 словами; прежние тексты были короче (16–17 слов).
