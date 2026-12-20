(() => {
  const { read } = window.AtTable;
  const { valid, record, fields, entry, open, decodeCopy } = window.TableBackup;
  const health = window.EncounterHealth;
  const format = (data) =>
    record(data) && record(data.battles) && Object.values(data.battles).some((f) => f?.grip)
      ? 31
      : record(data) && record(data.battles) && Object.values(data.battles).some((f) => f?.ground)
        ? 27
        : record(data) && record(data.battles) && Object.values(data.battles).some((f) => f?.sight)
          ? 26
          : record(data) && Object.hasOwn(data, 'encounterHealth')
            ? 2
            : 1;
  const pages = window.Lantern.pages;
  const pageKeys = pages.map((f) => f.page.key);
  const fights = Object.keys(window.Lighthouse.fights);
  const fightKey = window.TableSlots.battle;
  function snapshot() {
    const decisions = {},
      battles = {};
    for (const key of pageKeys) {
      const text = read('decision-' + key);
      if (text) decisions[key] = text;
    }
    // A private first turn can spend an action before any piece has moved.
    const actions = window.ActionLedger.snapshot();
    for (const key of fights) {
      const battle =
        window.TableProjector.savedBattle(key) ??
        (actions?.[key] ? window.TableBattle.startingBattle(key) : null);
      if (battle) battles[key] = battle;
    }
    const bookmark = read('bookmark');
    const last = window.bookBackup.page?.() ?? read('last') ?? bookmark ?? 0;
    const data = { last, bookmark, decisions, battles };
    const values = health.snapshot();
    if (Object.keys(values).length) data.encounterHealth = values;
    return data;
  }
  function updates(data, extras) {
    const keys = ['last', 'bookmark', 'decisions', 'battles'];
    if (record(data) && Object.hasOwn(data, 'encounterHealth')) {
      keys.push('encounterHealth');
      valid(health.valid(data.encounterHealth) && Object.keys(data.encounterHealth).length > 0);
    }
    valid(fields(data, keys));
    const { last, bookmark, decisions, battles } = data;
    const position = (n) => Number.isInteger(n) && n >= 0 && n < pages.length;
    valid(position(last) && (bookmark === null || position(bookmark)));
    valid(record(decisions) && record(battles));
    for (const [key, value] of Object.entries(decisions))
      valid(pageKeys.includes(key) && typeof value === 'string' && value.length <= 4000);
    for (const [key, f] of Object.entries(battles))
      valid(
        fights.includes(key) &&
          window.TableProjector.matches(key, f) &&
          (!f.grip || extras?.actions?.[key]?.contests),
      );
    return [
      entry('last', last),
      entry('bookmark', bookmark),
      ...pageKeys.map((k) => entry('decision-' + k, decisions[k] ?? null)),
      ...fights.map((k) => [
        sessionStorage,
        fightKey(k),
        battles[k] ? window.TableProjector.withPortraits(k, battles[k]) : null,
      ]),
      [sessionStorage, window.TableSlots.scope('ltw:offline:projected'), null],
      health.entry(data.encounterHealth),
    ];
  }
  const encounters = (data) => [
    ...new Set([
      ...[data.battles, data.encounterHealth, data.extras?.timers, data.extras?.initiative].flatMap(
        (part) => Object.keys(part ?? {}),
      ),
      ...(data.extras?.strikes?.[0]?.status === 'waiting' ? [data.extras.strikes[0].fight] : []),
    ]),
  ];
  function scene(data) {
    return pages[data.last].number + ' · ' + pages[data.last].page.title;
  }
  function turn(data, id) {
    const frame = data.battles[id];
    const { actors } = window.Lighthouse.fights[id];
    return 'раунд ' + (frame?.round ?? 1) + ' · ' + actors[frame?.turn ?? 0].name;
  }
  const encounterTitle = (id) => window.Lighthouse.fights[id].title;
  function destinations(host, data) {
    host.replaceChildren();
    if (!encounters(data).length) return;
    const label = document.createElement('label');
    label.textContent = 'После замены открыть';
    const choice = document.createElement('select');
    choice.add(new Option('Последнюю сцену', ''));
    const group = document.createElement('optgroup');
    group.label = 'Бой за ширмой';
    for (const id of encounters(data)) group.append(new Option(encounterTitle(id), id));
    choice.append(group);
    const detail = document.createElement('p');
    detail.setAttribute('role', 'status');
    choice.onchange = () => {
      detail.textContent = choice.value ? 'За ширмой · ' + turn(data, choice.value) : '';
    };
    label.append(choice);
    host.append(label, detail);
    return choice;
  }
  const spec = window.TableVault.configure(
    {
      role: 'master',
      destinations,
      heading: scene,
      position: (data) =>
        [
          scene(data),
          ...encounters(data).map((id) => encounterTitle(id) + ' · ' + turn(data, id)),
        ].join(' · '),
      format,
      snapshot,
      updates,
      describe: (data) =>
        'Последняя сцена · ' +
        pages[data.last].page.title +
        ' · Закладка · ' +
        (data.bookmark === null ? 'нет' : pages[data.bookmark].page.title) +
        ' · Записей в журнале — ' +
        Object.keys(data.decisions).length +
        ' · Встреч — ' +
        encounters(data).length +
        ' · Здоровье · ' +
        health.describe(data.encounterHealth),
    },
    [
      window.BookInventory.extension,
      window.StrikeJournal.extension,
      window.MoveLedger.extension,
      window.ActionLedger.extension,
      window.TableTrail.extension,
      window.Initiative.extension,
      window.TableWorld.extension,
      window.RoundNotes.extension,
      window.TableCouncil.extension,
      window.HeroPaths.extension,
    ],
  );
  function temporary() {
    try {
      return (
        health.dirty() ||
        fights.some((k) => {
          const frame = window.TableProjector.savedBattle(k);
          return frame && JSON.stringify(frame) !== sessionStorage.getItem(fightKey(k));
        })
      );
    } catch {
      return true;
    }
  }
  function confirmLeave() {
    if (
      temporary() &&
      !window.confirm(
        'После переключения пропадут изменения боя, которые остались только в памяти. Если ещё нет копии, нажмите «Отмена» и откройте «Сохранения». Всё равно сменить партию?',
      )
    )
      return 'Остались в этой партии. Сохраните бой перед переключением.';
    return '';
  }
  function occupied(group) {
    const { scope, id } = window.TableSlots;
    if (group === id && (temporary() || window.bookBackup.page?.() > 0)) return true;
    return (
      [
        'last',
        'bookmark',
        'world',
        'inventory',
        'heroBook',
        'trail',
        'council',
        ...pageKeys.map((k) => 'decision-' + k),
      ].some((k) => localStorage.getItem(window.AtTable.storageKey(k, group)) !== null) ||
      fights.some((k) => sessionStorage.getItem(fightKey(k, group)) !== null) ||
      [
        'initiative:1',
        'encounter-health:1',
        'durations:1',
        'strikes:1',
        'movement:1',
        'actions:1',
      ].some((k) => history.state?.[scope('ltw:offline:' + k, group)] !== undefined) ||
      [
        'journal',
        'heroBook',
        'evening',
        'council',
        'round-notes',
        'bookQuests',
        'bookCalendar',
        'bookWeather',
        'bookMarket',
        'bookCraft',
        'bookLoot',
        'bookRoad',
        'bookCamp',
        'bookContacts',
        'bookClues',
        'bookDecisions',
      ].some((k) => history.state?.[scope('ltw:offline:work:' + k, group)]?.length)
    );
  }
  window.bookBackup = (pending, back, edit, latest = false, evenings = [], start = false) =>
    (start ? window.TableStart.open : open)({
      occupied,
      confirmLeave,
      ...spec,
      connected: window.TableProjector.connected,
      back,
      latest,
      pending: [
        ...window.HeroPaths.pending(),
        ...window.CraftPanel.pending(),
        ...window.MarketPanel.pending(),
        ...window.LootPanel.pending(),
        ...window.RoadPanel.pending(),
        ...window.CampPanel.pending(),
        ...window.WeatherPanel.pending(),
        ...(window.DecisionBook.drafts.size
          ? [{ label: 'Решения и последствия', edit: () => window.DecisionBook.open() }]
          : []),
        ...(window.ClueBook.drafts.size
          ? [{ label: 'Улики и тайны', edit: () => window.ClueBook.open() }]
          : []),
        ...(window.ContactBook.drafts.size
          ? [{ label: 'Знакомые и обещания', edit: () => window.ContactBook.open() }]
          : []),
        ...(window.QuestBook.timeDrafts.size
          ? [{ label: 'Время и события', edit: () => window.QuestBook.calendar() }]
          : []),
        ...(window.QuestBook.drafts.size
          ? [{ label: 'Задания и журнал', edit: () => window.QuestBook.open() }]
          : []),
        ...window.RoundNotes.pending(),
        ...evenings,
        ...pending.map((f) => ({
          label: 'Глава ' + f.number + ' · ' + f.page.title,
          edit: () => edit(f.index),
        })),
      ],
      explain:
        'Книга помнит сцену и сохранённые записи. Перед закрытием вкладки сохраните бой здесь или скачайте файл. Копия только для мастера.',
      blocked: (restore) =>
        window.CraftPanel.pending().length
          ? 'Сохраните или отмените черновик мастерской.'
          : window.MarketPanel.pending().length
            ? 'Сохраните или отмените черновик лавки.'
            : window.LootPanel.pending().length
              ? 'Завершите или отмените черновик добычи.'
              : window.RoadPanel.pending().length
                ? 'Завершите или отмените черновик встречи.'
                : window.CampPanel.pending().length
                  ? 'Сохраните или отмените план остановки.'
                  : window.WeatherPanel.pending().length
                    ? 'Сохраните или сбросьте черновик погоды.'
                    : window.DecisionBook.drafts.size
                      ? 'Сохраните или сбросьте черновик решений и последствий.'
                      : window.ClueBook.drafts.size
                        ? 'Сохраните или сбросьте черновик в разделе «Улики и тайны».'
                        : window.ContactBook.drafts.size
                          ? 'Сохраните или сбросьте черновик в разделе «Знакомые и обещания».'
                          : window.QuestBook.timeDrafts.size
                            ? 'Сохраните или сбросьте черновик расписания.'
                            : window.QuestBook.drafts.size
                              ? 'Сохраните или сбросьте черновик журнала команды.'
                              : window.HeroPaths.drafts.size
                                ? 'Сохраните или сбросьте черновики личных историй.'
                                : window.RoundNotes.pending().length
                                  ? 'Добавьте напоминание или сбросьте черновик.'
                                  : window.TableCouncil.draft()
                                    ? 'Сохраните или сбросьте черновик совета.'
                                    : evenings.length
                                      ? 'Сначала сохраните или очистите черновик вечера или дела.'
                                      : pending.length
                                        ? 'Сначала сохраните или отмените правки в журнале.'
                                        : restore && window.TableLAN?.active()
                                          ? 'Перед восстановлением закройте доступ в разделе «Устройства».'
                                          : restore && window.TableProjector.active()
                                            ? 'Перед восстановлением закройте окно ТВ.'
                                            : '',
    });
  window.bookBackup.paused = (value) => {
    if (!value) return false;
    const [latest] = window.TableResume.points(value, (copy) => decodeCopy(spec, copy));
    return (
      encounters(JSON.parse(latest.copy).data).length > 0 && !encounters(spec.snapshot()).length
    );
  };
})();
