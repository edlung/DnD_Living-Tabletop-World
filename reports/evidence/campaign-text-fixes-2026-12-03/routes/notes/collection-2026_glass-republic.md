# Маршруты стола: collection-2026/glass-republic

Ссылки (refs.json): `discovery.chapter` 3 → 1 (все три улики открываются в вечер 1); `discovery.clues` + `seventh-courtesy` (вечер 1, без броска); `refusal.followup.location` copper-quay → civil-house (обход в 18:00 у Нижних дверей); `defeat.followup.location` copper-quay → flag-yard (караульня Знамённого двора, сц. 5.1).

- table-routes.json#.decision — в 05:00 читает рука с листом: приказ Орена, мандат Кассии или Юла с листом третьим перед толпой; любой другой текст — молчание; любая новая власть хуже старой (world.json#.endings[0–2].requires; sessions-4.json#[1].scenes[3].check; world.json#.truth[6]).
- table-routes.json#.refusal.choice — дело группы: служба куратору, обход шести домов, чтение на рассвете (world.json#.truth[1]; world.json#.truth[3]; sessions-1.json#[0].goal).
- table-routes.json#.refusal.ending — лист третий по часам: 00:00 Парадные двери закрыть изнутри, 01:00 аресты по приложению; 04:00 удар Нити по полям; без чтения — молчание, читает лидер держателя ПД после 04:00 (clues.json#[6].statement; clues.json#[7].statement; sessions-4.json#[1].scenes[3].failForward).
- table-routes.json#.refusal.followup.choice — обход в 18:00 у Нижних дверей, ящики «стекло для иллюминации» несут в подвал (sessions-1.json#[0].scenes[3].play; clues.json#[1].discovery).
- table-routes.json#.discovery.choice — три улики вечера 1: приказ Кассии, двери без обхода, «Привет госпоже Аммер» (clues.json#[0], #[1], #[3]; sessions-1.json#[0].clues).
- table-routes.json#.discovery.inference — Кассия своей рукой сняла обход с Нижних дверей; стража Карха носит в подвал ящики не со стеклом; между Нитью и штабом уговор, отряд числится стороной Нити (clues.json#[0].statement; clues.json#[1].statement; clues.json#[3].statement).
- table-routes.json#.discovery.ending — отчёты отряда заполняют схему Кассии; зелёное стекло у Кассии ведёт резерв в её удар, у отряда — дом в ночь за Город; сказать, где Ростислав, — поручение куратора (world.json#.truth[3]; sessions-1.json#[1].dmNote; sessions-1.json#[1].consequences[1]; sessions-1.json#[0].dmNote [cont.]).
- table-routes.json#.discovery.followup.choice — сц. 2.1 во Дворе резерва: увести вербовщика — сделка с Энной, зелёное стекло отряду (sessions-1.json#[1].scenes[0].choices[0]).
- table-routes.json#.defeat.cost — «Угол Медного спуска» проигран: Ростислав уведён, АР +1, ТД −1, у Седьмой комнаты до торга в вечере 6; упавшие оглушены; стекло в подкладке (encounters.json#[0].objective; sessions-2.json#[0].consequences[1]).
- table-routes.json#.defeat.ending — сц. 5.1 в караульне Знамённого двора: адъютант Зенона даёт четверть часа, стекло — за обещание вывезти до знамён; поля читаются (sessions-3.json#[0].scenes[0].play; clues.json#[7].discovery).
- table-routes.json#.defeat.followup.choice — обещать вывезти Ростислава до знамён и читать поля (sessions-3.json#[0].scenes[0].choices[0]; sessions-3.json#[0].scenes[0].failForward).
- table-routes.json#.chapters[0].choice — оставить лист у Теры (sessions-1.json#[0].scenes[0].choices[2]).
- table-routes.json#.chapters[0].result — в вечер 5 Тера кладёт приказ рядом с янтарными полями и видит одну руку (sessions-1.json#[0].consequences[1]).
- table-routes.json#.chapters[1].choice — передать Иветте предупреждение Ростислава (sessions-1.json#[1].scenes[1].choices[0]).
- table-routes.json#.chapters[1].result — без него ход города: Нить берёт курьеров Иветты, ТД −1; с ним ход отменён (sessions-1.json#[1].consequences[0]).
- table-routes.json#.chapters[2].choice — свести Ростислава к пристани по Медному спуску (sessions-2.json#[0].goal; encounters.json#[0].objective).
- table-routes.json#.chapters[2].result — Иветта прячет спасённого в мастерской на пристани; в сц. 5.1 он отдаёт янтарное стекло сразу (sessions-2.json#[0].consequences[0]).
- table-routes.json#.chapters[3].choice — показать Юле лист третий и просить стекло себе (sessions-2.json#[1].scenes[1].choices[1]).
- table-routes.json#.chapters[3].result — ПА +1, прозрачное стекло у отряда, Юла первая — эхо АР −2 (sessions-2.json#[1].scenes[1].choices[1]; sessions-2.json#[1].consequences[0]).
- table-routes.json#.chapters[4].choice — Тере снять копию полей (sessions-3.json#[0].scenes[0].choices[3]).
- table-routes.json#.chapters[4].result — с копией поля прочтут на балконе в 05:00 (sessions-3.json#[0].scenes[0].choices[3]; sessions-3.json#[0].consequences[3]).
- table-routes.json#.chapters[5].choice — показать Орену поля, «Значит, в четыре» (sessions-3.json#[1].scenes[3].choices[0]; README «сказать ли генералу о четырёх часах»).
- table-routes.json#.chapters[5].result — Орен предупреждён: в 01:00 Седьмая комната берёт офицеров Нити, удар в 04:00 не удаётся (sessions-3.json#[1].consequences[0]).
- table-routes.json#.chapters[6].choice — просить Юлу уйти из Палаты на ночь (sessions-4.json#[0].scenes[1].choices[0]).
- table-routes.json#.chapters[6].result — в списке Зала на одного депутата меньше, ночью Юла на площади; иначе в 03:00 она на скамье в Зале (sessions-4.json#[0].consequences[1]; sessions-4.json#[0].scenes[1].failForward).
- table-routes.json#.chapters[7].choice — встать на Медной пристани и увести тех, за кем идут по списку (sessions-4.json#[1].scenes[1].choices[2]).
- table-routes.json#.chapters[7].result — пара на Медной пристани: аресты причалов пусты (sessions-4.json#[1].scenes[1].check).

Проверка: `spread.py … --check` — 0 ошибок; 3 предупреждения «минимум 45 слов» для ending (бриф требует ≤ 40 слов, оставлено компактно). Убраны чужие слова: «комендант», «рулевой», «заседание», «репетиция Юлы», «депутаты у пристани», «адрес ночлега».
