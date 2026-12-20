// The shared log records what the table wrote. No story, rewards or private
// text are derived from it. Actor and time always come from the writer.
(() => {
  const heroes = ['finn', 'tess', 'asya'];
  const kinds = ['Событие', 'Находка', 'Решение', 'Итог вечера'];
  const errors = {
    questInput: 'Проверьте название, текст и цели.',
    questChanged: 'Запись уже изменилась. Сверьте новый вариант.',
    questMissing: 'Запись удалена. Список обновлён.',
    questAccess: 'Менять текст может автор или мастер.',
    questLimit: 'В списке уже 80 заданий. Сохраните копию и удалите ненужные.',
    noteLimit: 'В журнале уже 120 записей. Сохраните копию и удалите ненужные.',
    questSize: 'Журнал заполнен. Скачайте копию и сократите старые записи.',
    questSame: 'Ничего не изменилось.',
  };
  const own = (x, key) => Object.hasOwn(x, key);
  const fields = (x, ...keys) =>
    !!x &&
    typeof x === 'object' &&
    !Array.isArray(x) &&
    Object.keys(x).length === keys.length &&
    keys.every((key) => own(x, key));
  const num = (x, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(x) && x >= 0 && x <= max;
  const positive = (x, max) => num(x, max) && x > 0;
  const actor = (x) => x === 'dm' || heroes.includes(x);
  const owner = (x) => x === '' || heroes.includes(x);
  const date = (x) => num(x, 8640000000000000);
  const text = (x, max) =>
    typeof x === 'string' && x.length > 0 && x.length <= max && x === x.trim() && !/[\r\t]/.test(x);
  const line = (x, max) => text(x, max) && !x.includes('\n');
  const unique = (items) => new Set(items).size === items.length;
  const normalize = (s) => s.trim().toLowerCase().replaceAll('ё', 'е').replace(/\s+/g, ' ');
  const goals = (list) =>
    Array.isArray(list) &&
    list.length <= 8 &&
    list.every((s) => line(s, 120)) &&
    unique(list.map(normalize));
  const fresh = () => ({ seq: 0, tasks: [], notes: [], history: [] });
  const done = (t) => t.steps.every((s) => s.done);
  const count = (t) => t.steps.filter((s) => s.done).length;
  const tally = (d) => d.tasks.filter((t) => !done(t)).length;
  const targets = (t) => t.steps.map((s) => s.text).filter(Boolean);
  const find = (d, id) => d.tasks.find((t) => t.id === id) ?? d.notes.find((n) => n.id === id);
  const canEdit = (item, by) => by === 'dm' || item?.by === by;
  const actions = [
    'start',
    'edit',
    'tick',
    'untick',
    'finish',
    'reopen',
    'write',
    'revise',
    'remove',
  ];
  function valid(d) {
    if (
      !fields(
        d,
        'seq',
        'tasks',
        'notes',
        'history',
        ...(d && Object.hasOwn(d, 'clock') ? ['clock'] : []),
        ...(d && Object.hasOwn(d, 'loot') ? ['loot'] : []),
        ...(d && Object.hasOwn(d, 'road') ? ['road'] : []),
        ...(d && Object.hasOwn(d, 'camp') ? ['camp'] : []),
        ...(d && Object.hasOwn(d, 'weather') ? ['weather'] : []),
      ) ||
      (!positive(d.seq) &&
        !(d.seq === 0 && (d.clock || d.weather || d.camp || d.road || d.loot))) ||
      !Array.isArray(d.tasks) ||
      d.tasks.length > 80 ||
      !Array.isArray(d.notes) ||
      d.notes.length > 120 ||
      !Array.isArray(d.history) ||
      d.history.length !== Math.min(d.seq, 50)
    )
      return false;
    const header = (t, ...keys) =>
      fields(t, 'id', 'rev', 'by', 'at', ...keys) &&
      positive(t.id, t.rev) &&
      positive(t.rev, d.seq) &&
      actor(t.by) &&
      date(t.at);
    return (
      d.tasks.every(
        (t) =>
          header(t, 'title', 'owner', 'steps') &&
          line(t.title, 240) &&
          owner(t.owner) &&
          Array.isArray(t.steps) &&
          t.steps.length > 0 &&
          t.steps.length <= 8 &&
          t.steps.every(
            (s) =>
              fields(s, 'text', 'done', 'rev', 'by') &&
              typeof s.done === 'boolean' &&
              (line(s.text, 120) || (t.steps.length === 1 && s.text === '')) &&
              actor(s.by) &&
              positive(s.rev, t.rev) &&
              s.rev >= t.id,
          ) &&
          goals(targets(t)),
      ) &&
      d.notes.every(
        (n) =>
          header(n, 'text', 'kind', 'task') &&
          text(n.text, 1200) &&
          kinds.includes(n.kind) &&
          (n.task === 0 || d.tasks.some((t) => t.id === n.task)),
      ) &&
      unique([...d.tasks, ...d.notes].map((v) => v.id)) &&
      d.history.every(
        (h, i) =>
          fields(h, 'rev', 'by', 'at', 'op', 'label') &&
          h.rev === d.seq - i &&
          actor(h.by) &&
          date(h.at) &&
          actions.includes(h.op) &&
          line(h.label, 370),
      ) &&
      (!Object.hasOwn(d, 'loot') || globalThis.LootRules.valid(d.loot)) &&
      (!Object.hasOwn(d, 'road') || globalThis.RoadRules.valid(d.road)) &&
      (!Object.hasOwn(d, 'camp') || globalThis.CampRules.valid(d.camp)) &&
      (!Object.hasOwn(d, 'weather') || globalThis.WeatherRules.valid(d.weather)) &&
      (!Object.hasOwn(d, 'clock') || globalThis.CalendarRules.valid(d.clock, d.tasks)) &&
      fits(d)
    );
  }
  function fits(d) {
    // Reserve room for receipts and history. The text limit must never
    // prevent marking a goal, undoing a checkmark or removing an entry.
    const words = [d.tasks.map((t) => [t.title, ...targets(t)]), d.notes.map((n) => n.text)];
    return new TextEncoder().encode(JSON.stringify(words)).length <= 122880;
  }
  function command(c) {
    if (c?.type !== 'quest' || !num(c.id) || !num(c.rev) || !!c.id !== !!c.rev) return false;
    const shape = (...rest) => fields(c, 'type', 'op', 'id', 'rev', ...rest);
    if (c.op === 'mark')
      return !!c.id && shape('index', 'done') && num(c.index, 7) && typeof c.done === 'boolean';
    if (c.op === 'remove') return !!c.id && shape();
    if (c.op === 'task')
      return (
        shape('title', 'owner', 'goals') && line(c.title, 240) && owner(c.owner) && goals(c.goals)
      );
    return (
      c.op === 'note' &&
      shape('kind', 'text', 'task') &&
      kinds.includes(c.kind) &&
      text(c.text, 1200) &&
      num(c.task)
    );
  }
  function change(previous, by, c) {
    if (!actor(by) || !command(c)) return { error: 'questInput' };
    const data = previous ?? fresh();
    const item = find(data, c.id);
    if (c.id && !item) return { error: 'questMissing' };
    const marking = c.op === 'mark';
    const step = item?.steps?.[c.index];
    if (item && (marking ? step : item)?.rev !== c.rev) return { error: 'questChanged' };
    if (item && !marking && !canEdit(item, by)) return { error: 'questAccess' };
    const seq = data.seq + 1;
    const at = Date.now();
    const next = { ...data, seq };
    const row = { id: c.id || seq, rev: seq, by: item?.by ?? by, at };
    let op, label;
    if (marking) {
      if (step.done === c.done) return { error: 'questSame' };
      // Check the individual step revision. Independent checkmarks may arrive
      // together. Editing a list invalidates all old step positions.
      const steps = item.steps.map((s, i) =>
        i === c.index ? { ...s, done: c.done, by, rev: seq } : s,
      );
      const task = { ...item, steps, rev: seq };
      next.tasks = data.tasks.map((t) => (t === item ? task : t));
      op = done(task) ? 'finish' : done(item) ? 'reopen' : c.done ? 'tick' : 'untick';
      label = item.title + (step.text ? ' · ' + step.text : '');
    } else if (c.op === 'remove') {
      next.tasks = data.tasks.filter((t) => t !== item);
      if (data.clock?.due.some((v) => v.task === c.id))
        next.clock = { ...data.clock, due: data.clock.due.filter((v) => v.task !== c.id) };
      next.notes = data.notes
        .filter((n) => n !== item)
        .map((n) => (n.task === c.id ? { ...n, task: 0, rev: seq } : n));
      op = 'remove';
      label = item.title ?? item.kind;
    } else if (c.op === 'task') {
      if (item && !item.steps) return { error: 'questInput' };
      if (!item && data.tasks.length >= 80) return { error: 'questLimit' };
      if (
        item &&
        item.title === c.title &&
        item.owner === c.owner &&
        JSON.stringify(targets(item)) === JSON.stringify(c.goals)
      )
        return { error: 'questSame' };
      const steps = (c.goals.length ? c.goals : ['']).map((value) => {
        const old = item?.steps.find((s) => normalize(s.text) === normalize(value));
        return { text: value, done: old?.done ?? false, by: old?.by ?? by, rev: seq };
      });
      next.tasks = [
        { ...row, title: c.title, owner: c.owner, steps },
        ...data.tasks.filter((t) => t !== item),
      ];
      op = item ? 'edit' : 'start';
      label = c.title;
    } else {
      if (item && item.steps) return { error: 'questInput' };
      if (c.task && !data.tasks.some((t) => t.id === c.task)) return { error: 'questChanged' };
      if (!item && data.notes.length >= 120) return { error: 'noteLimit' };
      if (item && item.kind === c.kind && item.text === c.text && item.task === c.task)
        return { error: 'questSame' };
      next.notes = [
        { ...row, kind: c.kind, text: c.text, task: c.task },
        ...data.notes.filter((n) => n !== item),
      ];
      op = item ? 'revise' : 'write';
      label = c.kind;
    }
    next.history = [{ rev: seq, by, at, op, label }, ...data.history.slice(0, 49)];
    if (!fits(next)) return { error: 'questSize' };
    return valid(next) ? { next } : { error: 'questInput' };
  }
  globalThis.QuestRules = {
    heroes,
    kinds,
    errors,
    valid,
    command,
    change,
    fresh,
    targets,
    done,
    count,
    tally,
    canEdit,
    find,
    normalize,
  };
})();
