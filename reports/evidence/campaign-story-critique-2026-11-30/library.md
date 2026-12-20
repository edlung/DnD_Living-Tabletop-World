# Повторы по всей библиотеке

Разбор критика библиотеки 2026-11-30 по 55 разборам, их проверкам и механическому подсчёту фраз (`data/library-stats.md`). **Спойлеры.**

## Вывод

Библиотека из 55 кампаний сильна фактурой: тексты для чтения вслух и голоса НИП почти везде держат 6–8 баллов, а у коллекции 2026 и у семейных книг есть настоящие находки (дом-хищник на ударах часов, отчёт о мятеже, написанный заранее, ходячее казино, живой «груз» Тош). Слабое место всей библиотеки — сюжетная машина: средние оценки поворотов 3,1–4,5 во всех сериях, кроме коллекции (5,6), потому что тайна раскрывается к первому–второму вечеру, середина передоказывает известное, антагонист пассивен, а развязки чаще выдаются признанием или самообличающей бумагой, чем находятся игроками. Самый массовый дефект механический: отрепетированные развилки table-routes в 51 кампании не сверены с книгой (там появляются лодки, семьи, дети и сроки, которых в сюжете нет), и все 53 файла построены по одной схеме «открытие / отказ / поражение». Подряд сыгранные книги одной серии повторяют один и тот же поворот: в нуаре это очевидный злодей, разоблачённый собственным документом, и концовки «правда против укрытия»; в семейных и смешанных книгах это старая вина наставника, анти-поворот «тайны нет» и четвёртая концовка «честно незавершённое». На уровне прозы библиотеку выдают общие тики — карандаш за ухом, очки на шнурке, «кладёт ладонь на», «не поднимая глаз», мокрая шерсть и воск, «становится так тихо, что слышно», свидетели, которые «видели сами», указания «Попросите каждого игрока…» прямо внутри текста для чтения и одни и те же имена (Вера, Нина, Тамара, Павел, Лидия в шести нуарах из десяти). Факт-чек подтвердил почти всё: из 855 проверенных замечаний опровергнуто 3, подтверждено 408, частично подтверждено 444; девять находок остаются критическими после проверки в восьми книгах. Чинить нужно в таком порядке: девять критических находок, затем пересборка table-routes и утечки тайн из раздаток, затем серийные повторы поворотов и только потом стилистический проход по тикам и именам.

## Отрепетированные развилки (table-routes) описывают другую историю

Приём · заметно при игре подряд · кампаний: 51

Критики нашли расхождение table-routes с книгой в 51 из 53 кампаний, где этот файл есть; в десяти (ash-testament, last-orbit, winter-caravan, bellwether-hollow, last-ferryman, salt-widows, copper-canyon, paper-sea, rain-check, white-ash) оно было помечено критическим. Ведущий видит эти маршруты как подсказку, что делать при отказе или поражении, и получает несуществующих персонажей, лодки в мире без лодок, детей в книге 16+ и сроки, которых нет. Это не стилистика, а ложные указания ведущему.

**Что делать.** Пересобрать table-routes.json каждой кампании из её собственных truth, sessions и endings, а не из общего шаблона; добавить в аудит текстов проверку, что каждое имя, место и предмет в table-routes встречается в книге.

Кампании: `acorn-express`, `collection-2026/ash-testament`, `collection-2026/clockwork-carnival`, `collection-2026/ember-crown`, `collection-2026/glass-republic`, `collection-2026/hollow-choir`, `collection-2026/last-orbit`, `collection-2026/salt-meridian`, `collection-2026/sky-archipelago`, `collection-2026/velvet-ledger`, `collection-2026/winter-caravan`, `dark-fantasy-2026/ash-tithe`, `dark-fantasy-2026/bellwether-hollow`, `dark-fantasy-2026/black-sun-forge`, `dark-fantasy-2026/lantern-mere`, `dark-fantasy-2026/last-ferryman`, `dark-fantasy-2026/marrow-crown`, `dark-fantasy-2026/salt-widows`, `dark-fantasy-2026/thorn-abbey`, `dark-fantasy-2026/winter-orchard`, `fantasy-2026/basalt-bloom`, `fantasy-2026/dragon-retirement`, `fantasy-2026/dungeon-sanctuary`, `fantasy-2026/familiar-school`, `fantasy-2026/impossible-fair`, `fantasy-2026/mountain-wedding`, `fantasy-2026/small-banner`, `fantasy-2026/storm-kitchen`, `fantasy-2026/three-magicless-days`, `lighthouse`, `mixed-ages-2026/cedar-tournament`, `mixed-ages-2026/copper-canyon`, `mixed-ages-2026/dream-orchestra`, `mixed-ages-2026/lantern-court`, `mixed-ages-2026/museum-midnight`, `mixed-ages-2026/paper-sea`, `mixed-ages-2026/rain-bureau`, `mixed-ages-2026/red-dune-post`, `mixed-ages-2026/root-city`, `mixed-ages-2026/silent-frequency`, `moon-pearl`, `noir-2026/absent-voters`, `noir-2026/counterfeit-spring`, `noir-2026/false-verdict`, `noir-2026/last-round`, `noir-2026/quiet-exchange`, `noir-2026/rain-check`, `noir-2026/room-608`, `noir-2026/seventh-negative`, `noir-2026/strike-fund`, `noir-2026/white-ash`

- `collection-2026/ash-testament` `table-routes.json#.refusal.choice`: «Откажемся вести Ефима. Дойдём до мачты и дождёмся семей мостовиков.»
- `mixed-ages-2026/copper-canyon` `table-routes.json#.discovery.inference`: «На двух снимках одного Капитана играют разные дети.»
- `mixed-ages-2026/paper-sea` `table-routes.json#.defeat.cost`: «Бумажные великаны оттеснили лодку; выбранная переправа пропущена.»
- `noir-2026/rain-check` `table-routes.json#.discovery.ending`: «Семья снимает его имя с опознания»
- `dark-fantasy-2026/last-ferryman` `table-routes.json#.defeat.cost`: «Теряем спуск, лодка отходит прежде, чем отряд подойдёт к ней.»

## Пассивный антагонист: ни одного хода между завязкой и финалом

Антагонист · заметно при игре подряд · кампаний: 27

Около 28 книг описаны критиками как имеющие противника, который ждёт финала. Вместе с ранним раскрытием это даёт плоскую середину: давление создают только погода, процедура или таймер.

**Что делать.** Каждой книге с антагонистом — шкала его ходов по вечерам (минимум два активных хода между вечерами 3 и 7) с видимыми последствиями, которые герои могут сорвать.

Кампании: `acorn-express`, `moon-pearl`, `lighthouse`, `collection-2026/salt-meridian`, `collection-2026/sky-archipelago`, `collection-2026/winter-caravan`, `dark-fantasy-2026/ash-tithe`, `dark-fantasy-2026/bellwether-hollow`, `dark-fantasy-2026/lantern-mere`, `dark-fantasy-2026/last-ferryman`, `dark-fantasy-2026/winter-orchard`, `fantasy-2026/dragon-retirement`, `fantasy-2026/familiar-school`, `fantasy-2026/impossible-fair`, `fantasy-2026/three-magicless-days`, `mixed-ages-2026/dream-orchestra`, `mixed-ages-2026/rain-bureau`, `mixed-ages-2026/red-dune-post`, `noir-2026/absent-voters`, `noir-2026/false-verdict`, `noir-2026/last-round`, `noir-2026/quiet-exchange`, `noir-2026/room-608`, `noir-2026/strike-fund`, `noir-2026/white-ash`, `builtin/ravenford`, `builtin/hollowmere`

- `noir-2026/room-608` `критика, verdict`: «Антагонистка ничего не предпринимает и ни разу не говорит о сестре»
- `mixed-ages-2026/rain-bureau` `критика, verdict`: «антагонист ничего не делает восемь вечеров»
- `moon-pearl` `критика, verdict`: «антагонист до финала не появляется, не действует и строит план, который не сходится»
- `builtin/hollowmere` `критика, verdict`: «Злодей не произносит ни слова»

## Тайна выдаётся признанием на первый вопрос

Приём · заметно при игре подряд · кампаний: 27

Поворот с признанием есть у 26 книг (34 поворота в списках критиков); в lighthouse один и тот же «секрет по вопросу» стоит пять раз. Признание как приём честно и безопасно для смешанного стола, но превращает расследование в опрос: игроки быстро понимают, что достаточно спросить.

**Что делать.** В каждой книге не больше двух признаний по вопросу; остальные секреты привязать к улике, поступку или цене (НИП признаётся, только когда герои что-то нашли, отдали или рискнули).

Кампании: `acorn-express`, `lighthouse`, `moon-pearl`, `collection-2026/last-orbit`, `collection-2026/salt-meridian`, `collection-2026/sky-archipelago`, `collection-2026/velvet-ledger`, `collection-2026/winter-caravan`, `dark-fantasy-2026/ash-tithe`, `dark-fantasy-2026/marrow-crown`, `dark-fantasy-2026/thorn-abbey`, `fantasy-2026/basalt-bloom`, `fantasy-2026/dungeon-sanctuary`, `fantasy-2026/familiar-school`, `fantasy-2026/small-banner`, `fantasy-2026/three-magicless-days`, `fantasy-2026/unwritten-god`, `mixed-ages-2026/cedar-tournament`, `mixed-ages-2026/dream-orchestra`, `mixed-ages-2026/lantern-court`, `mixed-ages-2026/museum-midnight`, `mixed-ages-2026/rain-bureau`, `mixed-ages-2026/red-dune-post`, `noir-2026/absent-voters`, `noir-2026/false-verdict`, `noir-2026/strike-fund`, `noir-2026/white-ash`

- `fantasy-2026/dungeon-sanctuary` `cast.json#.npcs[1].reveal`: «Когда герои просят вместе пройти план ногами, признаёт авторство первого чертежа»
- `mixed-ages-2026/dream-orchestra` `cast.json#.npcs[0].reveal`: «Если спросить, зачем нужна точная афиша, рассказывает про свой прошлый показ»
- `lighthouse` `критика, twists (act-1…act-3, пять раз)`: «секрет союзника по вопросу»
- `fantasy-2026/dungeon-sanctuary` `критика, verdict`: «девять из десяти секретов раскрываются признанием на первый вопрос»

## Указания ведущему и круг «каждый игрок назовёт» внутри текста для чтения

Диалоги · заметно при игре подряд · кампаний: 26

«Попросите/спросите каждого игрока» встречается в 37 кампаниях (статистика: 29 и 22 кампании соответственно), критики отметили смешение с текстом для чтения в 26. Ведущий вынужден на ходу вырезать инструкции из того, что читает вслух, а одинаковый ритуал «круга» в конце вечера в каждой книге делает финалы вечеров неотличимыми.

**Что делать.** Проверка в аудите: в readAloud и ending нет повелительных указаний ведущему (Спросите, Попросите, Запишите, Отметьте); круговые вопросы перенести в отдельное поле tableGuidance и оставить не больше чем в трети завершений книги.

Кампании: `acorn-express`, `moon-pearl`, `collection-2026/sky-archipelago`, `dark-fantasy-2026/ash-tithe`, `dark-fantasy-2026/bellwether-hollow`, `dark-fantasy-2026/lantern-mere`, `dark-fantasy-2026/salt-widows`, `dark-fantasy-2026/thorn-abbey`, `fantasy-2026/basalt-bloom`, `fantasy-2026/dungeon-sanctuary`, `fantasy-2026/familiar-school`, `fantasy-2026/storm-kitchen`, `fantasy-2026/three-magicless-days`, `fantasy-2026/unwritten-god`, `mixed-ages-2026/cedar-tournament`, `mixed-ages-2026/copper-canyon`, `mixed-ages-2026/dream-orchestra`, `mixed-ages-2026/lantern-court`, `mixed-ages-2026/museum-midnight`, `mixed-ages-2026/paper-sea`, `mixed-ages-2026/silent-frequency`, `noir-2026/counterfeit-spring`, `noir-2026/false-verdict`, `noir-2026/quiet-exchange`, `noir-2026/room-608`, `noir-2026/seventh-negative`

- `dark-fantasy-2026/bellwether-hollow` `sessions-4.json#[0].ending`: «Попросите каждого игрока закончить одну фразу: «Я продолжу, если…» или «Я остановлюсь, если…».»
- `fantasy-2026/storm-kitchen` `sessions-4.json#[1].ending`: «Попросите каждого игрока прочесть или показать свою строку»
- `noir-2026/room-608` `sessions-3.json#[0].ending`: «Спросите каждого игрока, какое возражение его герой сегодня принял всерьёз»
- `acorn-express` `act-3.json#[0].scenes[2].play`: «По очереди предложите закончить одну фразу: «Я думал, что…», «Я рад, что ты…», «Мне нужна помощь с…».»

## Тайна раскрыта к первому–второму вечеру, середина передоказывает известное

Сюжет · заметно при игре подряд · кампаний: 25

Критики называют ранее раскрытие в 36 книгах и повтор уже доказанного в середине почти во всех. Это главный двигатель низких оценок поворотов (2–4) в фэнтези, смешанной серии и нуаре. Игроки замечают это внутри одной книги, а подряд — как общий ритм: вечер 2 отвечает на вопрос, вечера 3–6 повторяют опыт в новой декорации.

**Что делать.** В каждой книге вечер 2–3 должен давать половину правды и новый, больший вопрос (второй слой, второй виновник, цена); середину переписать так, чтобы каждый вечер менял гипотезу, а не подтверждал её.

Кампании: `acorn-express`, `moon-pearl`, `lighthouse`, `builtin/hollowmere`, `dark-fantasy-2026/lantern-mere`, `dark-fantasy-2026/last-ferryman`, `dark-fantasy-2026/moth-court`, `dark-fantasy-2026/winter-orchard`, `fantasy-2026/dungeon-sanctuary`, `fantasy-2026/familiar-school`, `fantasy-2026/storm-kitchen`, `fantasy-2026/three-magicless-days`, `fantasy-2026/basalt-bloom`, `mixed-ages-2026/museum-midnight`, `mixed-ages-2026/rain-bureau`, `mixed-ages-2026/silent-frequency`, `mixed-ages-2026/copper-canyon`, `noir-2026/absent-voters`, `noir-2026/room-608`, `noir-2026/last-round`, `noir-2026/strike-fund`, `noir-2026/quiet-exchange`, `noir-2026/seventh-negative`, `noir-2026/rain-check`, `noir-2026/counterfeit-spring`

- `mixed-ages-2026/museum-midnight` `sessions-1.json#[1].scenes[1].play`: «Получатся три и ноль при одной и той же памяти. Это полноценный самостоятельный путь к основной истине»
- `noir-2026/strike-fund` `handouts.json#[4].text`: «Приложение: восемнадцать пачек перенесены из Дома артели; у Тамары Вязовой 500, у Иосифа Карцева 300»
- `mixed-ages-2026/silent-frequency` `sessions-1.json#[1].readAloud`: «Ящик взял Олег, — говорит она ровно. — Мне предлагают подтвердить, что его получили мы»
- `acorn-express` `критика, verdict`: «двенадцать вечеров держатся на сюжете, который решён во втором: все открытия обезврежены заранее, середина пересказывает известное»

## Очевидный злодей, разоблачённый собственной бумагой или объявивший план сам

Антагонист · заметно при игре подряд · кампаний: 14

В нуаре этот поворот стоит в семи книгах из десяти (критики прямо пишут «очевидный злодей» для absent-voters, counterfeit-spring, quiet-exchange, room-608, seventh-negative; strike-fund — «злодей сам вручает признание»; last-round — подстава разоблачает сама себя). Серия читается подряд одной аудиторией 18+/21+, и после второй книги игроки ищут подписанный документ первым делом. Вне нуара тот же ход есть у черных и семейных книг (план злодея в раздатке).

**Что делать.** В нуаре оставить «самообличающий документ» не больше чем в двух книгах; в остальных дать двух-трёх живых подозреваемых до середины и перенести решающий документ в вечер 5–6. Злодеям чёрного фэнтези и фэнтези убрать письма-объявления плана или сделать их ложью.

Кампании: `noir-2026/absent-voters`, `noir-2026/counterfeit-spring`, `noir-2026/quiet-exchange`, `noir-2026/room-608`, `noir-2026/seventh-negative`, `noir-2026/strike-fund`, `noir-2026/last-round`, `collection-2026/sky-archipelago`, `dark-fantasy-2026/black-sun-forge`, `dark-fantasy-2026/moth-court`, `fantasy-2026/familiar-school`, `acorn-express`, `moon-pearl`, `lighthouse`

- `noir-2026/quiet-exchange` `clues.json#[2].statement`: «Таисия собственноручно ответила: «Встречу отменю. Сведения оставлю до восьми марок либо нового имени».»
- `noir-2026/strike-fund` `handouts.json#[4].text`: «Я, Глеб Сумарин, предлагаю предоставить 1800 крон из моего резерва.»
- `noir-2026/seventh-negative` `clues.json#[3].statement`: «Непрерывная последовательность показывает, как Вера намеренно ударяет Льва сценической скобой»
- `dark-fantasy-2026/black-sun-forge` `handouts.json#[0].text`: «Я не прячусь и не стану лгать о том, что делаю.»
- `fantasy-2026/familiar-school` `handouts.json#[1].text`: «я проверил это на себе и ни о чём не жалею.»

## Старая вина наставника или хранителя

Поворот · заметно при игре подряд · кампаний: 12

Двенадцать книг для 8+, 12+ и 14+ используют один эмоциональный поворот: мудрый взрослый когда-то ошибся и признаётся. Все три семейные книги (Марфа, Руна/Северин, Эльма и Нора) — подряд одной семьёй это заметно уже на второй книге.

**Что делать.** Оставить вину наставника в одной семейной книге (acorn-express или lighthouse) и в одной книге смешанной серии; в остальных заменить на другой тип секрета (чужая тайна, которую наставник хранит ради кого-то, ошибка младшего, конфликт двух взрослых).

Кампании: `acorn-express`, `lighthouse`, `moon-pearl`, `mixed-ages-2026/red-dune-post`, `mixed-ages-2026/cedar-tournament`, `mixed-ages-2026/museum-midnight`, `fantasy-2026/familiar-school`, `fantasy-2026/dragon-retirement`, `fantasy-2026/three-magicless-days`, `fantasy-2026/small-banner`, `dark-fantasy-2026/winter-orchard`, `dark-fantasy-2026/last-ferryman`

- `mixed-ages-2026/red-dune-post` `handouts.json#[4].text`: «Однажды я сказала, что ваши открытки не подходят для серьёзной оранжереи.»
- `fantasy-2026/familiar-school` `cast.json#.npcs[0].secret`: «Мара отмахнулась от жалобы Крена на привычку отвечать немедленно»
- `lighthouse` `handouts.json#[5].text`: «Разрешаем задержать путь у Фонарной Гавани на ОДНУ МИНУТУ, чтобы удержать причал.»
- `mixed-ages-2026/cedar-tournament` `cast.json#.npcs[0].secret`: «Ива боится, что её любовь к спокойным упражнениям сдерживает амбициозных учеников.»
- `fantasy-2026/dragon-retirement` `cast.json#.npcs[0].secret`: «Ему нравится восторг толпы сильнее, чем он признаёт.»

## Анти-поворот: тайны нет, страх ложный, поломки нет

Поворот · заметно при игре подряд · кампаний: 10

В смешанной серии это почти фирменный ход (lantern-court дважды: «подделки нет», «скрытой страницы нет»; paper-sea «за таинственной дверью — ничего»; rain-bureau «кражи не было»), и он объясняет средний балл поворотов 3,1. В чёрном фэнтези 14+ тот же ход обезвреживает хоррор в трёх книгах подряд (ash-tithe, thorn-abbey, winter-orchard). Один раз это свежо, пятый раз — обещание, которое книга не выполняет.

**Что делать.** Оставить анти-поворот как тему в одной книге смешанной серии (lantern-court) и одной книге фэнтези; в остальных под снятой ложной тайной должна лежать настоящая (чужой умысел, цена, второй участник).

Кампании: `mixed-ages-2026/lantern-court`, `mixed-ages-2026/paper-sea`, `mixed-ages-2026/rain-bureau`, `mixed-ages-2026/copper-canyon`, `fantasy-2026/three-magicless-days`, `fantasy-2026/dragon-retirement`, `dark-fantasy-2026/ash-tithe`, `dark-fantasy-2026/thorn-abbey`, `dark-fantasy-2026/winter-orchard`, `lighthouse`

- `mixed-ages-2026/lantern-court` `pocket.json#.rumours[2].note`: «Поговорка, а не правда: обе печати подлинны»
- `mixed-ages-2026/rain-bureau` `clues.json#[5].statement`: «Все шесть учебных образцов на месте; пломбы и масса совпадают с записями предыдущего дня.»
- `fantasy-2026/three-magicless-days` `clues.json#[0].statement`: «Соседи и самостоятельные бытовые чары весной согласовали три выходных.»
- `dark-fantasy-2026/thorn-abbey` `world.json#.truth[0]`: «Они не хранят души и не питаются болью.»
- `dark-fantasy-2026/winter-orchard` `clues.json#[4].statement`: «След гостя остаётся внутри мякоти и не переходит на ручки, ткань или руки носильщиков.»

## Нуар живёт на одном списке имён

Имена · заметно при игре подряд · кампаний: 10

В шести нуарах из десяти есть Вера, Нина, Тамара, Павел, Лидия; Антон, Дина, Григорий — в пяти, Софья, Раиса, Елена — в трёх-четырёх. Seventh-negative собирает больше всего общих имён. Игроки, у которых Вера была клиенткой в quiet-exchange, встретят Веру-убийцу в seventh-negative — это ломает доверие к имени.

**Что делать.** Составить для нуара общий реестр имён и переименовать повторы так, чтобы каждое имя встречалось в серии один раз (в первую очередь seventh-negative, counterfeit-spring, false-verdict, white-ash, room-608).

Кампании: `noir-2026/false-verdict`, `noir-2026/last-round`, `noir-2026/quiet-exchange`, `noir-2026/seventh-negative`, `noir-2026/strike-fund`, `noir-2026/white-ash`, `noir-2026/counterfeit-spring`, `noir-2026/room-608`, `noir-2026/rain-check`, `noir-2026/absent-voters`

- `noir-2026/seventh-negative` `library-stats.md (имена)`: «Вера: 11 кампаний, из них шесть нуаров; в seventh-negative Вера — убийца»
- `noir-2026/quiet-exchange` `clues.json#[2].statement`: «Вера письменно прекратила поручение.»
- `noir-2026/strike-fund` `handouts.json#[4].text`: «у Тамары Вязовой 500, у Иосифа Карцева 300»
- `noir-2026/counterfeit-spring` `clues.json#[1].statement`: «Тамара Ситник. Декоративный вариант. Три белых бутона.»

## Раздатка или текст вслух раньше времени выдаёт тайну

Приём · заметно при игре подряд · кампаний: 9

Механизм один: раздатку выдают «сразу» или текст для чтения вслух повторяет поле для ведущего. В strike-fund это подтверждённая критическая находка (ответ на главный вопрос в раздатке первого вечера), в basalt-bloom вступление последнего вечера раскрывает финал. Игроки замечают мгновенно.

**Что делать.** Автоматическая сверка: ни одна раздатка, выдаваемая до вечера перелома, и ни один readAloud/ending не содержит строк из truth и secret; утечки переписать или разделить раздатку на части.

Кампании: `noir-2026/strike-fund`, `dark-fantasy-2026/black-sun-forge`, `collection-2026/salt-meridian`, `dark-fantasy-2026/moth-court`, `mixed-ages-2026/museum-midnight`, `mixed-ages-2026/silent-frequency`, `fantasy-2026/basalt-bloom`, `noir-2026/last-round`, `noir-2026/rain-check`

- `dark-fantasy-2026/black-sun-forge` `handouts.json#[3].text`: «Своим по сердцу не бить. Пустую кромку оставить для настоящего врага.»
- `collection-2026/salt-meridian` `handouts.json#[0].text`: «журнал отдан Инне +1»
- `dark-fantasy-2026/moth-court` `handouts.json#[1].text`: «Груз — изнанки с удерживаемыми лицами; наружные маски в счёт груза не входят.»
- `noir-2026/rain-check` `sessions-2.json#[0].ending`: «Клара идёт за отрядом трамваями на 15–20 минут позже.»
- `noir-2026/last-round` `sessions-2.json#[0].ending`: «Ответ через общую кухню Дома самостоятельных комнат может прийти уже сегодня»

## Одна схема развилок на всю библиотеку: открытие / отказ / поражение

Развилки · заметно при игре подряд · кампаний: 8

Все 53 файла table-routes имеют одинаковый набор ключей (decision, discovery, refusal, defeat, chapters) и одну интонацию: отказ — «не берёмся за X, останемся с Y и займёмся тихим делом», концовка отказа — «родные/семьи решают». Список campaigns показывает примеры; схема общая для всех 53 книг с этим файлом. Ведущий, который ведёт третью книгу, узнает форму с первой строки; игрокам это видно меньше.

**Что делать.** При пересборке table-routes разрешить книге свой набор типовых развилок (торг, погоня, раскол отряда, сдача улики, бегство), а отказ писать как реальную альтернативную ветку с ценой, а не как тихую мирную сцену.

Кампании: `acorn-express`, `lighthouse`, `moon-pearl`, `collection-2026/ash-testament`, `dark-fantasy-2026/salt-widows`, `fantasy-2026/storm-kitchen`, `mixed-ages-2026/paper-sea`, `noir-2026/rain-check`

- `acorn-express` `table-routes.json#.refusal.choice`: «Не повезём Сердце. Останемся у ручья с Ри и проверим, почему здесь пропадает вода.»
- `noir-2026/rain-check` `table-routes.json#.refusal.choice`: «Погоню не начинаем. Останемся с родными у могилы и попробуем установить имя похороненного.»
- `fantasy-2026/storm-kitchen` `table-routes.json#.refusal.choice`: «За общий пир не берёмся. Заварим чай тем, кто захочет остаться после смены.»
- `mixed-ages-2026/paper-sea` `table-routes.json#.refusal.choice`: «Дописать роман отказываемся. Поставим на столе чистый лист для Руты, когда она захочет ответить.»
- `dark-fantasy-2026/salt-widows` `table-routes.json#.refusal.choice`: «Гарпунов брать не будем. Вывезем людей с разорённых стоянок.»

## Нуарные концовки «правда против укрытия»

Концовки · заметно при игре подряд · кампаний: 8

Восемь нуаров из десяти предлагают один выбор финала: огласить правду публично, сдать её закрыто, оставить людей в тени или договориться о молчании. Серия рассчитана на подряд; к третьей книге стол знает меню заранее. Rain-check («Живым», «В чужих руках», «Последний свидетель») и false-verdict показывают, что серия умеет иначе.

**Что делать.** Переписать финалы минимум четырёх нуаров на другие оси: цена для самих сыщиков, спасение против поимки, выбор, кого из двух виновных брать, проигрыш системе с личной победой.

Кампании: `noir-2026/absent-voters`, `noir-2026/counterfeit-spring`, `noir-2026/quiet-exchange`, `noir-2026/room-608`, `noir-2026/seventh-negative`, `noir-2026/white-ash`, `noir-2026/strike-fund`, `noir-2026/last-round`

- `noir-2026/room-608` `world.json#.endings[0].title`: «Доказанное дело, закрытые имена»
- `noir-2026/seventh-negative` `world.json#.endings[1].title`: «Доказательства за закрытой дверью»
- `noir-2026/quiet-exchange` `world.json#.endings[2].title`: «Молчание по договорённости»
- `noir-2026/white-ash` `world.json#.endings[1].title`: «Оплаченная тишина машин»
- `noir-2026/absent-voters` `world.json#.endings[2].title`: «Тишина по собственной воле»

## Свидетель, который «видел сам», и «Я двадцать лет…»

Диалоги · местами заметно при игре подряд · кампаний: 27

Формула показаний «только то, что видел сам» стоит в 23 кампаниях (в silent-frequency критик пишет, что её повторяют почти все НИП); «Я двадцать лет…» — восемь кампаний, пять из них нуар и чёрное фэнтези. Это след редакторского правила о честных свидетелях, который стал речевым тиком.

**Что делать.** Правило честных показаний держать в полях для ведущего; в репликах — не больше одного «видел сам» на книгу; «двадцать лет» заменить на конкретный стаж и деталь ремесла.

Кампании: `builtin/hollowmere`, `builtin/ravenford`, `collection-2026/ash-testament`, `collection-2026/clockwork-carnival`, `collection-2026/last-orbit`, `collection-2026/glass-republic`, `dark-fantasy-2026/lantern-mere`, `dark-fantasy-2026/winter-orchard`, `dark-fantasy-2026/ash-tithe`, `fantasy-2026/basalt-bloom`, `fantasy-2026/dragon-retirement`, `fantasy-2026/dungeon-sanctuary`, `fantasy-2026/familiar-school`, `fantasy-2026/mountain-wedding`, `mixed-ages-2026/cedar-tournament`, `mixed-ages-2026/lantern-court`, `mixed-ages-2026/paper-sea`, `mixed-ages-2026/rain-bureau`, `mixed-ages-2026/red-dune-post`, `mixed-ages-2026/silent-frequency`, `noir-2026/absent-voters`, `noir-2026/counterfeit-spring`, `noir-2026/quiet-exchange`, `noir-2026/seventh-negative`, `noir-2026/strike-fund`, `noir-2026/rain-check`, `noir-2026/room-608`

- `dark-fantasy-2026/lantern-mere` `sessions-2.json#[1].scenes[0].play`: «Это я видела сама. Больше ничего утверждать не стану».»
- `fantasy-2026/dragon-retirement` `sessions-3.json#[1].scenes[1].play`: «Улта рассказывает, что видела сама»
- `collection-2026/glass-republic` `sessions-1.json#[1].scenes[2].play`: «Стекло так не весит. Я двадцать лет таскаю стекло».»
- `noir-2026/counterfeit-spring` `sessions-2.json#[0].scenes[0].play`: «Я двадцать лет торгую светильниками и знаю, о чём говорю»
- `noir-2026/quiet-exchange` `sessions-4.json#[0].scenes[0].play`: «Я двадцать лет помню, кому когда удобно отвечать».»

## Костюмерный набор НИП: карандаш за ухом, очки на шнурке, соломенная шляпа, клеёнчатая обложка

Стиль · местами заметно при игре подряд · кампаний: 22

«Карандаш за ухом» — 16 кампаний, «очки на шнурке» — 9 (пять из них коллекция), «в соломенной шляпе» — 8 (уютные книги), «в клеёнчатой обложке» — 10. В коллекции три книги подряд (glass-republic, hollow-choir, last-orbit) одевают служащих одинаково. Игроки видят это в карточках героев и НИП на экране.

**Что делать.** Заменить приметы так, чтобы каждая встречалась не больше чем в трёх кампаниях и никогда дважды в одной серии; приметы выводить из мира (материал, ремесло, климат).

Кампании: `collection-2026/glass-republic`, `collection-2026/hollow-choir`, `collection-2026/last-orbit`, `collection-2026/velvet-ledger`, `collection-2026/sky-archipelago`, `dark-fantasy-2026/bellwether-hollow`, `dark-fantasy-2026/lantern-mere`, `fantasy-2026/basalt-bloom`, `fantasy-2026/dragon-retirement`, `fantasy-2026/small-banner`, `fantasy-2026/storm-kitchen`, `fantasy-2026/three-magicless-days`, `mixed-ages-2026/museum-midnight`, `mixed-ages-2026/paper-sea`, `mixed-ages-2026/silent-frequency`, `mixed-ages-2026/rain-bureau`, `mixed-ages-2026/root-city`, `noir-2026/rain-check`, `noir-2026/last-round`, `noir-2026/seventh-negative`, `acorn-express`, `moon-pearl`

- `collection-2026/hollow-choir` `cast.json#.npcs[7].look`: «Архитекторский жилет, складная линейка, планшет с калькой, карандаш за ухом.»
- `collection-2026/last-orbit` `cast.json#.npcs[2].look`: «Чернила на пальцах, разглаженная роба заключённой с номером Б-031, очки на шнурке.»
- `collection-2026/glass-republic` `cast.json#.npcs[3].look`: «Строгая кофта под цепью канцлера, очки на шнурке, пометки на полях речи.»
- `fantasy-2026/small-banner` `cast.json#.npcs[8].look`: «Ладонница в соломенной шляпе, с сумкой черепков»
- `collection-2026/velvet-ledger` `clues.json#[11].appearance`: «Узкая книжка в клеёнчатой обложке, перетянутая резинкой»

## Четвёртая концовка «честно незавершённое»

Концовки · местами заметно при игре подряд · кампаний: 20

У 31 книги ровно четыре концовки, и в 22 одна из них — бережный незавершённый исход («не всё поместилось», «меньше, чем ожидали», «принято, ещё не доставлено»). Внутри одной книги это хорошая страховка; через серию меню концовок становится одинаковым: полный успех, компромисс, тихое частное решение, честная незаконченность. В смешанной серии такая концовка стоит в девяти книгах из десяти.

**Что делать.** Для каждой серии составить карту форм концовок и не повторять одну форму больше чем в трёх книгах серии; хотя бы одна концовка в книге должна быть настоящим провалом или горькой победой с видимой ценой.

Кампании: `fantasy-2026/unwritten-god`, `mixed-ages-2026/dream-orchestra`, `mixed-ages-2026/rain-bureau`, `mixed-ages-2026/root-city`, `mixed-ages-2026/museum-midnight`, `mixed-ages-2026/silent-frequency`, `mixed-ages-2026/red-dune-post`, `mixed-ages-2026/copper-canyon`, `mixed-ages-2026/lantern-court`, `mixed-ages-2026/paper-sea`, `mixed-ages-2026/cedar-tournament`, `noir-2026/false-verdict`, `noir-2026/last-round`, `noir-2026/room-608`, `noir-2026/white-ash`, `noir-2026/strike-fund`, `dark-fantasy-2026/ash-tithe`, `dark-fantasy-2026/lantern-mere`, `fantasy-2026/familiar-school`, `fantasy-2026/dragon-retirement`

- `fantasy-2026/unwritten-god` `world.json#.endings[3].title`: «Незавершённое большое чудо»
- `mixed-ages-2026/dream-orchestra` `world.json#.endings[3].title`: «Незавершённая изнанка»
- `mixed-ages-2026/rain-bureau` `world.json#.endings[3].title`: «Незавершённая афиша»
- `mixed-ages-2026/root-city` `world.json#.endings[2].title`: «Понятное «пока нет»
- `noir-2026/false-verdict` `world.json#.endings[3].title`: «Честная отсрочка»

## Личные линии героев декоративны

Развилки · местами заметно при игре подряд · кампаний: 16

Готовые герои с крючками и личными вопросами есть во всех книгах, но в 16 критики нашли, что ни одна сцена их не разыгрывает. Ключевые выборы в целом: 283 значимых, 188 слабых, 113 косметических, 26 рельсовых — личные линии дают большую часть слабых.

**Что делать.** Для каждого готового героя — одна сцена, где его крючок меняет ход вечера, и одна строка эпилога, зависящая от его личного вопроса.

Кампании: `acorn-express`, `collection-2026/glass-republic`, `collection-2026/hollow-choir`, `dark-fantasy-2026/lantern-mere`, `dark-fantasy-2026/last-ferryman`, `dark-fantasy-2026/marrow-crown`, `dark-fantasy-2026/winter-orchard`, `fantasy-2026/impossible-fair`, `fantasy-2026/three-magicless-days`, `mixed-ages-2026/copper-canyon`, `mixed-ages-2026/museum-midnight`, `mixed-ages-2026/rain-bureau`, `mixed-ages-2026/root-city`, `noir-2026/false-verdict`, `noir-2026/quiet-exchange`, `noir-2026/room-608`

- `dark-fantasy-2026/last-ferryman` `критика F05`: «личные вопросы ни разу не задаются в сценах (поиск по сессиям: ни одного упоминания)»
- `fantasy-2026/impossible-fair` `критика F08`: «Имена героев встречаются только в полях spotlight»
- `mixed-ages-2026/copper-canyon` `критика F02`: «их зацепки, связи и личные вопросы ни разу не возвращаются (проверено поиском по всем именам героев)»

## Запахи мокрой шерсти и воска и формула тишины

Стиль · местами заметно при игре подряд · кампаний: 14

Мокрая шерсть — 23 кампании, «пахнет воском» — 16, «становится так тихо, что слышно, как…» — 12 кампаний, почти всегда в кульминации. Оба встроенных приключения открываются одной и той же мокрой шерстью — их обычно играют первыми и подряд. Сами по себе запахи уместны; вредит одинаковая формула в главных сценах.

**Что делать.** Развести первые абзацы ravenford и hollowmere; формулу тишины оставить не больше чем в трёх кампаниях; запахи брать из материала места (соль, известь, жжёный сахар, машинное масло), а не из общего запаса.

Кампании: `builtin/hollowmere`, `builtin/ravenford`, `acorn-express`, `collection-2026/glass-republic`, `collection-2026/hollow-choir`, `collection-2026/velvet-ledger`, `dark-fantasy-2026/bellwether-hollow`, `dark-fantasy-2026/moth-court`, `dark-fantasy-2026/lantern-mere`, `dark-fantasy-2026/salt-widows`, `mixed-ages-2026/cedar-tournament`, `mixed-ages-2026/copper-canyon`, `noir-2026/room-608`, `noir-2026/white-ash`

- `builtin/ravenford` `book.json#.chapters[0].pages[0].text`: «На Рыночной площади пахнет горячим хлебом и мокрой шерстью.»
- `builtin/hollowmere` `book.json#.chapters[0].pages[0].text`: «У северных ворот Равенфорда пахнет мокрой шерстью и колёсной мазью.»
- `collection-2026/hollow-choir` `world.json#.locations[1].description`: «Пахнет воском и мокрой шерстью.»
- `dark-fantasy-2026/salt-widows` `sessions-1.json#[0].readAloud`: «на площади становится так тихо, что слышно, как ветер пересыпает соль по камням.»
- `collection-2026/velvet-ledger` `sessions-4.json#[1].ending`: «на полу биржи становится так тихо, что слышно, как поскрипывают бархатные перегородки.»

## Общий набор жестов: ладонь, взгляд поверх, глаза в пол

Стиль · местами заметно при игре подряд · кампаний: 13

Проверено в контексте: «кладёт ладонь на» — 23 кампании (38 раз), «долго смотрит на» — 22, «не поднимая глаз» — 19 (39 раз), «вытирает ладони/руки о» — 16, «смотрит на вас поверх» — 13, «переминается с ноги на ногу» — 12. Это нормальный русский, но одни и те же жесты стоят в ключевых сценах; подряд в одной серии (коллекция: шесть книг с «кладёт ладонь на») ведущий читает одну и ту же пантомиму.

**Что делать.** Порог в аудите: каждый из этих жестов не чаще чем в 5 кампаниях и не более одного раза на книгу; при правке заменять жест на действие, связанное с ремеслом и предметом НИП.

Кампании: `collection-2026/ash-testament`, `collection-2026/ember-crown`, `collection-2026/glass-republic`, `collection-2026/salt-meridian`, `collection-2026/velvet-ledger`, `dark-fantasy-2026/salt-widows`, `dark-fantasy-2026/thorn-abbey`, `fantasy-2026/dragon-retirement`, `fantasy-2026/storm-kitchen`, `mixed-ages-2026/lantern-court`, `acorn-express`, `noir-2026/room-608`, `noir-2026/quiet-exchange`

- `collection-2026/ash-testament` `sessions-2.json#[1].scenes[0].readAloud`: «Ефим сходит с дороги, подходит к столбу и кладёт ладонь на обугленное дерево.»
- `collection-2026/salt-meridian` `sessions-1.json#[1].scenes[2].play`: «Нэра кладёт ладонь на камень: «Соль на камень — и тьма»
- `fantasy-2026/dragon-retirement` `sessions-1.json#[1].scenes[0].readAloud`: «Дракон замирает с поднятой ногой, как цапля, и смотрит на вас поверх сползших очков.»
- `acorn-express` `act-3.json#[0].scenes[0].readAloud`: «Сова строго смотрит на вас поверх очков»
- `collection-2026/glass-republic` `sessions-1.json#[1].scenes[3].play`: «Про записку генерала — не поднимая глаз: «Генерал считает нас друзьями. Пусть считает».»

## Чудовище/угроза оказывается жертвой, живым или не злым

Поворот · местами заметно при игре подряд · кампаний: 12

Ход «угроза не злая, а голодная/испуганная/живая» есть в 12 книгах, но разнесён по сериям и в семейных и уютных книгах соответствует жанру. Заметен там, где идёт подряд в одной аудитории: фэнтези 12+ (unwritten-god, mountain-wedding, dragon-retirement, dungeon-sanctuary) и семейные (acorn-express, lighthouse). Salt-widows сознательно обращает ход («зверь опасен сам по себе») — хороший контрпример.

**Что делать.** В фэнтези 2026 оставить сочувственную угрозу в двух книгах, а в двух других дать противника с собственной целью; в семейных книгах развести: живой груз (acorn-express) оставить, Северину в lighthouse дать активную вину, а не страх.

Кампании: `acorn-express`, `lighthouse`, `collection-2026/winter-caravan`, `collection-2026/hollow-choir`, `collection-2026/ember-crown`, `dark-fantasy-2026/bellwether-hollow`, `dark-fantasy-2026/salt-widows`, `fantasy-2026/unwritten-god`, `fantasy-2026/mountain-wedding`, `fantasy-2026/dragon-retirement`, `fantasy-2026/dungeon-sanctuary`, `mixed-ages-2026/root-city`

- `collection-2026/winter-caravan` `clues.json#[8].statement`: «Стая не охотится на обоз: она бежит от загонщика, а обоз у неё на дороге.»
- `fantasy-2026/unwritten-god` `clues.json#[7].statement`: «это свидетельствует о живом теле, а не о камне на невидимой подвеске.»
- `dark-fantasy-2026/bellwether-hollow` `world.json#.pitch`: «можно ли жить рядом с тем, кто научился голодать по человеческим именам.»
- `lighthouse` `act-4.json#[0].scenes[1].play`: «сначала хотел спасти причал, потом боялся выключить защиту, потом перестал слушать тех, кого защищал.»
- `collection-2026/hollow-choir` `clues.json#[9].statement`: «Гаспар Урм — первый забранный, сто девятнадцать лет назад.»

## Язык согласия и тренинга в игровой прозе

Диалоги · местами заметно при игре подряд · кампаний: 11

«Никто не обязан» стоит в 36 кампаниях; там, где это граница безопасности (world.json#.boundaries), это правильно и не трогается. Проблема — когда язык согласия проникает в play, ending и реплики НИП: критики восьми книг пишут «тренинг», «семинар», «процедура согласий». Для нуара 18+/21+ и чёрного фэнтези это ломает жанр.

**Что делать.** Держать согласие в boundaries и tableGuidance; из сцен, концовок вечеров и реплик убрать формулы «никто не обязан», «можно ответить за героя», «по очереди назовите».

Кампании: `collection-2026/ash-testament`, `dark-fantasy-2026/bellwether-hollow`, `dark-fantasy-2026/lantern-mere`, `dark-fantasy-2026/last-ferryman`, `fantasy-2026/mountain-wedding`, `mixed-ages-2026/lantern-court`, `mixed-ages-2026/museum-midnight`, `mixed-ages-2026/paper-sea`, `noir-2026/absent-voters`, `noir-2026/counterfeit-spring`, `noir-2026/room-608`

- `dark-fantasy-2026/last-ferryman` `sessions-4.json#[1].scenes[1].failForward`: «Никто не обязан умереть вместо другого»
- `dark-fantasy-2026/bellwether-hollow` `sessions-1.json#[0].scenes[2].play`: «Никто не обязан отвечать первым.»
- `dark-fantasy-2026/lantern-mere` `sessions-2.json#[1].ending`: «на воде остаётся пауза, в которой никто не обязан немедленно заговорить»
- `noir-2026/absent-voters` `критика, verdict`: «Сцены написаны как упражнения по согласию для стола («один участник…, другой…»)»

## Общие имена всей библиотеки

Имена · местами заметно при игре подряд · кампаний: 11

Мира — 10 кампаний (и во встроенной ravenford), Сава и Рада — по 8, museum-midnight одна содержит Веру, Миру, Саву, Раду, Нику, Бориса, Льва. Между сериями это заметно меньше, чем внутри нуара, но смешанная серия 12+ и фэнтези 12+ играются одной аудиторией.

**Что делать.** Реестр имён на всю библиотеку в аудите текстов: имя главного НИП не повторяется в другой кампании той же аудитории; museum-midnight, red-dune-post и rain-bureau переименовать первыми.

Кампании: `dark-fantasy-2026/thorn-abbey`, `dark-fantasy-2026/winter-orchard`, `fantasy-2026/dragon-retirement`, `fantasy-2026/storm-kitchen`, `fantasy-2026/unwritten-god`, `mixed-ages-2026/cedar-tournament`, `mixed-ages-2026/dream-orchestra`, `mixed-ages-2026/museum-midnight`, `mixed-ages-2026/red-dune-post`, `noir-2026/counterfeit-spring`, `builtin/ravenford`

- `mixed-ages-2026/museum-midnight` `library-stats.md (имена)`: «Мира: 10 кампаний; Сава: 8; Рада: 8; Вера: 11»
- `mixed-ages-2026/dream-orchestra` `cast.json#.npcs[0].reveal`: «Если спросить, зачем нужна точная афиша, рассказывает про свой прошлый показ»
- `builtin/ravenford` `критика F01`: «Вступление, приказчик и Мира у Северных ворот»

## НИП говорят одной афористической каденцией

Диалоги · местами заметно при игре подряд · кампаний: 10

По отдельности реплики хороши (npcVoices: 436 distinct против 62 generic), но в десяти книгах почти все НИП говорят одной формой: двухтактная антитеза «X — да. Y — нет», «не X, а Y», оговорка «решайте». Через библиотеку формула становится голосом автора; критики ember-crown, storm-kitchen, moth-court, room-608 пишут об этом прямо.

**Что делать.** В каждой из десяти книг оставить антитезу двум-трём НИП, остальным дать другие речевые приметы (сбивчивость, вопросы, длинные периоды, профжаргон, юмор).

Кампании: `collection-2026/ember-crown`, `collection-2026/winter-caravan`, `dark-fantasy-2026/ash-tithe`, `dark-fantasy-2026/moth-court`, `fantasy-2026/impossible-fair`, `fantasy-2026/storm-kitchen`, `mixed-ages-2026/dream-orchestra`, `mixed-ages-2026/silent-frequency`, `mixed-ages-2026/paper-sea`, `noir-2026/room-608`

- `collection-2026/ember-crown` `cast.json#.npcs[1].voice`: «Считаю сотни. Не считаю обид».»
- `collection-2026/winter-caravan` `cast.json#.npcs[1].voice`: «Сани — не люди. Сани бросают».»
- `dark-fantasy-2026/moth-court` `sessions-2.json#[0].scenes[2].play`: «Кто видел странное — говорите, что видели. Домыслы оставьте себе».»
- `noir-2026/room-608` `sessions-4.json#[0].scenes[0].play`: «Стул покажу — где стоял, как сидел. Изображать никого не буду».»
- `mixed-ages-2026/dream-orchestra` `sessions-2.json#[0].scenes[1].play`: «я бы за это заплатила, но решать вам»

## Запись, подпись или договор как сама магия мира

Приём · местами заметно при игре подряд · кампаний: 9

Девять книг строят чудо на бумаге: книга порога, реестр долгов, отчёт, написанный заранее, обычай чтения, подпись, склеившая образ, клятвы-шипы, протокол-продление. В коллекции 21+ (hollow-choir, velvet-ledger, glass-republic) и 16+ (last-orbit) это четыре книги одной серии — подряд это читается как авторская подпись.

**Что делать.** Оставить бумажную магию там, где она — ядро (hollow-choir, velvet-ledger, last-orbit); в glass-republic, lantern-court и lighthouse сместить механизм с документа на поступок или место.

Кампании: `collection-2026/hollow-choir`, `collection-2026/velvet-ledger`, `collection-2026/last-orbit`, `collection-2026/glass-republic`, `dark-fantasy-2026/lantern-mere`, `dark-fantasy-2026/thorn-abbey`, `dark-fantasy-2026/bellwether-hollow`, `lighthouse`, `mixed-ages-2026/lantern-court`

- `collection-2026/velvet-ledger` `handouts.json#[6].text`: «Рука хозяина не пишет: его звон велит Реестру читать»
- `dark-fantasy-2026/lantern-mere` `world.json#.truth[0]`: «Вода склеила жесты обычной встречи с поздней подписью о Сене.»
- `dark-fantasy-2026/thorn-abbey` `world.json#.truth[0]`: «Шипы сохраняют невыполнимые обещания, которые их владельцы продолжают считать нерушимыми.»
- `lighthouse` `handouts.json#[13].text`: «Реестр продлений службы Атласа. Запись первая, день Большого Шторма: одна минута по протоколу № 1.»

## Подопечный выбирает сам, герои лишь держат место

Концовки · местами заметно при игре подряд · кампаний: 7

Финальное решение принимает НИП, а героям остаётся создать условия. Тема согласия честная, но в семи книгах кульминация отнята у игроков; критики отдельно отмечают, что в paper-sea выбор героини происходит за кадром, а в lantern-mere светлый финал выбирает ведущий.

**Что делать.** Сохранить выбор НИП как последний шаг, но сделать так, чтобы варианты, между которыми он выбирает, были созданы конкретными решениями героев в вечерах 5–7 (а не заданы книгой).

Кампании: `acorn-express`, `dark-fantasy-2026/lantern-mere`, `dark-fantasy-2026/winter-orchard`, `fantasy-2026/dungeon-sanctuary`, `mixed-ages-2026/paper-sea`, `mixed-ages-2026/red-dune-post`, `noir-2026/last-round`

- `dark-fantasy-2026/lantern-mere` `world.json#.endings[1].title`: «Прощание, которое выбрала она»
- `fantasy-2026/dungeon-sanctuary` `world.json#.endings[3].title`: «Право не открываться»
- `mixed-ages-2026/red-dune-post` `world.json#.endings[0].title`: «Стол с запасным местом»
- `noir-2026/last-round` `world.json#.endings[0].title`: «Адрес остаётся у человека»

## Закон мира, выведенный опытом

Приём · почти незаметно при игре подряд · кампаний: 8

Хороший приём: правило находят наблюдением без броска, критики почти везде ставят ему «fair». Повтор безвреден, кроме чёрного фэнтези, где три книги подряд (bellwether-hollow, black-sun-forge, marrow-crown) открываются одинаково — опыт с правилом чудовища в первом вечере.

**Что делать.** Не трогать как класс; в чёрном фэнтези развести момент открытия (в одной книге правило ложное, в другой его продаёт НИП, в третьей оно меняется после перелома).

Кампании: `dark-fantasy-2026/bellwether-hollow`, `dark-fantasy-2026/black-sun-forge`, `dark-fantasy-2026/marrow-crown`, `fantasy-2026/unwritten-god`, `fantasy-2026/small-banner`, `fantasy-2026/basalt-bloom`, `mixed-ages-2026/dream-orchestra`, `mixed-ages-2026/rain-bureau`

- `dark-fantasy-2026/marrow-crown` `clues.json#[5].statement`: «Длинная сухая фигура идёт к тёплой кости, даже когда человек уходит в другую сторону.»
- `dark-fantasy-2026/black-sun-forge` `clues.json#[4].statement`: «Если вынуть соединение до удара, новый зубец не возникает.»
- `mixed-ages-2026/dream-orchestra` `clues.json#[0].statement`: «Повтор одного рисунка держит ступень твёрдой; смена рисунка размягчает её; пауза открывает шов.»
- `fantasy-2026/unwritten-god` `clues.json#[0].statement`: «Край повреждения совпадает с краем тени плавника.»

## Служебные и обычные фразы — не тики

Стиль · почти незаметно при игре подряд · кампаний: 3

Самые частые совпадения в статистике — обычный русский («с тех пор», «до сих пор», «ни разу не», «друг на друга») и служебная строка карты, которую видит только ведущий. Их править не нужно; список campaigns условен (фраза есть почти везде).

**Что делать.** Не трогать; исключить эти фразы из порогов аудита, чтобы не шуметь.

Кампании: `acorn-express`, `lighthouse`, `moon-pearl`

- `acorn-express` `library-stats.md`: «на карте отмечаются места известные группе» — 38 кампаний, по одному разу»
- `lighthouse` `library-stats.md`: «с тех пор» — 42 кампании; «до сих пор» — 35»

## По сериям

### collection-2026

Лучшая серия библиотеки (средние 6,3/5,6/7,3/6,5/6,1): у каждой книги свой жанровый мотор, и только здесь повороты стабильно выше 5. Слабость общая для всех десяти — table-routes не сверены (в ash-testament, last-orbit, winter-caravan критично), бумажная магия в четырёх книгах и одинаковый костюмерный набор НИП. Править нужно логику финалов и маршруты, а не сюжеты.

Сильнее всего: collection-2026/last-orbit — 35 (7/7/7/8/6): отчёт о мятеже, написанный заранее, делает пророчество механикой «исполнить или сломать строку», перелом вечера 4 стол собирает сам; слабы только концы и table-routes.; collection-2026/hollow-choir — 35 (7/7/8/6/7): дом, который ходит на ударах часов, Книга порога как очередь и честный хоррор без бросков на улики; гости повторяют одни и те же фразы, личные вопросы героев не возвращаются.; collection-2026/clockwork-carnival — 35 (7/6/7/8/7): ясная афера с открытым листком розыска и предательством, спрятанным в вещах; лучшие голоса НИП библиотеки.

Слабее всего: collection-2026/sky-archipelago — 29 (6/4/6/7/6): судья вычисляется к третьему вечеру, разоблачение держится на нелогичной ошибке с перчаткой; 7 подтверждённых замечаний.; collection-2026/velvet-ledger — 30 (6/5/7/6/6): продажа колокольчика нарушает закон Книги, 9 подтверждённых замечаний — больше всех в серии.; collection-2026/glass-republic — 30 (6/6/7/6/5): финал нарушает правило, которое игрокам повторили шесть раз («кого прочтёте, тому знамёна»).

### dark-fantasy-2026

Серия с самым большим разбросом: две книги уровня коллекции и шесть книг на 23–27 баллов (средние 4,7/4,0/6,4/6,5/4,9). Чёрное фэнтези слишком часто обезвреживает собственный ужас — ложный страх развеян в ash-tithe, thorn-abbey и winter-orchard, язык согласия в сценах, антагонисты без хода. Нужны настоящие противники и цена, а не новые описания: проза здесь уже хорошая.

Сильнее всего: dark-fantasy-2026/marrow-crown — 34 (7/8/6/7/6): лучший поворот библиотеки (8): перелом вечера 5 подготовлен тремя независимыми наблюдениями, бой у шва собирает всё вынесенное из спуска.; dark-fantasy-2026/salt-widows — 33 (7/6/7/7/6): охота, которая на деле сбор линьки, и разгадка из трёх рассказов одного мига; слабы мотивы налёта и финалы только через бой.

Слабее всего: dark-fantasy-2026/last-ferryman — 23 (4/2/7/6/4): главный вопрос снят в первом-втором вечере и повторён шесть раз, у противницы нет плана; 16 подтверждённых замечаний — больше всех в библиотеке.; dark-fantasy-2026/lantern-mere — 23 (4/4/6/6/3): бережная предпосылка без противника и ставок, один закон вручается трижды, ход «исправить запись» повторяется каждый вечер.; dark-fantasy-2026/bellwether-hollow — 24 (4/3/6/6/5): table-routes переворачивают главный закон кампании, личные вопросы звучат как темы тренинга.

### fantasy-2026

Добрые оригинальные посылки и низкие повороты (средние 4,5/3,5/6,3/6,2/4,9): почти каждая книга снимает конфликт раньше середины и держит восемь вечеров на повторе опыта. Внутри серии повторяются вина наставника (familiar-school, dragon-retirement, three-magicless-days, small-banner) и сочувственная угроза. Нужны ставки и активный противник хотя бы в половине книг.

Сильнее всего: fantasy-2026/mountain-wedding — 30 (6/5/6/7/6): две живые горы женятся, противника можно позвать, а не разбить; шкала пролётов спорит с географией, play пересказывает readAloud.; fantasy-2026/dungeon-sanctuary — 28 (5/4/7/6/6): бережная книга о бывших чудовищах с осязаемыми текстами; девять из десяти секретов выдаются признанием на первый вопрос.

Слабее всего: fantasy-2026/storm-kitchen — 22 (4/3/6/6/3): нет ставки и давления, провал ничего не стоит, все НИП говорят одной афористической каденцией.; fantasy-2026/familiar-school — 23 (4/3/6/6/4): план антагониста объявлен в первой сцене и в раздатке, угроза снимается обходом, горький финал недостижим.; fantasy-2026/dragon-retirement — 26 (5/4/6/7/4): две подтверждённые критические находки — кульминация не знает, кто ушёл к Венцу, и противоречит шестому вечеру.

### mixed-ages-2026

Самая слабая серия (средние 4,1/3,1/6,5/5,5/4,0): описания хорошие, но анти-поворот «тайны нет», признание по вопросу и четвёртая концовка «честно незавершённое» стоят почти в каждой книге, и подряд они сливаются в одну. Для 12+ стола не хватает простого — противника, риска и открытия, которое игроки делают сами. Серии нужен сюжетный проход, а не стилистика.

Сильнее всего: mixed-ages-2026/lantern-court — 27 (5/3/7/7/5): судебная драма без злодея, где два законных права сталкиваются на одном знамени; нет ответа, почему сжигать надо именно это знамя.; mixed-ages-2026/rain-bureau — 26 (5/4/7/5/5): живой город и честная игра улик, но мистификация видна с первой сцены и антагонист восемь вечеров ничего не делает.

Слабее всего: mixed-ages-2026/museum-midnight — 19 (3/2/6/5/3): худшая книга библиотеки; вся истина открыта во втором вечере (подтверждённая критическая), дальше повтор и язык методологического семинара.; mixed-ages-2026/copper-canyon — 21 (4/3/6/5/3): table-routes называют участников старой игры детьми в книге 16+ с романтическими линиями (подтверждённая критическая); герои игроков восемь вечеров помогают чужим людям.; mixed-ages-2026/silent-frequency — 22 (4/3/6/5/4): главная тайна звучит в тексте для чтения в первую минуту вечера 2, мотив антагониста противоречит уликам.

### noir-2026

Хорошо написанный и плохо загаданный нуар (средние 4,4/3,8/6,5/6,2/4,8): в семи книгах злодей очевиден или сам выдаёт себя бумагой, в восьми финал — выбор между оглаской и укрытием, и у серии один список имён. Подряд это самая заметная серия для игроков 18+/21+. Нужны живые альтернативные подозреваемые, перенос решающих документов к вечеру 5–6, разные оси финалов и переименование.

Сильнее всего: noir-2026/rain-check — 32 (6/5/7/8/6): живой покойник на собственных похоронах, звонок заказчице в 23:00 как настоящая дилемма; Клара помечена уже в первом тексте, а readAloud выдаёт механику звонка.; noir-2026/room-608 — 27 (4/4/7/7/5): сильная тема невидимых горничных и фактура отеля; убийца очевидна ко второму вечеру, решающие улики лежат у инспектора без объяснения (подтверждённая критическая).

Слабее всего: noir-2026/absent-voters — 22 (4/3/6/5/4): виновник назван подписью в первый вечер, сцены написаны как упражнения по согласию; 14 подтверждённых замечаний.; noir-2026/last-round — 23 (4/3/6/6/4): подстава разоблачает сама себя, убийца ясна к середине второго вечера, текст вслух выдаёт тайну.; noir-2026/strike-fund — 24 (4/3/7/6/4): раздатка первого вечера отвечает на главный вопрос (подтверждённая критическая).

### семейные книги (lighthouse, acorn-express, moon-pearl)

Три тёплые книги на одном уровне (28–31), с лучшими описаниями и диалогами для детского стола. Общая слабость — двенадцать вечеров на загадке, решённой рано, и один и тот же эмоциональный поворот: взрослый наставник когда-то ошибся и признаётся (Марфа, Руна, Эльма и Нора). Семья, которая играет их подряд, увидит это на второй книге; развести повороты и дать антагонистам ходы.

Сильнее всего: lighthouse — 31 (6/5/7/7/6): обаятельный мир с проверяемыми чудесами и образцовый fail-forward; шесть средних вечеров повторяют одну схему, пять секретов выдаются по вопросу, кульминация в третий раз ставит латунный автомат.; moon-pearl — 29 (5/4/7/8/5): подводный город с расписанием приливов, лучшие для 8+ голоса и сильная вершина с запинкой молодой Норы; вор назван первым документом, антагонист не действует.

Слабее всего: acorn-express — 28 (5/4/7/7/5): оригинальный живой «груз», но сюжет решён во втором вечере из двенадцати, план Вельта не объяснён, кульминация — погодная авария без ставок.

### встроенные приключения (ravenford, hollowmere)

Оба встроенных приключения — первое, что видит новый стол, и оба ниже среднего по библиотеке. Им нужен короткий, но точный проход: согласовать хронологию и направление каравана, вывести откровения к игрокам и дать Пепельному кругу лицо и голос. Заодно развести общие открывающие абзацы с мокрой шерстью.

Сильнее всего: builtin/ravenford — 25 (4/5/6/6/4): хорошие физические улики (пропиленные спицы, нетронутый клинок, большие сапоги), но книга не решила, шёл караван в город или из него (подтверждённая критическая), а вывод «это не гоблины» опровергает бой с гоблинами.

Слабее всего: builtin/hollowmere — 24 (4/4/7/5/4): лучшая атмосфера болота, но сроки звона не сходятся, главные откровения (святой Одран, брат Корвин) живут только в полях ведущего, злодей не говорит ни слова; 11 частично подтверждённых замечаний.

## План критика библиотеки

- 1. Закрыть девять критических находок, подтверждённых факт-чеком: направление каравана в builtin/ravenford (F01); раскрытая дуга во вступлении финала fantasy-2026/basalt-bloom (F01); кто ушёл к Венцу и место людей в fantasy-2026/dragon-retirement (F01, F02); «дети» в table-routes mixed-ages-2026/copper-canyon (F01); истина во втором вечере mixed-ages-2026/museum-midnight (F01); подписи шантажистки noir-2026/quiet-exchange (F01); улики у инспектора с первой ночи noir-2026/room-608 (F01); ответ в раздатке первого вечера noir-2026/strike-fund (F01).
- 2. Пересобрать table-routes.json из собственных truth/sessions/endings для всех 53 кампаний с этим файлом, начиная с тех, где расхождение было помечено критическим: collection-2026/ash-testament, collection-2026/last-orbit, collection-2026/winter-caravan, dark-fantasy-2026/bellwether-hollow, dark-fantasy-2026/last-ferryman, dark-fantasy-2026/salt-widows, mixed-ages-2026/copper-canyon, mixed-ages-2026/paper-sea, noir-2026/rain-check, noir-2026/white-ash; отказаться от единой схемы «открытие/отказ/поражение» и добавить в аудит текстов проверку, что каждое имя, место и предмет маршрута есть в книге.
- 3. Убрать утечки тайн из раздаток и текстов вслух: noir-2026/strike-fund, dark-fantasy-2026/black-sun-forge, collection-2026/salt-meridian, dark-fantasy-2026/moth-court, mixed-ages-2026/museum-midnight, mixed-ages-2026/silent-frequency, fantasy-2026/basalt-bloom, noir-2026/last-round, noir-2026/rain-check; добавить в аудит сверку строк truth/secret с readAloud, ending и ранними раздатками.
- 4. Нуарный проход по повороту «очевидный злодей и самообличающая бумага»: в noir-2026/absent-voters, noir-2026/counterfeit-spring, noir-2026/quiet-exchange, noir-2026/room-608, noir-2026/seventh-negative, noir-2026/last-round дать двух-трёх живых подозреваемых до середины и перенести решающий документ к вечеру 5–6; самообличающий документ оставить не больше чем в двух книгах серии.
- 5. Дать антагонистам ходы между вечерами 3 и 7 (минимум два видимых действия с последствиями): acorn-express (Вельт), moon-pearl (Люсьен), noir-2026/room-608, noir-2026/absent-voters, noir-2026/last-round, noir-2026/quiet-exchange, noir-2026/white-ash, mixed-ages-2026/rain-bureau, fantasy-2026/familiar-school, dark-fantasy-2026/last-ferryman, builtin/hollowmere, builtin/ravenford (Пепельный круг).
- 6. Переписать середины, которые передоказывают известное, так чтобы каждый вечер менял гипотезу или открывал второй слой: mixed-ages-2026/museum-midnight, dark-fantasy-2026/lantern-mere, dark-fantasy-2026/last-ferryman, fantasy-2026/storm-kitchen, fantasy-2026/dungeon-sanctuary, fantasy-2026/three-magicless-days, mixed-ages-2026/copper-canyon, lighthouse, acorn-express.
- 7. Развести повторяющиеся повороты внутри аудиторий: вину наставника оставить в одной семейной (acorn-express или lighthouse) и одной смешанной книге, заменить в moon-pearl, mixed-ages-2026/red-dune-post, mixed-ages-2026/cedar-tournament, fantasy-2026/familiar-school, fantasy-2026/dragon-retirement, fantasy-2026/three-magicless-days; анти-поворот «тайны нет» оставить в mixed-ages-2026/lantern-court, а в mixed-ages-2026/paper-sea, mixed-ages-2026/rain-bureau, fantasy-2026/three-magicless-days, dark-fantasy-2026/ash-tithe, dark-fantasy-2026/thorn-abbey, dark-fantasy-2026/winter-orchard положить под ложной тайной настоящую.
- 8. Свести признания по первому вопросу к двум на книгу, остальные секреты привязать к улике или цене: lighthouse (пять «секретов по вопросу»), fantasy-2026/dungeon-sanctuary, mixed-ages-2026/dream-orchestra, mixed-ages-2026/museum-midnight, mixed-ages-2026/red-dune-post, moon-pearl.
- 9. Переделать меню концовок по сериям: в нуаре минимум четыре книги перевести с оси «правда против укрытия» на другие (noir-2026/room-608, noir-2026/seventh-negative, noir-2026/quiet-exchange, noir-2026/white-ash); в смешанной серии оставить концовку «честно незавершённое» не больше чем в трёх книгах; в каждой книге хотя бы одна концовка — настоящий провал или горькая победа.
- 10. Вычистить указания ведущему и круговые вопросы из readAloud и ending (перенести в tableGuidance, не больше трети завершений с кругом) во всех 26 отмеченных кампаниях, начиная с dark-fantasy-2026/bellwether-hollow, fantasy-2026/storm-kitchen, mixed-ages-2026/museum-midnight, noir-2026/room-608, dark-fantasy-2026/lantern-mere; вынести язык согласия из сцен в boundaries в noir-2026/absent-voters, noir-2026/counterfeit-spring, fantasy-2026/mountain-wedding, mixed-ages-2026/paper-sea, mixed-ages-2026/lantern-court.
- 11. Разыграть личные линии готовых героев (по одной сцене на крючок и строке эпилога на личный вопрос): dark-fantasy-2026/last-ferryman, dark-fantasy-2026/marrow-crown, fantasy-2026/impossible-fair, mixed-ages-2026/copper-canyon, mixed-ages-2026/museum-midnight, noir-2026/false-verdict, noir-2026/quiet-exchange, collection-2026/hollow-choir и остальные из списка.
- 12. Голосовой проход по НИП с одной каденцией: collection-2026/ember-crown, collection-2026/winter-caravan, dark-fantasy-2026/moth-court, fantasy-2026/storm-kitchen, fantasy-2026/impossible-fair, mixed-ages-2026/dream-orchestra, mixed-ages-2026/silent-frequency, noir-2026/room-608; убрать повторы формул «видел сам» и «Я двадцать лет» по всей библиотеке.
- 13. Стилистический проход с порогами в аудите: «кладёт ладонь на», «не поднимая глаз», «смотрит на вас поверх», «вытирает ладони о», «с ноги на ногу», «карандаш за ухом», «очки на шнурке», «в соломенной шляпе», «в клеёнчатой обложке», «мокрой шерстью», «пахнет воском», «становится так тихо, что слышно» — не больше 3–5 кампаний на фразу и одного раза на книгу; первыми развести открывающие абзацы builtin/ravenford и builtin/hollowmere и коллекцию 2026.
- 14. Реестр имён: переименовать повторы в нуаре (Вера, Нина, Тамара, Павел, Лидия, Антон, Дина, Григорий — начиная с noir-2026/seventh-negative, noir-2026/counterfeit-spring, noir-2026/false-verdict, noir-2026/white-ash, noir-2026/room-608), затем общие имена библиотеки (Мира, Сава, Рада) в mixed-ages-2026/museum-midnight, mixed-ages-2026/red-dune-post, mixed-ages-2026/rain-bureau; добавить проверку уникальности имён главных НИП внутри серии и аудитории.
