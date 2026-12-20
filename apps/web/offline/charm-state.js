// Private to the book. The inventory save keeps spell changes and their costs
// together. A recoverable concentration loss suspends only its linked rows.
(() => {
  const R = window.CharmRules,
    { fields, num } = R;
  const people = new Set(
    Object.values(window.Lighthouse.fights).flatMap((f) => f.actors.map((a) => a.id)),
  );
  const spell = (d) => d.powers?.asya?.magic;
  const why = {
    end: 'Снято',
    saved: 'Спасбросок успешен',
    time: 'Срок истёк',
    focus: 'Концентрация завершена',
    lost: 'Концентрация потеряна · эффект снят',
    rest: 'Отдых',
    reset: 'Бой начат заново',
  };
  const maximum = 36;
  function valid(s) {
    const common = (t) =>
      num(t?.n, s.seq) && people.has(t.to) && R.validName(t.name) && typeof t.cast === 'boolean';
    return (
      fields(s, 'seq', 'rows', 'log', ...(s && Object.hasOwn(s, 'beats') ? ['beats'] : [])) &&
      num(s.seq) &&
      Array.isArray(s.rows) &&
      s.rows.length <= maximum &&
      Array.isArray(s.log) &&
      s.log.length <= 16 &&
      !!(s.rows.length + s.log.length) &&
      Array.from(s.rows).every(
        (t) =>
          common(t) &&
          fields(
            t,
            'n',
            'name',
            'to',
            'kind',
            'left',
            'focus',
            'shown',
            'cast',
            ...window.PulseRules.keys(t),
          ) &&
          window.PulseRules.optional(t) &&
          (!t.pulse || !!s.beats) &&
          R.kind(t.kind) &&
          num(t.left, 600) &&
          typeof t.shown === 'boolean' &&
          typeof t.focus === 'boolean' &&
          (!t.focus || t.cast),
      ) &&
      Array.from(s.log).every(
        (t) =>
          common(t) &&
          fields(t, 'n', 'name', 'to', 'cast', 'why') &&
          typeof t.why === 'string' &&
          Object.hasOwn(why, t.why),
      ) &&
      (!Object.hasOwn(s, 'beats') || window.PulseBook.valid(s)) &&
      new Set([...s.rows, ...s.log].map((x) => x.n)).size === s.rows.length + s.log.length &&
      new Set(s.rows.map((t) => t.to + '/' + t.name.toLowerCase())).size === s.rows.length
    );
  }
  function linked(d) {
    if (!d?.charms) return true;
    const m = spell(d),
      focus = m?.focus ?? m?.rewind?.before;
    return (
      valid(d.charms) &&
      d.charms.rows.every(
        (t) => !t.focus || (focus && focus.name === t.name && focus.left === t.left),
      )
    );
  }
  const list = (d, id) =>
    (d?.charms?.rows ?? []).filter((t) => (!id || t.to === id) && (!t.focus || !!spell(d)?.focus));
  const mods = (d, id) => R.mods(list(d, id));
  function remove(d, which, reason) {
    const s = d.charms;
    if (!s) return;
    const dropped = s.rows.filter(which);
    if (!dropped.length) return;
    s.rows = s.rows.filter((t) => !which(t));
    s.log = [
      ...dropped.map(({ n, name, to, cast }) => ({ n, name, to, cast, why: reason })),
      ...s.log,
    ].slice(0, 16);
  }
  function add(d, to, c, cast, desk) {
    const s = (d.charms ??= { seq: 0, rows: [], log: [] });
    const same = (t) => t.to === to && t.name.toLowerCase() === c.name.toLowerCase();
    if (s.rows.some((t) => same(t) && t.focus && !c.focus)) return 'spellReplace';
    s.rows = s.rows.filter((t) => !same(t));
    if (s.rows.length >= maximum) return 'charmLimit';
    if (c.pulse) window.PulseBook.attach(s, desk);
    s.rows.unshift({
      ...(c.pulse ? { pulse: c.pulse } : {}),
      n: ++s.seq,
      name: c.name,
      to,
      kind: c.kind,
      left: c.span,
      focus: c.focus,
      shown: false,
      cast,
    });
    return null;
  }
  // Focus and its rewind are the authoritative clock for dependent effects.
  function sync(d, elapsed = 0, replace = false) {
    if (!d.charms) return;
    const m = spell(d),
      held = m?.focus ?? m?.rewind?.before;
    remove(
      d,
      (t) => t.focus && (replace || held?.name !== t.name),
      m?.note.includes('Время вышло') ? 'time' : 'focus',
    );
    for (const t of d.charms.rows) t.left = t.focus ? held.left : t.left - elapsed;
    remove(d, (t) => t.left <= 0, 'time');
  }
  function clear(d, t, why = 'end') {
    remove(d, (v) => v.n === t.n, why);
    if (!t.focus || !spell(d)?.focus || d.charms.rows.some((r) => r.focus)) return;
    const p = d.powers.asya;
    const note = 'Концентрация завершена · ' + t.name;
    p.magic = { focus: null, note };
    window.PowerRules.record(p, true, note);
  }
  function pace(d, id, life) {
    const m = mods(d, id);
    if (!m.root && !m.slow) return life;
    return { ...life, states: [...(life.states ?? []), m.root ? 'Обездвиженность' : 'Замедление'] };
  }
  function project(f) {
    if (f?.kind !== 'battle') return null;
    const party = Object.values(window.Lighthouse.fights).find((v) => v.title === f.title)?.actors;
    const d = window.BookInventory.state();
    if (!party || !d?.charms) return null;
    const spans = party.map((a) => {
      const left = list(d, a.id)
        .filter((t) => t.shown)
        .map((t) => t.left);
      return left.length ? Math.min(...left) : 0;
    });
    return spans.some(Boolean) ? spans : null;
  }
  function armor(fight, i, ac) {
    const a = window.Lighthouse.fights[fight].actors[i];
    return i >= 3 && ac !== a.ac ? { charmAC: ac - a.ac } : {};
  }
  window.CharmState = {
    armor,
    valid,
    linked,
    list,
    mods,
    pace,
    why,
    project,
    add,
    remove,
    clear,
    sync,
  };
})();
