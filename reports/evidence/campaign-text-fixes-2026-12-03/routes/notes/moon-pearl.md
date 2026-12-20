# moon-pearl — отрепетированные развилки

Ссылки (moon-pearl.refs.json):

- discovery.chapter 2 → 5 — пробный валик и механизм повторения находят только в театре, в пятом вечере (act-2.json#[1].clues; clues.json#[8], clues.json#[9]).
- discovery.followup.location theatre → glass — из театра следующий адрес — Дора в Стеклянном Дворе, пока Улицу мастерских не закрыла вода (act-2.json#[1].scenes[2].play; act-2.json#[1].end).
- defeat.followup.location market → archive — после Стеклянного Двора обратно открыт верхний мост к архиву, а про «чьё» Дора отправляет к Уру (act-2.json#[2].scenes[2].play; act-2.json#[2].scenes[1].play; world.json#.routes[7]).

Тексты:

- table-routes.json#.decision — финал «Правило молотка»: хартия на кафедре и знак семи волн под лампой до «Три», Пинна останавливает молоток, лот снят, Жемчужину передают Эльме, место выбирает зал (world.json#.endings[0]; act-4.json#[1].consequences[0]).
- table-routes.json#.refusal.choice — если герои не хотят брать дело, Эльма просит передать Норе карточку экспоната (act-1.json#[0].scenes[2].play).
- table-routes.json#.refusal.ending — Эльма пишет обычное заявление; по каталогу торги в вечер Лунной воды, Люсьен продаёт лот № 7 подставному покупателю, и в бумагах вещь становится его покупкой (act-1.json#[0].scenes[2].play; world.json#.truth[3]; world.json#.truth[4]).
- table-routes.json#.refusal.followup.choice — Нора ждёт героев к ужину у причала; «Передайте ей, что песня не началась» (act-1.json#[0].end; act-1.json#[0].scenes[2].play).
- table-routes.json#.discovery.choice — сравнить кашель, скрип и паузу на старом валике с звуком у лоджии; механизм крутит валик, даже если рядом никого нет (clues.json#[8].statement; clues.json#[9].appearance; act-2.json#[1].scenes[1].choices[1]).
- table-routes.json#.discovery.inference — у лоджии играл тот же носитель, алиби ненадёжно; кто переставил предмет, показывают журнал, заказ и путь ящика (act-2.json#[1].scenes[1].play; world.json#.truth[2]).
- table-routes.json#.discovery.ending — свидетель с причала, услышав валик, уточняет показание; Люсьен на торгах уже не скажет «я был дома» (act-2.json#[1].scenes[2].play; act-2.json#[1].consequences[0]).
- table-routes.json#.discovery.followup.choice — к Доре лучше идти сейчас, вечером Улицу мастерских закрывает вода (act-2.json#[1].scenes[2].play).
- table-routes.json#.defeat.cost — крабы относят схваченный образец на стол приёмки, а не ломают; проход закрыт ещё десять минут (встреча «Бумажная приёмка», package.json .encounters[0].trigger; act-2.json#[2].scenes[2].failForward).
- table-routes.json#.defeat.ending — Дора освобождает проход штатным рычагом, сведения и предметы целы, оригинал квитанции у мастерской, копия у героев; если опоздали, обратно через верхний мост к архиву (act-2.json#[2].scenes[2].failForward; act-2.json#[2].scenes[1].play; act-2.json#[2].scenes[0].play).
- table-routes.json#.defeat.followup.choice — «Я про стекло. Про «чьё» — это в архив»; верхний мост к архиву открыт (act-2.json#[2].scenes[1].play; act-2.json#[2].scenes[2].play).
- table-routes.json#.chapters[0].choice — помогли Эльме признать ошибку (act-1.json#[0].consequences[0].if).
- table-routes.json#.chapters[0].result — она сама готовит копию журнала и первой прибегает, когда копия пропадёт (act-1.json#[0].consequences[0].then).
- table-routes.json#.chapters[1].choice — уточнили показание без насмешки (act-1.json#[1].consequences[0].if).
- table-routes.json#.chapters[1].result — торговка хлебом поправляет соседей «Я слышала, а не видела» и может быть в зале на стороне героев (act-1.json#[1].consequences[0].then).
- table-routes.json#.chapters[2].choice — оставили заявление в Наутилусе (act-1.json#[2].consequences[1].if; act-1.json#[2].scenes[2].play).
- table-routes.json#.chapters[2].result — пометка «спорный», Пинна вспомнит героев и выслушает быстрее (act-1.json#[2].consequences[1].then).
- table-routes.json#.chapters[3].choice — исправили табличку вместе с Веллой (act-2.json#[0].consequences[0].if; act-2.json#[0].scenes[0].play).
- table-routes.json#.chapters[3].result — Велла придёт в зал торгов и подтвердит журнал, если её позовут (act-2.json#[0].consequences[0].then).
- table-routes.json#.chapters[4].choice — сравнить фон на пробном валике № 42 и в журнале Веллы (act-2.json#[1].scenes[1].choices[0]; act-2.json#[1].scenes[1].play).
- table-routes.json#.chapters[4].result — разрушили ложное алиби; Люсьену останется спорить только о праве на вещь (act-2.json#[1].consequences[0]).
- table-routes.json#.chapters[5].choice — уточнили обвинение и поверили Доре (act-2.json#[2].consequences[0].if).
- table-routes.json#.chapters[5].result — Дора придёт на торги и подтвердит клеймо копии и знак подлинника под лампой (act-2.json#[2].consequences[0].then).
- table-routes.json#.chapters[6].choice — сообщить Ирис, что лот № 7 общинный, и позвать на торги (act-3.json#[0].scenes[1].play; act-3.json#[0].scenes[1].choices[1]).
- table-routes.json#.chapters[6].result — Ирис придёт в зал с хартией, не командует, а говорит как один из голосов (act-3.json#[0].consequences[0].then).
- table-routes.json#.chapters[7].choice — проверить бирку и снять подозрение с артели (act-3.json#[1].consequences[0].if; act-3.json#[1].puzzle.solution).
- table-routes.json#.chapters[7].result — Бубо пишет должность «проводник», в погоне покажет короткий путь через рынок и подаст знак крабам причала (act-3.json#[1].consequences[0].then).
- table-routes.json#.chapters[8].choice — поговорить с Тимохой и показать карточку экспоната (act-3.json#[2].scenes[2].choices[0]; act-3.json#[2].consequences[3].if).
- table-routes.json#.chapters[8].result — Тимоха придёт в зал и расскажет вслух про записку у склада и плату (act-3.json#[2].consequences[3].then).
- table-routes.json#.chapters[9].result — помогали людям в галерее: смотритель даёт подъёмник, рассаженные жители окажутся в зале и запомнят героев (act-4.json#[0].consequences[0]).
- table-routes.json#.chapters[10].choice — положить хартию на кафедру и проверить знак под лампой до «Три» (act-4.json#[1].scenes[1].choices; act-4.json#[1].puzzle.solution).
- table-routes.json#.chapters[10].result — Пинна останавливает молоток и спрашивает зал; лот снят, Жемчужину передают Эльме (act-4.json#[1].consequences[0].then).
- table-routes.json#.chapters[11].choice — открыть рожок, опустить рычаг и дать Норе говорить, не останавливая запись (act-4.json#[2].puzzle.solution).
- table-routes.json#.chapters[11].result — запинка и вторая попытка сохраняются; строку записывают в Жемчужину или на валик Остина (act-4.json#[2].puzzle.solution; act-4.json#[2].consequences[0]; act-4.json#[2].consequences[1]).

Не менялось: table-routes.json#.chapters[9].choice («Помогаем людям дойти до сухих ниш») — это выбор книги (act-4.json#[0].scenes[0].choices[0]).
Проверка spread.py --check: 0 ошибок; 3 предупреждения о минимуме 45 слов для ending — это намеренно, по лимиту брифа 40 слов.
