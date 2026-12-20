// The three starting sheets and two optional levels in the Lighthouse book.
// Only the book (or a standalone sheet) can award XP. A seat can take a
// qualified level for itself. Never accept totals, HP gains or bonuses from it.
(() => {
  const life = globalThis.LifeRules,
    powers = globalThis.PowerRules;
  const ids = powers.keys;
  const floors = { 3: 900, 4: 2700, 5: 6500 };
  const primary = { finn: 'str', tess: 'dex', asya: 'wis' };
  const scores = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const gains = { finn: 9, tess: 7, asya: 7 };
  const errors = {
    growth: 'Проверьте сумму и выбор улучшений.',
    outdated: 'Показатели изменились. Сверьте расчёт заново.',
    unearned: 'До следующего уровня не хватает опыта.',
    xpFloor: 'Опыт не может быть меньше порога уже взятого уровня.',
    xpCeiling: 'Предел учёта — 999 999 опыта на героя.',
    xpSame: 'Опыт останется прежним.',
    powerName: 'В способностях уже есть такое название. Переименуйте свою запись и повторите.',
    pendingHealth: 'Сначала сохраните или сбросьте временную правку здоровья.',
  };
  const whole = (x, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(x) && x >= 0 && x <= max;
  const record = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const fields = (v, ...keys) =>
    record(v) && Object.keys(v).length === keys.length && keys.every((k) => Object.hasOwn(v, k));
  const note = (s) =>
    typeof s === 'string' && s === s.trim() && s.length <= 90 && !/[\r\n\t]/.test(s);
  const choice = (list, n) =>
    Array.isArray(list) && list.length === n && list.every((s) => scores.includes(s));
  const initial = () => ({ level: 3, xp: 900, boost: [], version: 0, log: [] });
  const row = (data, id) => data?.[id] ?? initial();
  const ready = (d) => d.level < 5 && d.xp >= floors[d.level + 1];
  const cap = (id, d) =>
    life.maximum[id] +
    gains[id] * (d.level - 3) +
    (d.boost.filter((k) => k === 'con').length === 2 ? d.level : 0);
  const targets = (id, scope) => (scope === 'one' ? [id] : ids);
  const nextLevel = (d, boost) => ({
    ...d,
    level: d.level + 1,
    boost: d.level === 3 ? boost : d.boost,
  });
  function validRow(d) {
    if (
      !fields(d, 'xp', 'level', 'boost', 'version', 'log') ||
      ![3, 4, 5].includes(d.level) ||
      !whole(d.xp, 999999) ||
      d.xp < floors[d.level] ||
      !choice(d.boost, d.level === 3 ? 0 : 2) ||
      !whole(d.version) ||
      !d.version ||
      !Array.isArray(d.log) ||
      d.log.length !== Math.min(d.version, 16)
    )
      return false;
    let xp = d.xp,
      level = d.level;
    for (const r of d.log) {
      if (
        !fields(r, 'op', 'dm', 'at', 'note', 'before', 'after', 'level') ||
        !note(r.note) ||
        !whole(r.at, 8640000000000000) ||
        typeof r.dm !== 'boolean' ||
        r.after !== xp ||
        r.level !== level ||
        !whole(r.before, 999999) ||
        r.before < floors[level]
      )
        return false;
      if (r.op === 'take') {
        if (level <= 3 || r.note || r.before !== xp) return false;
        level--;
      } else if (
        !['award', 'set', 'milestone'].includes(r.op) ||
        !r.dm ||
        r.before === xp ||
        (r.op !== 'set' && r.before > xp) ||
        (r.op === 'milestone' && xp !== floors[level + 1])
      )
        return false;
      xp = r.before;
    }
    return d.version > 16 || (level === 3 && xp === 900);
  }
  function valid(data) {
    return (
      record(data) &&
      Object.keys(data).length > 0 &&
      Object.entries(data).every(([k, d]) => ids.includes(k) && validRow(d))
    );
  }
  function linked(data, health, abilities) {
    if (data !== undefined && !valid(data)) return false;
    return ids.every((id) => {
      const d = row(data, id);
      return (
        (health?.[id]?.cap ?? life.maximum[id]) === cap(id, d) &&
        (abilities?.[id]?.rank ?? 3) === d.level
      );
    });
  }
  function command(c, host = false) {
    if (c?.type !== 'growth' || !Array.isArray(c.versions) || !c.versions.every((n) => whole(n)))
      return false;
    if (c.op === 'take')
      return (
        fields(c, 'type', 'op', 'versions', 'boost') &&
        c.versions.length === 3 &&
        (choice(c.boost, 0) || choice(c.boost, 2))
      );
    return (
      host &&
      fields(c, 'type', 'op', 'versions', 'scope', 'amount', 'note') &&
      note(c.note) &&
      ['one', 'each', 'split'].includes(c.scope) &&
      c.versions.length === (c.scope === 'one' ? 1 : ids.length) &&
      whole(c.amount, 999999) &&
      ((c.op === 'set' && c.scope === 'one') ||
        (c.op === 'award' && c.amount >= (c.scope === 'split' ? ids.length : 1)) ||
        (c.op === 'milestone' && c.amount === 0 && c.scope === 'one'))
    );
  }
  function versions(state, id, scope) {
    if (scope === 'take')
      return [
        row(state.growth, id).version,
        state.life?.[id]?.version ?? 0,
        state.powers?.[id]?.version ?? 0,
      ];
    return targets(id, scope).map((k) => row(state.growth, k).version);
  }
  function points(d, c) {
    if (c.op === 'milestone') return Math.max(d.xp, floors[d.level + 1] ?? d.xp);
    if (c.op === 'set') return c.amount;
    return d.xp + (c.scope === 'split' ? Math.floor(c.amount / ids.length) : c.amount);
  }
  function change(state, id, c, host) {
    if (!ids.includes(id) || !command(c, host)) return { error: 'growth' };
    const taking = c.op === 'take';
    if (versions(state, id, taking ? 'take' : c.scope).some((n, i) => n !== c.versions[i]))
      return { error: 'outdated' };
    const next = { growth: { ...state.growth } };
    for (const k of targets(id, taking ? 'one' : c.scope)) {
      const before = row(state.growth, k);
      let d;
      if (taking) {
        if (!ready(before)) return { error: 'unearned' };
        if (!choice(c.boost, before.level === 3 ? 2 : 0)) return { error: 'growth' };
        d = nextLevel(before, [...c.boost]);
        const prior = state.life?.[k] ?? life.initial(k);
        const health = life.promote(prior, k, cap(k, d), host);
        const abilities = powers.promote(state.powers ?? powers.fresh(), k, d.level, host);
        if (!health || !abilities) return { error: !abilities ? 'powerName' : 'growth' };
        next.life = { ...state.life, [k]: health };
        next.powers = abilities;
      } else {
        const xp = points(before, c);
        if (xp < floors[before.level]) return { error: 'xpFloor' };
        if (xp > 999999) return { error: 'xpCeiling' };
        if (xp === before.xp) return { error: 'xpSame' };
        d = { ...before, xp };
      }
      const item = {
        op: c.op,
        dm: host,
        at: Date.now(),
        note: c.note ?? '',
        before: before.xp,
        after: d.xp,
        level: d.level,
      };
      next.growth[k] = {
        ...d,
        version: before.version + 1,
        log: [item, ...before.log.slice(0, 15)],
      };
    }
    if (!linked(next.growth, next.life ?? state.life, next.powers ?? state.powers))
      return { error: 'growth' };
    return { next };
  }
  Object.assign(globalThis, {
    GrowthRules: {
      floors,
      ids,
      primary,
      scores,
      errors,
      initial,
      row,
      ready,
      cap,
      nextLevel,
      targets,
      valid,
      linked,
      command,
      versions,
      points,
      change,
    },
  });
})();
