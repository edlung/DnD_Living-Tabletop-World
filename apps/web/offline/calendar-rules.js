// Integers count fictional minutes from midnight on day one. No wall clock,
// combat round, scene navigation or rest can advance this calendar.
(() => {
  const day = 1440,
    max = 9999 * day - 1;
  const start = 18 * 60;
  const errors = {
    timeInput: 'Проверьте день, время и текст.',
    timeAccess: 'Эту запись может изменить автор или мастер.',
    timeStale: 'Расписание изменилось. Сверьте актуальные данные.',
    timeTask: 'Задание изменилось. Откройте его снова.',
    timeLimit: 'Расписание заполнено. Скачайте копию и удалите старые события.',
    timeSame: 'Такая запись уже есть.',
    timeMissing: 'Запись удалили. Откройте расписание заново.',
  };
  const fresh = () => ({ seq: 0, now: start, tick: 0, last: null, events: [], due: [] });
  const clock = (d) => d?.clock ?? fresh();
  const fields = (v, ...keys) =>
    !!v &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    Object.keys(v).length === keys.length &&
    keys.every((k) => Object.hasOwn(v, k));
  const num = (n, limit = Number.MAX_SAFE_INTEGER) =>
    Number.isSafeInteger(n) && n >= 0 && n <= limit;
  const minute = (n) => num(n, max);
  const text = (s) =>
    typeof s === 'string' &&
    s.length > 0 &&
    s.length <= 240 &&
    s === s.trim() &&
    !/[\n\r\t]/.test(s);
  const actor = (k) => k === 'dm' || globalThis.QuestRules.heroes.includes(k);
  const flag = (v) => typeof v === 'boolean';
  const unique = (v) => new Set(v).size === v.length;
  function valid(c, tasks) {
    if (
      !fields(c, 'seq', 'now', 'tick', 'last', 'events', 'due') ||
      !num(c.seq) ||
      !c.seq ||
      !minute(c.now) ||
      !num(c.tick, c.seq) ||
      (!c.tick && (c.now !== start || c.last !== null)) ||
      (c.last !== null && (!minute(c.last) || c.last === c.now)) ||
      !Array.isArray(c.events) ||
      c.events.length > 100 ||
      !Array.isArray(c.due) ||
      c.due.length > tasks.length
    )
      return false;
    const ids = new Set(tasks.map((t) => t.id));
    return (
      c.events.every(
        (v) =>
          fields(v, 'id', 'rev', 'by', 'title', 'at', 'done', 'private') &&
          num(v.rev, c.seq) &&
          num(v.id, v.rev) &&
          v.id > 0 &&
          actor(v.by) &&
          text(v.title) &&
          minute(v.at) &&
          flag(v.done) &&
          flag(v.private) &&
          (!v.private || v.by === 'dm'),
      ) &&
      unique(c.events.map((v) => v.id)) &&
      c.due.every(
        (v) =>
          fields(v, 'task', 'rev', 'at') &&
          ids.has(v.task) &&
          num(v.rev, c.seq) &&
          v.rev > 0 &&
          minute(v.at),
      ) &&
      unique(c.due.map((v) => v.task)) &&
      unique([...c.due, ...c.events].map((v) => v.rev).concat(c.tick)) &&
      new TextEncoder().encode(JSON.stringify(c.events.map((v) => v.title))).length <= 49152
    );
  }
  function command(c, master = false) {
    if (c?.type !== 'calendar' || !num(c.rev)) return false;
    const shape = (...keys) => fields(c, 'type', 'op', 'rev', ...keys);
    if (c.op === 'set') return master && shape('at') && minute(c.at);
    if (c.op === 'undo') return master && shape();
    if (c.op === 'deadline')
      return (
        master &&
        shape('task', 'version', 'at') &&
        num(c.task, c.version) &&
        c.task > 0 &&
        num(c.version) &&
        (c.at === null || minute(c.at))
      );
    if (!num(c.id, c.rev) || !!c.id !== !!c.rev) return false;
    if (c.op === 'remove') return !!c.id && shape('id');
    if (c.op === 'mark') return !!c.id && shape('id', 'done') && flag(c.done);
    return (
      c.op === 'event' &&
      shape('id', 'title', 'at', 'private') &&
      text(c.title) &&
      minute(c.at) &&
      flag(c.private) &&
      (master || !c.private)
    );
  }
  const canEdit = (v, by, local = false) => by === 'dm' || local || v.by === by;
  function change(d, by, c, local = false) {
    if (!actor(by) || !command(c, by === 'dm' || local) || (local && c.private))
      return { error: 'timeInput' };
    const old = clock(d),
      next = { ...old, seq: old.seq + 1 };
    const rev = next.seq;
    if (c.op === 'set' || c.op === 'undo') {
      if (c.rev !== old.seq) return { error: 'timeStale' };
      const at = c.op === 'undo' ? old.last : c.at;
      if (at === null || at === old.now) return { error: 'timeInput' };
      Object.assign(next, { now: at, tick: rev, last: c.op === 'undo' ? null : old.now });
    } else if (c.op === 'deadline') {
      const task = d.tasks.find((t) => t.id === c.task);
      if (!task || task.rev !== c.version) return { error: 'timeTask' };
      const due = old.due.find((v) => v.task === c.task);
      if ((due?.rev ?? 0) !== c.rev) return { error: 'timeStale' };
      if ((due?.at ?? null) === c.at) return { error: 'timeSame' };
      next.due = old.due.filter((v) => v !== due);
      if (c.at !== null) next.due.push({ task: c.task, rev, at: c.at });
    } else {
      const row = old.events.find((v) => v.id === c.id);
      if (c.id && !row) return { error: 'timeMissing' };
      if (row && !canEdit(row, by, local)) return { error: 'timeAccess' };
      if (row && row.rev !== c.rev) return { error: 'timeStale' };
      next.events = old.events.filter((v) => v !== row);
      if (c.op === 'mark') {
        if (row.done === c.done) return { error: 'timeSame' };
        next.events.push({ ...row, rev, done: c.done });
      } else if (c.op === 'event') {
        if (c.private && row && row.by !== 'dm') return { error: 'timeAccess' };
        if (
          next.events.some(
            (v) =>
              v.at === c.at &&
              v.private === c.private &&
              globalThis.QuestRules.normalize(v.title) === globalThis.QuestRules.normalize(c.title),
          )
        )
          return { error: 'timeSame' };
        next.events.push({
          id: c.id || rev,
          rev,
          at: c.at,
          title: c.title,
          private: c.private,
          done: row?.done ?? false,
          by: row?.by ?? by,
        });
      }
    }
    return valid(next, d.tasks) ? { next: { ...d, clock: next } } : { error: 'timeLimit' };
  }
  const visible = (data) => {
    const d = data?.road ? globalThis.RoadRules.visible(data) : data;
    return d?.clock
      ? { ...d, clock: { ...d.clock, events: d.clock.events.filter((v) => !v.private) } }
      : d;
  };
  globalThis.CalendarRules = {
    day,
    max,
    start,
    errors,
    fresh,
    clock,
    command,
    valid,
    change,
    visible,
    canEdit,
    minute,
  };
})();
