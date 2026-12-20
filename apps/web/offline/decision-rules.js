// The book records what the table agreed on. Nothing here selects an outcome
// in the private campaign. A seat can submit text, never an approval or source.
(() => {
  const { heroes, normalize } = globalThis.QuestRules;
  const kinds = { decision: 'Решение', effect: 'Последствие', impact: 'Влияние на сюжет' };
  const errors = {
    decisionInput: 'Проверьте текст и связь с решением.',
    decisionAccess: 'Изменить можно своё предложение до подтверждения мастером.',
    decisionGone: 'Запись удалили. Сверьте список решений.',
    decisionStale: 'Запись изменилась. Сверьте оба варианта.',
    decisionParent: 'Решение изменилось. Сверьте его перед сохранением.',
    decisionClosed: 'История завершена. Мастер может снова открыть её.',
    decisionLinked: 'Сначала удалите связанные записи по отдельности.',
    decisionPending: 'Сначала проверьте предложения игроков.',
    decisionSame: 'Такая запись уже есть. Проверьте список.',
    decisionRef: 'Для этой сцены уже есть решение. Выберите другую сцену или уберите привязку.',
    decisionLimit: 'История заполнена. Скачайте копию и сократите записи.',
  };
  const fresh = () => ({ seq: 0, rows: [] });
  const find = (data, id) => data.rows.find((v) => v.id === id);
  const children = (data, id) => data.rows.filter((v) => v.parent === id);
  const author = (v) => v === 'dm' || heroes.includes(v);
  const num = (n, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n >= 0 && n <= max;
  const time = (n) => num(n, 8640000000000000);
  const fields = (v, keys) =>
    !!v &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    Object.keys(v).length === keys.length &&
    keys.every((k) => Object.hasOwn(v, k));
  const text = (v, size) =>
    typeof v === 'string' && v === v.trim() && v.length <= size && !/[\r\t]/.test(v);
  const content = ['kind', 'parent', 'who', 'place', 'text', 'ref'];
  const values = (v) =>
    typeof v.kind === 'string' &&
    Object.hasOwn(kinds, v.kind) &&
    num(v.parent) &&
    (v.kind === 'decision') === (v.parent === 0) &&
    (v.who === '' || heroes.includes(v.who)) &&
    text(v.place, 120) &&
    !v.place.includes('\n') &&
    text(v.text, v.parent ? 1200 : 4000) &&
    !!v.text &&
    (v.ref === '' ||
      (!v.parent && typeof v.ref === 'string' && /^s(?:[1-9]|[12]\d|3[0-6])$/.test(v.ref)));
  const rowKeys = [...content, 'id', 'rev', 'created', 'at', 'by', 'editor', 'confirmed', 'closed'];
  function valid(d, shared = false) {
    if (!fields(d, ['seq', 'rows']) || !num(d.seq) || !Array.isArray(d.rows) || d.rows.length > 180)
      return false;
    const seen = new Map(),
      refs = new Set();
    for (const v of d.rows) {
      if (
        !fields(v, rowKeys) ||
        !values(v) ||
        !num(v.rev, d.seq) ||
        !num(v.id, v.rev) ||
        !v.id ||
        seen.has(v.id) ||
        !author(v.by) ||
        !author(v.editor) ||
        !time(v.created) ||
        !time(v.at) ||
        typeof v.confirmed !== 'boolean' ||
        typeof v.closed !== 'boolean' ||
        (v.closed && (v.parent || !v.confirmed)) ||
        (v.ref && (!shared || refs.has(v.ref) || v.editor !== 'dm')) ||
        (v.confirmed ? shared && v.editor !== 'dm' : v.by === 'dm' || v.by !== v.editor || !shared)
      )
        return false;
      if (v.parent) {
        const root = seen.get(v.parent);
        if (!root?.confirmed || root.parent || v.id <= root.id || (root.closed && !v.confirmed))
          return false;
      }
      if (v.ref) refs.add(v.ref);
      seen.set(v.id, v);
    }
    return (
      new TextEncoder().encode(JSON.stringify(d.rows.map((v) => [v.text, v.place]))).length <= 98304
    );
  }
  function command(c, master = false) {
    if (c?.type !== 'decision' || !num(c.rev) || !num(c.id, c.rev) || (!c.id && c.rev))
      return false;
    const keys = ['type', 'op', 'id', 'rev'];
    if (c.op === 'remove') return !!c.id && fields(c, keys);
    if (c.op === 'close')
      return master && !!c.id && fields(c, [...keys, 'closed']) && typeof c.closed === 'boolean';
    return (
      c.op === 'write' &&
      fields(c, [...keys, ...content, 'base']) &&
      values(c) &&
      num(c.base) &&
      (c.parent ? c.base >= c.parent : !c.base) &&
      (master || !c.ref)
    );
  }
  const canEdit = (v, by, local = false) => local || by === 'dm' || (v.by === by && !v.confirmed);
  const duplicate = (v, c) =>
    v.kind === c.kind &&
    v.parent === c.parent &&
    v.who === c.who &&
    normalize(v.text) === normalize(c.text) &&
    normalize(v.place) === normalize(c.place);
  function change(previous, by, c, local = false) {
    const d = previous ?? fresh(),
      master = by === 'dm' || local;
    if (!author(by) || !command(c, master) || !valid(d, !local)) return { error: 'decisionInput' };
    const next = JSON.parse(JSON.stringify(d)),
      rev = ++next.seq,
      at = Date.now();
    const old = find(next, c.id);
    if (c.id && !old) return { error: 'decisionGone' };
    if (old && !canEdit(old, by, local)) return { error: 'decisionAccess' };
    if (old && old.rev !== c.rev) return { error: 'decisionStale' };
    const parent = old?.parent || c.parent;
    const root = parent ? find(next, parent) : old;
    if (root?.closed && c.op !== 'close') return { error: 'decisionClosed' };
    if (c.op === 'remove') {
      if (children(next, c.id).length) return { error: 'decisionLinked' };
      next.rows = next.rows.filter((v) => v !== old);
    } else if (c.op === 'close') {
      if (old.parent || !old.confirmed || old.closed === c.closed)
        return { error: 'decisionInput' };
      if (children(next, c.id).some((v) => !v.confirmed)) return { error: 'decisionPending' };
      Object.assign(old, { closed: c.closed, editor: by, rev, at });
    } else {
      if (old && old.parent !== c.parent) return { error: 'decisionInput' };
      if (c.parent && (!root?.confirmed || root.parent || root.rev !== c.base))
        return { error: 'decisionParent' };
      if (c.ref && next.rows.some((v) => v !== old && v.ref === c.ref))
        return { error: 'decisionRef' };
      if (next.rows.some((v) => v !== old && duplicate(v, c))) return { error: 'decisionSame' };
      const row = old ?? { id: rev, created: at, by, closed: false };
      for (const key of content) row[key] = c[key];
      Object.assign(row, { editor: by, confirmed: master, rev, at });
      if (!old) next.rows.push(row);
    }
    return valid(next, !local) ? { next } : { error: 'decisionLimit' };
  }
  // Scene references and all manuscript material stay in the book.
  const visible = (d) =>
    d ? { seq: d.seq, rows: d.rows.map((v) => ({ ...v, ref: '' })) } : fresh();
  globalThis.DecisionRules = {
    fresh,
    find,
    children,
    kinds,
    errors,
    normalize,
    heroes,
    valid,
    command,
    change,
    canEdit,
    visible,
  };
})();
