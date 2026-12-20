# noir-2026/white-ash — маршруты стола: основания

Ссылки (refs.json):

- `discovery.clues` → shift-calendar, worker-notebook: прежняя пара держала улику четвёртого вечера outside-result на находке первого вечера. Находка остаётся на вечере 1 — она о раннем моменте: книга сама предлагает идти в палату по номеру из книжки раньше и не придерживать внешний ответ (README «Восемь вечеров», sessions-1.json#[0].dmNote, sessions-1.json#[0].scenes[2].choices[2]); обе улики найдены в вечер 1.
- `refusal.followup.location` → union-room: при сорванном разговоре Нелли оставляет закрытый конверт в комнате взаимопомощи (sessions-1.json#[0].scenes[0].failForward).
- `defeat.followup.location` → dispatch-office: после потерянной проходной копию письма и вручение даёт контора Устова (sessions-2.json#[0].scenes[0].failForward, clues.json#[7].fallback).
- `defeat.chapter` 3 и `defeat.encounter` «У посетительской черты» верны (encounters.json#[0].trigger), `discovery.chapter` 1 не меняется.

Поля:

- table-routes.json#.decision — финал: сохранить оригиналы вне завода или отдать их дирекции, затем срочная остановка комиссией без гарантии оплаты либо исправленное соглашение (остановка сразу, четыре недели половины заработка, без отказа от свидетельств); огласка отдельно и по согласию (sessions-4.json#[1].scenes[1].play, sessions-4.json#[1].scenes[1].choices[0–1], handouts.json#[8].text, world.json#.endings[0–2]).
- table-routes.json#.refusal.choice — поручение дают работники комнаты взаимопомощи: проверить даты против удобной сводки; герои его не принимают (world.json#.pitch, sessions-1.json#[0].goal, world.json#.opening).
- table-routes.json#.refusal.ending — без расследования остаётся официальная сводка, объясняющая болезнь пожаром, заводская газета винит Караева, Золина сохраняет П-17 до расчёта по контракту; при сорванном разговоре Нелли оставляет закрытый конверт с датой снимка (world.json#.opening, sessions-1.json#[0].scenes[0].play, world.json#.truth[1], case.json#.motive, sessions-1.json#[0].scenes[0].failForward).
- table-routes.json#.refusal.followup.choice — Нелли предлагает продолжить через представителя (sessions-1.json#[0].scenes[0].failForward).
- table-routes.json#.discovery.choice — «Календарь трёх смен» и «Книжка подмен Антона» с номером отправления — обе в вечер 1 (sessions-1.json#[0].clues, sessions-1.json#[0].scenes[1].play).
- table-routes.json#.discovery.inference — жалобы с дня −56, после запуска П-17 и до пожара; за сорок один день работники договорились передать материалы в независимую палату, Антон записал номер отправления и возвращённого ответа (clues.json#[1].statement, clues.json#[2].statement, case.json#.timeline[3], case.json#.timeline[11]).
- table-routes.json#.discovery.ending — порядок вечеров 2–4 можно менять, найденный раньше внешний ответ ведущий не прячет ради поворота; опровержение версии о пожаре не требует имён (README «Восемь вечеров», sessions-1.json#[0].dmNote, clues.json#[1].fallback).
- table-routes.json#.discovery.followup.choice — «Сначала палата по номеру отправления» (sessions-1.json#[0].scenes[2].choices[2], world.json#.locations[7].description).
- table-routes.json#.defeat.cost — сторожа требуют покинуть галерею и выводят за проходную; сдача предмета спора допустима, минимум — регистрационный номер; номер письма В-173 (encounters.json#[0].tactics, encounters.json#[0].objective, encounters.json#[0].peaceful, handouts.json#[2].text).
- table-routes.json#.defeat.ending — запрет прохода меняет место, а не истину: заверенная копия письма и «Две подписи о вручении» в конторе Устова у трамвайного кольца; после конфликта на проходной заводские посещения только с сопровождением (sessions-2.json#[0].scenes[0].failForward, clues.json#[7].fallback, clues.json#[8].location, sessions-2.json#[0].consequences[2].then).
- table-routes.json#.defeat.followup.choice — Устов находит строку по номеру или неделе и выдаёт заверенную выписку о вручении (clues.json#[8].discovery, handouts.json#[3].text).
- table-routes.json#.chapters[0].choice — «Собрать открытые подписи под поручением» (sessions-1.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[0].result — «яснее полномочия, но заметнее участники» (sessions-1.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[1].choice — «Взять обезличенные даты»; их выдаёт Росанов (sessions-1.json#[1].scenes[0].choices[0], cast.json#.npcs[3].reveal).
- table-routes.json#.chapters[1].result — обезличенный журнал доказывает ранние обращения без раскрытия личности; «требует осторожного связывания документов» (clues.json#[3].fallback, sessions-1.json#[1].scenes[0].choices[0]).
- table-routes.json#.chapters[2].choice — «Прочитать копию при Руткове» (sessions-2.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[2].result — «быстро, но он сразу узнает, какой документ ищут»; Рутков вручения не подтверждает, лишь отвечает «Все не упомнишь» (sessions-2.json#[0].scenes[0].choices[0], sessions-2.json#[0].scenes[0].play).
- table-routes.json#.chapters[3].choice — «Сохранить личную часть закрытой и цитировать только поручение» (sessions-2.json#[1].scenes[0].choices[0]).
- table-routes.json#.chapters[3].result — «достаточно для намерения»; записка доказывает намерение сохранить материалы (sessions-2.json#[1].scenes[0].choices[0], clues.json#[12].statement).
- table-routes.json#.chapters[4].choice — сцену можно сыграть у Устова с независимой копией И-176 (sessions-3.json#[0].scenes[0].play, sessions-3.json#[0].scenes[0].choices[1]).
- table-routes.json#.chapters[4].result — инженерный путь полон и без дирекции; «директор позже оспорит отсутствие раннего разговора» (sessions-3.json#[0].scenes[0].play, sessions-3.json#[0].scenes[0].choices[1]).
- table-routes.json#.chapters[5].choice — Сара предлагает оставить упаковки у палаты с отметкой комиссии, копии передать отдельно (sessions-3.json#[1].scenes[0].play, sessions-3.json#[1].scenes[0].choices[0]).
- table-routes.json#.chapters[5].result — при двух согласованных хранителях дирекция уже не может связывать переговоры с возвратом единственной папки (sessions-3.json#[1].consequences[0]).
- table-routes.json#.chapters[6].choice — «Поддержать срочное распоряжение комиссии» (sessions-4.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[6].result — «быстро прекращает стадию, оставляет оплату отдельным спором» (sessions-4.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[7].choice — «Предъявить одну полную цепь и остальные как подтверждение»; остальное идёт приложениями (sessions-4.json#[1].scenes[0].choices[0], sessions-4.json#[1].scenes[0].play).
- table-routes.json#.chapters[7].result — «яснее слушание, нужно выбрать лучшую сохранность» (sessions-4.json#[1].scenes[0].choices[0]).

Проверка `spread.py --check`: 0 ошибок; 3 предупреждения о длине «ending» ниже 45 слов — норма для завершений вечеров, бриф ограничивает эти поля 40 словами.
