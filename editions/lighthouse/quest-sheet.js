// Tasks and deadlines share one write. A linked sheet follows the book even
// if that browser already has an independent local calendar for the slot.
(() => {
  const { panel, write, exclusive, storageKey } = window.AtTable;
  const r = window.QuestRules,
    port = window.NotebookSheet;
  const key = 'sheetAdventure';
  const drafts = window.QuestForm.drafts('sheetQuests');
  const localTime = window.CalendarForm.drafts('sheetCalendar');
  const liveDrafts = window.QuestForm.drafts(window.TableLAN ? 'guestQuests' : 'linkedQuests');
  const liveTime = window.CalendarForm.drafts(window.TableLAN ? 'guestCalendar' : 'linkedCalendar');
  const valid = (d) =>
    r.valid(d) &&
    !d.road?.guide &&
    !d.road?.live?.screen &&
    !d.clock?.events.some((e) => e.private) &&
    !d.weather?.rows.some((v) => v.value.screen);
  function snapshot() {
    const raw = localStorage.getItem(storageKey(key));
    if (raw === null) return null;
    const data = JSON.parse(raw);
    if (!valid(data)) throw new Error(key);
    return data;
  }
  const extension = {
    key,
    version: (d) => (d.loot ? 20 : d.road ? 19 : d.camp ? 18 : d.weather ? 17 : d.clock ? 16 : 11),
    snapshot,
    valid,
    entry: (d) => window.TableBackup.entry(key, d),
    describe: window.QuestView.describe,
  };
  function read(id) {
    if (!port.standalone()) return port.adventure(id);
    try {
      return snapshot() ?? r.fresh();
    } catch {
      return null;
    }
  }
  async function save(id, c) {
    let error = 'localSave';
    await exclusive(() => {
      const d = read(id);
      if (!d || !port.standalone()) return;
      const result =
        c.type === 'road'
          ? window.RoadRules.change(d, id, c, window.RoadPanel.roll, true)
          : c.type === 'weather'
            ? window.WeatherRules.change(d, c, true)
            : c.type === 'calendar'
              ? window.CalendarRules.change(d, id, c, true)
              : r.change(d, id, c);
      if (result.error) error = result.error;
      else if (valid(result.next) && write(key, result.next)) error = null;
    });
    if (!error) window.dispatchEvent(new Event('inventory-change'));
    return error;
  }
  window.WeatherPanel.connect('sheetWeather', () => {
    const id = document.querySelector('[data-open-quests]')?.dataset.openQuests;
    const local = port.standalone();
    return {
      by: id,
      local,
      manage: local,
      read: () => (id && local === port.standalone() ? read(id) : null),
      ready: () => !!id && local === port.standalone() && (local || port.ready(id)),
      send: (c) => save(id, c),
    };
  });
  function open(id, seed) {
    const local = port.standalone(),
      schedule = !!seed?.clock;
    const title = schedule ? 'Время и события' : 'Задания и журнал';
    const dialog = panel(title, '<div data-q-sheet></div>');
    dialog.scrollTop = 0;
    const io = {
      by: id,
      local,
      manage: local,
      drafts: schedule ? (local ? localTime : liveTime) : local ? drafts : liveDrafts,
      read: () => (local === port.standalone() ? read(id) : null),
      ready: () => local === port.standalone() && (local || port.ready(id)),
      unavailable: local
        ? 'Проверьте сохранения этой партии.'
        : 'Выберите героя и дождитесь связи с книгой.',
      explain: local
        ? 'Отдельный лист · записи этой партии видны героям на этом устройстве. Для общего журнала войдите по коду мастера.'
        : 'Общий журнал видят мастер и игроки. На ТВ он не выводится. Личные заметки остаются в рюкзаке.',
      send: (c) => (local ? save(id, c) : port.send(id, c)),
      quests: (next) => open(id, next),
      calendar: () => open(id, { clock: true }),
    };
    if (local) io.calendar = (task) => open(id, { clock: true, task });
    const view = schedule ? window.CalendarView : window.QuestView;
    view.mount(dialog.querySelector('[data-q-sheet]'), io, seed);
    dialog.addEventListener('close', refresh, { once: true });
  }
  function refresh() {
    const button = document.querySelector('[data-open-quests]');
    if (!button) return;
    const id = button.dataset.openQuests,
      d = read(id),
      local = port.standalone();
    button.disabled = !d;
    button.querySelector('small').textContent = !d
      ? local
        ? 'Проверьте копию'
        : 'Нет связи'
      : (local ? drafts : liveDrafts).has(id)
        ? 'Черновик'
        : d.seq
          ? 'В работе · ' + r.tally(d) + ' · Записей · ' + d.notes.length
          : local
            ? 'На этом устройстве'
            : 'Для всей команды';
    button.onclick = () => open(id);
    const clock = document.querySelector('[data-open-calendar]');
    window.CalendarTime.update(clock, d, local || port.ready(id));
    if (clock) clock.onclick = () => open(id, { clock: true });
  }
  window.addEventListener('inventory-change', refresh);
  window.addEventListener('storage', (e) => {
    if (port.standalone() && e.key === storageKey(key))
      window.dispatchEvent(new Event('inventory-change'));
  });
  const pending = () => [
    ...[...drafts.keys()].map((id) => ({
      label: 'Задания и журнал · ' + window.QuestForm.actor(id),
      edit: () => open(id),
    })),
    ...[...localTime.keys()].map((id) => ({
      label: 'Время и события · ' + window.QuestForm.actor(id),
      edit: () => open(id, { clock: true }),
    })),
  ];
  window.QuestSheet = { read, save, extension, open, refresh, pending };
})();
