(() => {
  const { read } = window.AtTable;
  const { valid, record, fields, entry, open } = window.TableBackup;
  const health = window.EncounterHealth;
  const format = (data) => (record(data) && Object.hasOwn(data, 'encounterHealth') ? 2 : 1);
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
    for (const key of fights) {
      const battle = JSON.parse(sessionStorage.getItem(fightKey(key)));
      if (battle) battles[key] = battle;
    }
    const data = { last: read('last') ?? 0, bookmark: read('bookmark'), decisions, battles };
    const values = health.snapshot();
    if (Object.keys(values).length) data.encounterHealth = values;
    return data;
  }
  function updates(data) {
    const keys = ['last', 'bookmark', 'decisions', 'battles'];
    if (format(data) === 2) {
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
      valid(fights.includes(key) && window.TableProjector.matches(key, f));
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
  const spec = window.TableVault.configure(
    {
      role: 'master',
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
        new Set([...Object.keys(data.battles), ...Object.keys(data.encounterHealth ?? {})]).size +
        ' · Здоровье · ' +
        health.describe(data.encounterHealth),
    },
    [
      window.TableTrail.extension,
      window.Initiative.extension,
      window.TableWorld.extension,
      window.RoundNotes.extension,
      window.TableCouncil.extension,
      window.HeroPaths.extension,
    ],
  );
  window.bookBackup = (pending, back, edit, latest = false, evenings = []) =>
    open({
      ...spec,
      connected: window.TableProjector.connected,
      back,
      latest,
      pending: [
        ...window.HeroPaths.pending(),
        ...evenings,
        ...pending.map((f) => ({
          label: 'Глава ' + f.number + ' · ' + f.page.title,
          edit: () => edit(f.index),
        })),
      ],
      explain:
        'Журнал, закладка, вечера и связи хранятся в профиле браузера. Встречи и точки восстановления живут в этой вкладке. Черновики восстанавливаются при перезагрузке этой вкладки. Сохраните их перед закрытием. Копия версии 3 включает новые записи и порядок ходов. Версия 4 также хранит маршрут, договорённости, сводку команды и сыгранные последствия. Версия 5 сохраняет план совета и пробу сигнала. Версия 6 добавляет личные пути и уговоры героев. В старых копиях эти разделы пусты, версия 1 вернёт начальное здоровье. Файл храните у мастера.',
      blocked: (restore) =>
        window.HeroPaths.drafts.size
          ? 'Сохраните или сбросьте черновики личных историй.'
          : window.TableCouncil.draft()
            ? 'Сохраните или сбросьте черновик совета.'
            : evenings.length
              ? 'Сначала сохраните или очистите черновик вечера или дела.'
              : pending.length
                ? 'Сначала сохраните или отмените правки в журнале.'
                : restore && window.TableProjector.active()
                  ? 'Перед восстановлением закройте окно ТВ.'
                  : '',
    });
})();
