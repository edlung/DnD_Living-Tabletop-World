# fantasy-2026/unwritten-god — маршруты стола

- table-routes.json#.decision — финалы различаются тем, какой станет жизнь кита и какой ценой: морской полёт днём, ходящее тело с опорами, полое плавучее тело или возврат веса на каменном ложе; всё исполняется точной показанной просьбой к Неву (world.json#.endings[0–3], world.json#.truth[6], sessions-4.json#[0].scenes[2].title); прежнее «предлагаем Неву выбор» неверно — выбирают герои (sessions-4.json#[1].dmNote).
- table-routes.json#.refusal.choice — первый вечер: вывести людей из полосы давления; отказ от дела означает отказ разбираться с китом и чудом Нева (sessions-1.json#[0].goal, world.json#.pitch).
- table-routes.json#.refusal.ending — антагониста нет; без героев действует сам закон чуда: тень давит (world.json#.truth[1]), увезённый щебень даёт провалы во дворах (world.json#.truth[2]), на закате второго дня луч Каменного Глаза пройдёт над городом и сменит источник света (world.json#.truth[5], clues.json#[6].statement); Нев ещё не видел последствий своих чудес (world.json#.setting).
- table-routes.json#.refusal.followup.choice — Орсат на площади Белого Полотна повторяет слова просьбы при спокойном вопросе (clues.json#[1].statement, pocket.json#.rumours[3].note); место white-square оставлено.
- table-routes.json#.discovery.choice — «Слова над обвалом» найдены на площади, «Вес под лампой» — во Дворе ста ламп у Хелы во втором вечере (clues.json#[1], clues.json#[3], sessions-1.json#[1].clues, sessions-1.json#[0].scenes[1].failForward).
- table-routes.json#.discovery.inference — просьба Орсата была только о спасении, Нев повернул ладонь к тени; жест — это перенос веса; вес давит в тени от сильнейшего света, темнота возвращает его камню (clues.json#[1].statement, clues.json#[2].statement, clues.json#[3].statement, world.json#.truth[1]).
- table-routes.json#.discovery.ending — книга прямо говорит, что делать при раннем выводе закона: сократить объяснение, перейти к перевозке образцов, сохранить время для личных заявок; образцы везут закрытыми как обычный тяжёлый камень (sessions-1.json#[1].dmNote, sessions-1.json#[1].scenes[2].choices[2]).
- table-routes.json#.discovery.followup.choice — второй вечер кончается тележкой с белым щебнем, увезённой в Синий сад; третий вечер — там (sessions-1.json#[1].ending, sessions-2.json#[0].location, clues.json#[5]); место исправлено на blue-grove в refs.
- table-routes.json#.defeat.cost — ласты ближними атаками оттесняют от края, цель боя — добраться до лестницы и вывести рабочего (encounters.json#[0].tactics, encounters.json#[0].objective); «разбитый настил» и «потерянная переправа» в книге не встречаются.
- table-routes.json#.defeat.ending — ласты не преследуют за границей настила; Руна показывает обход по широкому желобу; кит понемногу отходит, груз ждёт остановки над карьером (encounters.json#[0].tactics, encounters.json#[0].peaceful, sessions-1.json#[1].scenes[0].play).
- table-routes.json#.defeat.followup.choice — тот же обход и вывод рабочего; Руна держит страховку на балке (encounters.json#[0].peaceful, sessions-1.json#[1].scenes[0].play); место исправлено с площади на broken-gallery в refs.
- table-routes.json#.chapters[0].choice — сбросить товар и сразу открыть широкий выход (sessions-1.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[0].result — владельцу ущерб, позже он просит найти безопасное место торговли (sessions-1.json#[0].scenes[0].choices[0], sessions-1.json#[0].consequences[0].then).
- table-routes.json#.chapters[1].choice — на спину поднимаются широким желобом, а не спускаются (sessions-1.json#[1].scenes[0].choices[0], sessions-1.json#[1].scenes[0].readAloud).
- table-routes.json#.chapters[1].result — дольше, зато без тревоги у гнёзд; путь на спину получен (sessions-1.json#[1].scenes[0].choices[0], sessions-1.json#[1].scenes[0].failForward).
- table-routes.json#.chapters[2].choice — сначала маточные деревья (sessions-2.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[2].result — часть готовой ткани теряет цвет в канале, Севр позже предложит ткань из будущего заказа (sessions-2.json#[0].scenes[0].choices[0], sessions-2.json#[0].consequences[0].then).
- table-routes.json#.chapters[3].choice — сравнить отметки и дыхание на месте; меловая черта поперёк трещины (sessions-2.json#[1].scenes[0].choices[0], sessions-2.json#[1].scenes[0].readAloud).
- table-routes.json#.chapters[3].result — трещина срастается, кит дышит: живое тело; движение кита отложено (clues.json#[7].statement, clues.json#[8].statement, sessions-2.json#[1].scenes[0].choices[0]); «две последовательности» в книге нет.
- table-routes.json#.chapters[4].choice — только видимые знаки, без звука; знаки полотнищем (sessions-3.json#[0].scenes[0].choices[0], handouts.json#[4].title).
- table-routes.json#.chapters[4].result — кит не тревожится звуком, но нужна свободная линия зрения; встреча у сигнального полотнища (sessions-3.json#[0].scenes[0].choices[0], world.json#.scaling[2].guidance).
- table-routes.json#.chapters[5].choice — закрыть основной отражатель и сохранить нынешнюю опору (sessions-3.json#[1].scenes[0].choices[0]).
- table-routes.json#.chapters[5].result — медленнее к морю; испытание без принудительной катастрофы, свободная смена готовит дополнительный экран (sessions-3.json#[1].scenes[0].choices[0], sessions-3.json#[1].consequences[2].then).
- table-routes.json#.chapters[6].choice — выбрать один проверенный исход и подготовить его полностью (sessions-4.json#[0].scenes[0].choices[0]).
- table-routes.json#.chapters[6].result — меньше распыления сил, меньше готовых альтернатив; с двумя путями можно перейти ко второму при отказе кита (sessions-4.json#[0].scenes[0].choices[0], sessions-4.json#[0].consequences[2].then); «зрители» в книге нет.
- table-routes.json#.chapters[7].choice — начать после всех подтверждений; линии дают ответ сигналом (sessions-4.json#[1].scenes[0].choices[0], sessions-4.json#[1].scenes[0].failForward).
- table-routes.json#.chapters[7].result — больше времени, сохранена подготовленная обратная дорога (sessions-4.json#[1].scenes[0].choices[0]).

Ссылки: discovery.followup.location whale-back → blue-grove, defeat.followup.location white-square → broken-gallery. discovery.chapter 2 верен (последняя улика «Вес под лампой» — второй вечер), defeat.chapter 2 совпадает со встречей «Каменные ласты у настила».

Проверка spread.py --check: 0 ошибок; 3 предупреждения о минимуме в 45 слов для refusal.ending, discovery.ending, defeat.ending — сознательно, задание ограничивает эти поля 40 словами.
