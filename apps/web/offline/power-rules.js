// Portable counters for the three Lighthouse sheets. No HP, dice,
// story unlocks or world actions here. The book alone commits a network rest.
(() => {
  const keys = ['finn', 'tess', 'asya'];
  const durations = {
    'short-one': 'Короткий +1 · долгий полностью',
    'short-all': 'Короткий или долгий полностью',
    long: 'Только долгий отдых',
    manual: 'Только вручную',
    free: 'Без запаса',
  };
  const spells = ['Лечащее слово', 'Обнаружение магии', 'Другое заклинание'];
  const create = (name, max, rest) => ({ name, max, left: max, rest });
  const defaults = {
    finn: [create('Второе дыхание', 2, 'short-one'), create('Всплеск действий', 1, 'short-all')],
    tess: [create('Скрытая атака', 0, 'free'), create('Хитрое действие', 0, 'free')],
    asya: [
      create('Божественный канал', 2, 'short-one'),
      create('Ячейки 1-го круга', 4, 'long'),
      create('Ячейки 2-го круга', 2, 'long'),
    ],
  };
  const hints = {
    finn: [
      'Бонусное действие · Лечение отметьте в здоровье.',
      'Дополнительное действие в свой ход.',
    ],
    tess: [
      'Раз за ход · +2d6 урона при выполнении условий.',
      'Бонусное действие · Рывок, Отход или Засада.',
    ],
    asya: ['Действие · Выберите эффект с мастером.'],
  };
  const fourth = {
    finn: [create('Второе дыхание', 3, 'short-one'), defaults.finn[1]],
    tess: defaults.tess,
    asya: [...defaults.asya.slice(0, 2), create('Ячейки 2-го круга', 3, 'long')],
  };
  const fifth = {
    finn: [
      ...fourth.finn,
      create('Дополнительная атака', 0, 'free'),
      create('Тактический сдвиг', 0, 'free'),
    ],
    tess: [...fourth.tess, create('Хитрый удар', 0, 'free'), create('Увертливость', 0, 'free')],
    asya: [
      ...fourth.asya,
      create('Ячейки 3-го круга', 2, 'long'),
      create('Опаляющая нежить', 0, 'free'),
    ],
  };
  const featureHints = {
    finn: [
      ...hints.finn,
      'Две атаки за действие «Атака».',
      'При использовании «Второго дыхания». Отметьте его расход отдельно.',
    ],
    tess: [
      'Раз за ход · +3d6 урона при выполнении условий.',
      hints.tess[1],
      'Потратьте часть костей скрытой атаки на эффект.',
      'Реакция · уменьшите вдвое урон от попавшей атаки видимого противника.',
    ],
    asya: [...hints.asya, '', '', '', 'При изгнании нежити. Отметьте расход канала отдельно.'],
  };
  const template = (key, rank) => (rank === 5 ? fifth : rank === 4 ? fourth : defaults)[key];
  const cue = (key, i, rank) => (rank === 5 ? featureHints : hints)[key][i];
  const slots = (key, rank) => (key === 'asya' ? (rank === 5 ? 3 : 2) : 0);
  const spellSlot = (key, i, rank) => i > 0 && i <= slots(key, rank);
  const capacity = (key, rank) => 20 + template(key, rank).length - defaults[key].length;
  function promote(group, key, rank, dm) {
    const next = JSON.parse(JSON.stringify(group)),
      d = next[key];
    if (rank !== (d.rank ?? 3) + 1 || rank > 5) return null;
    const prior = template(key, d.rank);
    const unlocked = template(key, rank).map((v, i) => ({
      ...v,
      left: v.max - (prior[i] ? prior[i].max - d.rows[i].left : 0),
    }));
    d.rows = [...unlocked, ...d.rows.slice(prior.length)];
    d.rank = rank;
    record(d, dm, 'Уровень ' + rank + ' · доступные способности обновлены');
    return valid(next) ? next : null;
  }
  const names = { short: 'Короткий отдых', long: 'Долгий отдых' };
  const exact = (v, fields) =>
    !!v &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    Object.keys(v).length === fields.length &&
    fields.every((k) => Object.hasOwn(v, k));
  const number = (n, max = Number.MAX_SAFE_INTEGER) =>
    Number.isSafeInteger(n) && n >= 0 && n <= max;
  const line = (s, max) => typeof s === 'string' && !!s.trim() && s.length <= max;
  const normal = (s) => s.trim().toLowerCase();
  const item = (v) =>
    exact(v, ['name', 'max', 'left', 'rest']) &&
    line(v.name, 100) &&
    number(v.max, 999) &&
    number(v.left, v.max) &&
    typeof v.rest === 'string' &&
    Object.hasOwn(durations, v.rest) &&
    (v.rest === 'free') === (v.max === 0);
  const builtin = (key, i, rank) => template(key, rank)[i];
  function sheet(d, key) {
    return (
      (d?.rank === undefined || [4, 5].includes(d.rank)) &&
      exact(d, [
        'version',
        'rows',
        'log',
        ...(d?.rank ? ['rank'] : []),
        ...(d?.magic ? ['magic'] : []),
      ]) &&
      (!d.magic || (key === 'asya' && d.version > 0 && globalThis.SpellRules.valid(d.magic))) &&
      number(d.version) &&
      Array.isArray(d.rows) &&
      d.rows.length >= template(key, d.rank).length &&
      d.rows.length <= capacity(key, d.rank) &&
      d.rows.every((v, i) => {
        const base = builtin(key, i, d.rank);
        return (
          item(v) && (!base || (base.name === v.name && base.max === v.max && base.rest === v.rest))
        );
      }) &&
      new Set(d.rows.map((v) => normal(v.name))).size === d.rows.length &&
      Array.isArray(d.log) &&
      d.log.length <= 16 &&
      d.log.every(
        (r, i) =>
          exact(r, ['text', 'dm', 'undo', 'at']) &&
          number(r.at, 8640000000000000) &&
          typeof r.dm === 'boolean' &&
          line(r.text, 240) &&
          (r.undo === null ||
            (i === 0 &&
              number(r.undo, d.rows.length - 1) &&
              (!d.rows[r.undo].max || d.rows[r.undo].left < d.rows[r.undo].max))),
      )
    );
  }
  const valid = (d) => exact(d, keys) && keys.every((k) => sheet(d[k], k));
  const initial = (key) => ({ version: 0, rows: defaults[key].map((v) => ({ ...v })), log: [] });
  const fresh = () => Object.fromEntries(keys.map((k) => [k, initial(k)]));
  const party = (key, all) => (all ? keys : [key]);
  const errors = {
    changed: 'Способности изменились. Сверьте остаток и повторите действие.',
    spent: 'Применений не осталось.',
    duplicate: 'Такое название уже есть у героя.',
    limit: 'Достигнут предел записей. Удалите ненужную способность.',
    power: 'Проверьте название, предел и остаток способности.',
    nothing: 'Восстанавливать нечего.',
    localSave: 'Лист не сохранён. Проверьте доступ к хранилищу.',
  };
  function command(c, host = false) {
    if (c?.type !== 'power') return false;
    if (c.op === 'rest')
      return (
        host &&
        exact(c, ['type', 'op', 'kind', 'all', 'versions']) &&
        ['short', 'long'].includes(c.kind) &&
        typeof c.all === 'boolean' &&
        Array.isArray(c.versions) &&
        c.versions.length === (c.all ? 3 : 1) &&
        c.versions.every((n) => number(n))
      );
    const shape = (...more) => exact(c, ['type', 'op', 'version', ...more]);
    if (!number(c.version)) return false;
    if (c.op === 'undo' || c.op === 'endFocus') return shape();
    if (!number(c.index, 22)) return false;
    if (c.op === 'save') return shape('index', 'row') && item(c.row);
    if (c.op === 'use')
      return shape('index', 'spell') && (c.spell === null || spells.includes(c.spell));
    return c.op === 'drop' && shape('index');
  }
  function record(d, dm, text, undo = null) {
    d.version++;
    if (d.log.length) d.log[0].undo = null;
    d.log = [{ dm, text, undo, at: Date.now() }, ...d.log.slice(0, 15)];
  }
  function restore(v, kind) {
    if (v.rest === 'manual' || !v.max) return v.left;
    if (kind === 'long' || v.rest === 'short-all') return v.max;
    return v.rest === 'short-one' ? Math.min(v.max, v.left + 1) : v.left;
  }
  function preview(data, key, all, kind) {
    return party(key, all).map((id) => {
      const { version, rows } = data[id];
      const changes = rows.flatMap((v, i) => {
        const left = restore(v, kind);
        return left === v.left ? [] : [{ i, name: v.name, before: v.left, left }];
      });
      return {
        id,
        version,
        changes,
        ...(data[id].magic?.focus ? { focus: data[id].magic.focus.name } : {}),
      };
    });
  }
  function rest(data, key, c) {
    const plan = preview(data, key, c.all, c.kind);
    if (plan.some((p, i) => p.version !== c.versions[i])) return 'changed';
    if (!plan.some((p) => p.changes.length || p.focus)) return 'nothing';
    for (const { id, changes, focus } of plan) {
      if (!changes.length && !focus) continue;
      if (data[id].magic)
        data[id].magic = {
          note: focus ? 'Концентрация завершена · ' + focus + ' · ' + names[c.kind] : names[c.kind],
          focus: null,
        };
      for (const { i, left } of changes) data[id].rows[i].left = left;
      const total = changes.reduce((n, v) => n + v.left - v.before, 0);
      const lines = changes.map((v) => v.name + ' ' + v.before + ' → ' + v.left).join(', ');
      const summary =
        lines.length <= 200 ? lines : 'восстановлено ' + total + ' · счётчиков ' + changes.length;
      record(
        data[id],
        true,
        [names[c.kind], focus ? 'Концентрация завершена' : '', summary]
          .filter(Boolean)
          .join(' · ')
          .slice(0, 240),
      );
    }
  }
  const amount = (v) => (v.max ? ' · ' + v.left + '/' + v.max : '');
  function edit(d, key, c, dm) {
    if (c.version !== d.version) return 'changed';
    const { rows } = d,
      i = c.index,
      v = rows[i],
      base = builtin(key, i, d.rank);
    if (c.op === 'endFocus') {
      if (!d.magic?.focus) return 'changed';
      const note = 'Концентрация завершена · ' + d.magic.focus.name;
      d.magic = { focus: null, note };
      record(d, dm, note);
    } else if (c.op === 'undo') {
      const last = d.log[0];
      if (!last || last.undo === null || (last.dm && !dm)) return 'changed';
      const row = rows[last.undo];
      if (row.max) row.left++;
      record(d, dm, 'Отмена · ' + row.name + amount(row));
    } else if (c.op === 'save') {
      if (!dm && spellSlot(key, i, d.rank)) return 'power';
      const row = { ...c.row, name: c.row.name.trim() };
      if (
        i > rows.length ||
        (base && (base.name !== row.name || base.max !== row.max || base.rest !== row.rest))
      )
        return 'power';
      if (!v && rows.length === capacity(key, d.rank)) return 'limit';
      if (rows.some((r, j) => i !== j && normal(r.name) === normal(row.name))) return 'duplicate';
      rows[i] = row;
      record(d, dm, (v ? 'Правка · ' : 'Добавлено · ') + row.name + amount(row));
    } else if (!v) return 'changed';
    else if (c.op === 'drop') {
      if (base) return 'power';
      rows.splice(i, 1);
      record(d, dm, 'Удалено · ' + v.name);
    } else {
      if (spellSlot(key, i, d.rank) !== (c.spell !== null)) return 'power';
      if (v.max && !v.left) return 'spent';
      if (v.max) v.left--;
      const title = c.spell ? c.spell + ' · ' + i + ' круг' : v.name;
      record(d, dm, 'Применение · ' + title + amount(v), i);
    }
  }
  function change(previous, key, c, host) {
    if (!keys.includes(key) || !valid(previous) || !command(c, host)) return { error: 'power' };
    const next = JSON.parse(JSON.stringify(previous));
    const error = c.op === 'rest' ? rest(next, key, c) : edit(next[key], key, c, host);
    if (error) return { error };
    return valid(next) ? { next } : { error: 'power' };
  }
  Object.assign(globalThis, {
    PowerRules: {
      keys,
      durations,
      spells,
      spellSlot,
      hints,
      cue,
      promote,
      names,
      builtin,
      valid,
      initial,
      fresh,
      errors,
      command,
      preview,
      record,
      change,
    },
  });
})();
