// Private counters for the three printed Lighthouse heroes. Changing health
// never assigns a condition, ends a turn or changes a public battle frame.
(() => {
  const maximum = { finn: 31, tess: 24, asya: 24 };
  const conditions = [
    'Без сознания',
    'Испуг',
    'Невидимость',
    'Недееспособность',
    'Обездвиженность',
    'Оглушение',
    'Окаменение',
    'Ослепление',
    'Отравление',
    'Очарование',
    'Паралич',
    'Сбит с ног',
    'Схвачен',
    'Замедление',
    'Глухота',
  ];
  const errors = {
    life: 'Проверьте количество или название состояния.',
    lifeChanged: 'Запись героя изменилась. Сверьте новые значения и подтвердите ещё раз.',
    lifeLimit: 'У героя уже 20 состояний. Снимите прошедшее состояние.',
    lifeDuplicate: 'Это состояние уже отмечено.',
    noChange: 'Значение не изменится.',
    localLife: 'Не удалось сохранить на этом устройстве. Изменение не применено.',
  };
  const number = (n, limit = Number.MAX_SAFE_INTEGER) =>
    Number.isSafeInteger(n) && n >= 0 && n <= limit;
  const record = (v) => v && typeof v === 'object' && !Array.isArray(v);
  const shape = (v, ...keys) =>
    !!record(v) && Object.keys(v).length === keys.length && keys.every((k) => Object.hasOwn(v, k));
  const name = (s) =>
    typeof s === 'string' && !!s && s === s.trim() && s.length <= 44 && !/[\r\n\t]/.test(s);
  const states = (a) =>
    Array.isArray(a) &&
    a.length <= 20 &&
    a.every(name) &&
    new Set(a.map((s) => s.toLowerCase())).size === a.length;
  const limit = (id, d) => d?.cap ?? maximum[id];
  const values = (d, id) => number(d.hp, limit(id, d)) && number(d.temp, 999) && states(d.states);
  const initial = (id, hp = maximum[id]) => ({ hp, temp: 0, states: [], version: 0, log: [] });
  function validTransition(row, id, cap) {
    if (row.kind === 'level')
      return (
        row.temp === row.buffer &&
        row.to === row.from + row.amount &&
        [7, 8, 9, 10, 11, 13].includes(row.amount) &&
        row.from <= cap - row.amount
      );
    if (!number(row.amount, 9999)) return false;
    if (['bring', 'undo'].includes(row.kind)) return row.amount === 0;
    const move = { type: 'life', version: 0, op: row.kind, amount: row.amount };
    if (['add', 'remove'].includes(move.op))
      return !row.amount && row.buffer === row.temp && row.from === row.to;
    if (!command(move) || !number(row.from, cap) || !number(row.buffer, 999)) return false;
    const expected = preview(id, { hp: row.from, temp: row.buffer, cap }, move);
    return row.to === expected.hp && row.temp === expected.temp;
  }
  function validRow(d, id) {
    let cap = limit(id, d);
    const grown = cap !== maximum[id];
    if (
      !shape(d, 'hp', 'temp', 'states', 'version', 'log', ...(grown ? ['cap'] : [])) ||
      !number(cap, maximum[id] + 23) ||
      cap < maximum[id] ||
      !Object.hasOwn(maximum, id) ||
      !values(d, id) ||
      !number(d.version)
    )
      return false;
    return (
      Array.isArray(d.log) &&
      d.log.length === Math.min(16, d.version) &&
      d.log.every(
        (r, i) =>
          shape(r, 'at', 'dm', 'kind', 'label', 'from', 'to', 'buffer', 'temp', 'amount') &&
          validTransition(r, id, cap) &&
          typeof r.dm === 'boolean' &&
          number(r.at, 8640000000000000) &&
          ['damage', 'heal', 'temp', 'set', 'add', 'remove', 'undo', 'bring', 'level'].includes(
            r.kind,
          ) &&
          (['add', 'remove'].includes(r.kind)
            ? name(r.label)
            : r.label === '' ||
              (r.kind === 'undo' && name(r.label)) ||
              (r.kind === 'heal' && r.dm && r.label === 'Лечащее слово')) &&
          number(r.from, cap) &&
          number(r.to, cap) &&
          number(r.buffer, 999) &&
          number(r.temp, 999) &&
          r.to === (i ? d.log[i - 1].from : d.hp) &&
          r.temp === (i ? d.log[i - 1].buffer : d.temp) &&
          (i > 0 ||
            ((r.kind !== 'add' || d.states.includes(r.label)) &&
              (r.kind !== 'remove' || !d.states.includes(r.label)))) &&
          (r.kind !== 'level' || (cap -= r.amount) >= maximum[id]),
      ) &&
      (d.version > 16 || cap === maximum[id])
    );
  }
  const valid = (data) =>
    !!record(data) && Object.entries(data).every(([id, d]) => validRow(d, id));
  function command(c) {
    if (c?.type !== 'life' || !number(c.version)) return false;
    const fields = (...more) => shape(c, 'type', 'op', 'version', ...more);
    if (c.op === 'undo') return fields();
    if (c.op === 'bring')
      return (
        fields('hp', 'temp', 'states') &&
        c.version === 0 &&
        number(c.hp, 31) &&
        number(c.temp, 999) &&
        states(c.states)
      );
    if (c.op === 'add' || c.op === 'remove') return fields('label') && name(c.label);
    if (c.op === 'set' || c.op === 'temp') return fields('amount') && number(c.amount, 999);
    return (
      (c.op === 'damage' || c.op === 'heal') &&
      fields('amount') &&
      number(c.amount, 9999) &&
      c.amount > 0
    );
  }
  function preview(id, d, c) {
    let { hp, temp } = d;
    if (c.op === 'damage') {
      const absorbed = Math.min(temp, c.amount);
      temp -= absorbed;
      hp = Math.max(0, hp - (c.amount - absorbed));
    } else if (c.op === 'heal') hp = Math.min(limit(id, d), hp + c.amount);
    else if (c.op === 'temp') temp = c.amount;
    else if (c.op === 'set') hp = c.amount;
    return { hp, temp };
  }
  const undoable = (d, dm) =>
    !!d.log[0] && !['undo', 'level'].includes(d.log[0].kind) && (dm || !d.log[0].dm);
  function change(d, id, c, dm) {
    if (!validRow(d, id) || !command(c)) return { error: 'life' };
    if (d.version !== c.version) return { error: 'lifeChanged' };
    const next = { ...d, states: [...d.states], version: d.version + 1 };
    if (c.op === 'bring') {
      if (!values(c, id)) return { error: 'life' };
      next.hp = c.hp;
      next.temp = c.temp;
      next.states = [...c.states];
    } else if (c.op === 'undo') {
      if (!undoable(d, dm)) return { error: 'lifeChanged' };
      const r = d.log[0];
      next.hp = r.from;
      next.temp = r.buffer;
      if (r.kind === 'add') next.states = next.states.filter((s) => s !== r.label);
      if (r.kind === 'remove') next.states.push(r.label);
      if (r.kind === 'bring') next.states = [];
    } else if (c.op === 'add') {
      if (d.states.some((s) => s.toLowerCase() === c.label.toLowerCase()))
        return { error: 'lifeDuplicate' };
      if (d.states.length >= 20) return { error: 'lifeLimit' };
      next.states.push(c.label);
    } else if (c.op === 'remove') {
      if (!d.states.includes(c.label)) return { error: 'lifeChanged' };
      next.states = next.states.filter((s) => s !== c.label);
    } else {
      Object.assign(next, preview(id, d, c));
      if (next.hp === d.hp && next.temp === d.temp) return { error: 'noChange' };
    }
    const item = {
      at: Date.now(),
      dm,
      kind: c.op,
      amount: c.amount ?? 0,
      label: c.op === 'undo' ? d.log[0].label : (c.label ?? ''),
      from: d.hp,
      to: next.hp,
      buffer: d.temp,
      temp: next.temp,
    };
    next.log = [item, ...d.log.slice(0, 15)];
    return validRow(next, id) ? { next } : { error: 'life' };
  }
  // The level and its hit points are one transaction. Health undo cannot
  // remove just the gain. Earlier capped heals use their historical maximum.
  function promote(d, id, cap, dm) {
    if (!validRow(d, id)) return null;
    const amount = cap - limit(id, d);
    const item = {
      at: Date.now(),
      dm,
      kind: 'level',
      amount,
      label: '',
      from: d.hp,
      to: d.hp + amount,
      buffer: d.temp,
      temp: d.temp,
    };
    const next = {
      ...d,
      hp: item.to,
      cap,
      version: d.version + 1,
      log: [item, ...d.log.slice(0, 15)],
    };
    return validRow(next, id) ? next : null;
  }
  function describe(r) {
    if (r.kind === 'level')
      return 'Повышение уровня · здоровье ' + r.from + ' → ' + r.to + ' (+' + r.amount + ')';
    if (r.kind === 'undo' && r.label) return 'Отмена · ' + r.label;
    if (r.kind === 'add') return 'Добавлено · ' + r.label;
    if (r.kind === 'remove') return 'Снято · ' + r.label;
    const spent = r.from - r.to + r.buffer - r.temp,
      gain = r.to - r.from;
    const text = {
      damage: r.amount === spent ? 'Урон −' + spent : 'Урон ' + r.amount + ' · потеряно ' + spent,
      heal:
        r.amount === gain ? 'Лечение +' + gain : 'Лечение ' + r.amount + ' · восстановлено ' + gain,
      temp: 'Временные',
      set: 'Поправка',
      undo: 'Отмена',
      bring: 'Перенос с листа',
    }[r.kind];
    const hp = r.from + ' → ' + r.to;
    const temp = r.buffer + ' → ' + r.temp;
    if (r.kind === 'temp') return text + ' · ' + temp;
    return (
      (r.kind === 'heal' && r.label ? r.label + ' · ' : '') +
      text +
      ' · ' +
      hp +
      (r.buffer !== r.temp ? ' · временные ' + temp : '')
    );
  }
  // Shared spell healing is a book-owned edit, but the caster is the source.
  const author = (r, personal = false) =>
    r.kind === 'heal' && r.label ? 'Ася · ' : r.dm ? 'Мастер · ' : personal ? '' : 'Игрок · ';
  const summary = (states) =>
    states.length <= 2
      ? states.join(' · ')
      : states.slice(-2).join(' · ') + ' · ещё ' + (states.length - 2);
  Object.assign(globalThis, {
    LifeRules: {
      maximum,
      limit,
      promote,
      conditions,
      summary,
      author,
      initial,
      valid,
      validRow,
      command,
      preview,
      change,
      undoable,
      errors,
      describe,
    },
  });
})();
