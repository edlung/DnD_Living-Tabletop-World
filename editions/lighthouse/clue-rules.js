// Only records deliberately shared at the table live here. The source index
// stays with the book. A player's observation or theory cannot reveal an answer.
(() => {
  const { heroes, normalize } = globalThis.QuestRules;
  const kinds = {
    clue: 'Улика',
    hint: 'Подсказка',
    mystery: 'Тайна',
    note: 'Наблюдение',
    theory: 'Версия',
  };
  const errors = {
    clueInput: 'Проверьте название, текст и связи.',
    clueStale: 'Запись уже изменили. Сверьте новый текст перед сохранением.',
    clueGone: 'Запись удалена. Сверьте список улик.',
    clueLink: 'Связанная запись удалена. Проверьте связи.',
    clueAccess: 'Это действие доступно мастеру или автору своей записи.',
    clueSame: 'Такая запись уже есть. Откройте её в списке.',
    clueLimit: 'Доска заполнена. Скачайте копию и сократите записи.',
  };
  const fields = (v, ...keys) =>
    !!v &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    Object.keys(v).length === keys.length &&
    keys.every((k) => Object.hasOwn(v, k));
  const num = (n, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n >= 0 && n <= max;
  const actor = (k) => k === 'dm' || heroes.includes(k);
  const text = (v, max) =>
    typeof v === 'string' && v.length <= max && v === v.trim() && !/[\r\t]/.test(v);
  const line = (v, max) => text(v, max) && !v.includes('\n');
  const playerKind = (k) => k === 'note' || k === 'theory';
  const fresh = () => ({ seq: 0, rows: [] });
  const find = (d, id) => d.rows.find((v) => v.id === id);
  const related = (d, item) =>
    d.rows.filter((n) => n.links.includes(item.id) || item.links.includes(n.id));
  const keys = ['kind', 'title', 'text', 'place', 'links', 'ref'];
  function source(v) {
    if (v.ref === '') return true;
    if (typeof v.ref !== 'string') return false;
    if (v.kind === 'clue') return /^c[1-9]\d?$/.test(v.ref);
    if (v.kind === 'hint') return /^h[1-9]\d?-[1-3]$/.test(v.ref);
    return v.kind === 'mystery' && /^[pq][1-9]\d?$/.test(v.ref);
  }
  const content = (v) =>
    typeof v.kind === 'string' &&
    Object.hasOwn(kinds, v.kind) &&
    line(v.title, 120) &&
    v.title.length > 0 &&
    text(v.text, 900) &&
    line(v.place, 120) &&
    source(v) &&
    Array.isArray(v.links) &&
    v.links.length <= 24 &&
    new Set(v.links).size === v.links.length &&
    v.links.every((n) => num(n) && n > 0 && n !== v.id);
  function valid(d, shared = false) {
    if (!fields(d, 'seq', 'rows') || !num(d.seq) || !Array.isArray(d.rows) || d.rows.length > 160)
      return false;
    const ids = new Set(),
      refs = new Set();
    for (const v of d.rows) {
      if (
        !fields(v, ...keys, 'id', 'rev', 'created', 'at', 'by', 'editor', 'answer') ||
        !num(v.rev, d.seq) ||
        !num(v.id, v.rev) ||
        !v.id ||
        ids.has(v.id) ||
        !content(v) ||
        !actor(v.by) ||
        !actor(v.editor) ||
        !num(v.created, 8640000000000000) ||
        !num(v.at, 8640000000000000) ||
        !text(v.answer, v.kind === 'mystery' ? 900 : 0) ||
        (v.ref && refs.has(v.ref)) ||
        (shared && !playerKind(v.kind) && v.editor !== 'dm')
      )
        return false;
      ids.add(v.id);
      if (v.ref) refs.add(v.ref);
    }
    if (d.rows.some((v) => v.links.some((n) => !ids.has(n)))) return false;
    return (
      new TextEncoder().encode(
        JSON.stringify(d.rows.map((v) => [v.title, v.text, v.place, v.answer])),
      ).length <= 98304
    );
  }
  function command(c, master = false) {
    if (c?.type !== 'clue' || !num(c.rev) || !num(c.id, c.rev) || (!c.id && c.rev)) return false;
    const base = ['type', 'op', 'id', 'rev'];
    if (c.op === 'remove') return c.id > 0 && fields(c, ...base);
    if (c.op === 'solve')
      return master && c.id > 0 && fields(c, ...base, 'answer') && text(c.answer, 900);
    return (
      c.op === 'write' &&
      fields(c, ...base, ...keys) &&
      content(c) &&
      (master || playerKind(c.kind))
    );
  }
  const canEdit = (v, by, local = false) =>
    by === 'dm' || local || (v.by === by && playerKind(v.kind));
  function change(previous, by, c, local = false) {
    const before = previous ?? fresh(),
      master = by === 'dm' || local;
    if (!actor(by) || !valid(before, !local) || !command(c, master)) return { error: 'clueInput' };
    const next = JSON.parse(JSON.stringify(before)),
      rev = ++next.seq,
      at = Date.now(),
      old = find(next, c.id);
    if (c.id && !old) return { error: 'clueGone' };
    if (old && !canEdit(old, by, local)) return { error: 'clueAccess' };
    if (old && old.rev !== c.rev) return { error: 'clueStale' };
    if (c.op === 'remove') {
      next.rows = next.rows.filter((v) => v !== old);
      for (const v of next.rows)
        if (v.links.includes(c.id)) {
          // Removing a cross-reference must not change authorship or endorse a theory.
          v.links = v.links.filter((id) => id !== c.id);
          v.rev = rev;
        }
    } else if (c.op === 'solve') {
      if (old.kind !== 'mystery') return { error: 'clueInput' };
      Object.assign(old, { answer: c.answer, editor: by, at, rev });
    } else {
      if (
        old &&
        (old.ref !== c.ref ||
          (c.kind !== old.kind &&
            !(playerKind(old.kind) && (playerKind(c.kind) || c.kind === 'clue'))))
      )
        return { error: 'clueInput' };
      if (c.links.some((n) => !find(next, n))) return { error: 'clueLink' };
      if (
        next.rows.some(
          (v) =>
            v !== old &&
            ((v.ref && v.ref === c.ref) ||
              (v.kind === c.kind &&
                normalize(v.title) === normalize(c.title) &&
                normalize(v.place) === normalize(c.place) &&
                normalize(v.text) === normalize(c.text))),
        )
      )
        return { error: 'clueSame' };
      const row = old ?? { id: rev, by, created: at, answer: '' };
      for (const k of keys) row[k] = k === 'links' ? [...c.links] : c[k];
      Object.assign(row, { rev, editor: by, at });
      if (!old) next.rows.unshift(row);
    }
    return valid(next, !local) ? { next } : { error: 'clueLimit' };
  }
  // Stable public IDs are enough to navigate. The mapping back to the book
  // (including which puzzle a hint belongs to) never goes to a player.
  const visible = (d) =>
    d ? { seq: d.seq, rows: d.rows.map((row) => ({ ...row, ref: '' })) } : fresh();
  Object.assign(globalThis, {
    ClueRules: {
      fresh,
      heroes,
      normalize,
      kinds,
      errors,
      find,
      related,
      canEdit,
      playerKind,
      valid,
      command,
      change,
      visible,
    },
  });
})();
