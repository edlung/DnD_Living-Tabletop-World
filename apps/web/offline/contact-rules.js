// Shared record of what was said at the table. No cast list, private motives
// or story state in the sheet or the relay. The writer assigns IDs and authors.
(() => {
  const { heroes, normalize } = globalThis.QuestRules;
  const tones = {
    neutral: 'Знакомы',
    trust: 'Доверяет',
    wary: 'Ждёт объяснения',
    ally: 'На нашей стороне',
    hostile: 'Враждует',
  };
  const states = { open: 'В силе', done: 'Выполнено', void: 'Отменено' };
  const errors = {
    contactInput: 'Проверьте поля записи.',
    contactMissing: 'Запись удалена. Сверьте список знакомых.',
    contactStale: 'Запись уже изменили. Сверьте новую версию перед исправлением.',
    contactName: 'Такой знакомый уже есть. Откройте его карточку или уточните имя.',
    contactSame: 'Такая запись уже есть.',
    contactAccess: 'Менять запись может её автор или мастер.',
    contactLimit: 'Список заполнен. Скачайте копию и сократите записи.',
    localSave: 'Не удалось сохранить запись на устройстве.',
  };
  const fields = (v, ...keys) =>
    !!v &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    Object.keys(v).length === keys.length &&
    keys.every((k) => Object.hasOwn(v, k));
  const num = (n, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n >= 0 && n <= max;
  const date = (n) => num(n, 8640000000000000);
  const actor = (k) => k === 'dm' || heroes.includes(k);
  const one = (x, d) => typeof x === 'string' && Object.hasOwn(d, x);
  const text = (s, n, required = false) =>
    typeof s === 'string' &&
    s.length <= n &&
    s === s.trim() &&
    (!required || s.length > 0) &&
    !/[\r\t]/.test(s);
  const line = (s, n, required = false) => text(s, n, required) && !s.includes('\n');
  const attitude = (v) => one(v.tone, tones) && text(v.why, 240);
  const content = {
    person: ['source', 'name', 'about', 'place', 'tone', 'why'],
    visit: ['person', 'place', 'text'],
    deal: ['person', 'side', 'hero', 'text', 'due'],
  };
  function input(v) {
    if (v.op === 'person')
      return (
        line(v.name, 80, true) &&
        line(v.place, 100) &&
        text(v.about, 320) &&
        attitude(v) &&
        typeof v.source === 'string' &&
        (v.source === '' || /^[a-z][a-z0-9-]{0,30}$/.test(v.source))
      );
    if (!num(v.person) || !v.person || !text(v.text, 500, true)) return false;
    return v.op === 'visit'
      ? line(v.place, 100)
      : v.op === 'deal' &&
          ['us', 'them'].includes(v.side) &&
          (v.hero === '' || heroes.includes(v.hero)) &&
          line(v.due, 100);
  }
  function command(c, host = false) {
    if (c?.type !== 'contact' || !num(c.rev) || !num(c.id, c.rev) || (!c.id && c.rev)) return false;
    const keys = ['type', 'op', 'id', 'rev'];
    if (c.op === 'remove') return c.id > 0 && fields(c, ...keys);
    if (c.op === 'status') return c.id > 0 && fields(c, ...keys, 'state') && one(c.state, states);
    return (
      one(c.op, content) &&
      (host || c.op !== 'person') &&
      fields(c, ...keys, ...content[c.op]) &&
      input(c)
    );
  }
  const fresh = () => ({ seq: 0, people: [], entries: [] });
  const find = (d, id) => d.people.find((p) => p.id === id) ?? d.entries.find((n) => n.id === id);
  const pending = (d, id) =>
    d.entries.filter((n) => n.state === 'open' && (!id || id === n.person));
  const touch = (d, p) =>
    d.entries.reduce((max, n) => (n.person === p.id ? Math.max(max, n.rev) : max), p.rev);
  const meta = ['op', 'id', 'rev', 'by', 'created', 'editor', 'at'];
  const stamp = (v, seq) =>
    num(v.rev, seq) &&
    num(v.id, v.rev) &&
    v.id > 0 &&
    actor(v.by) &&
    actor(v.editor) &&
    date(v.at) &&
    date(v.created);
  function valid(d) {
    if (
      !fields(d, 'seq', 'people', 'entries') ||
      !num(d.seq) ||
      !Array.isArray(d.people) ||
      !Array.isArray(d.entries) ||
      d.people.length > 32 ||
      d.entries.length > 160
    )
      return false;
    const ids = new Set(),
      names = new Set(),
      sources = new Set();
    for (const p of d.people) {
      if (
        !fields(p, ...meta, ...content.person, 'past') ||
        p.op !== 'person' ||
        !stamp(p, d.seq) ||
        !input(p) ||
        ids.has(p.id) ||
        names.has(normalize(p.name)) ||
        (p.source && sources.has(p.source)) ||
        !Array.isArray(p.past) ||
        p.past.length > 12 ||
        !p.past.every(
          (a) => fields(a, 'tone', 'why', 'at', 'by') && attitude(a) && date(a.at) && actor(a.by),
        )
      )
        return false;
      ids.add(p.id);
      names.add(normalize(p.name));
      if (p.source) sources.add(p.source);
    }
    const all = new Set(ids);
    for (const n of d.entries) {
      if (
        !['visit', 'deal'].includes(n?.op) ||
        !fields(n, ...meta, ...content[n.op], ...(n.op === 'deal' ? ['state'] : [])) ||
        !stamp(n, d.seq) ||
        !input(n) ||
        !ids.has(n.person) ||
        n.person >= n.id ||
        all.has(n.id) ||
        (n.op === 'deal' && !one(n.state, states))
      )
        return false;
      all.add(n.id);
    }
    // Count the editable portion only. Even a full notebook can close promises.
    const words = [...d.people, ...d.entries].map((v) => [
      ...content[v.op].map((k) => v[k]),
      v.past,
    ]);
    return new TextEncoder().encode(JSON.stringify(words)).length <= 98304;
  }
  const duplicate = (d, old, c) =>
    d.entries.some(
      (n) =>
        n !== old &&
        n.state === 'open' &&
        n.person === c.person &&
        n.side === c.side &&
        n.hero === c.hero &&
        normalize(n.text) === normalize(c.text) &&
        normalize(n.due) === normalize(c.due),
    );
  const canEdit = (v, by, manage = false) =>
    manage || by === 'dm' || (v.op !== 'person' && v.by === by);
  function change(previous, by, c, local = false) {
    const d = previous ?? fresh(),
      manage = by === 'dm' || local;
    if (!valid(d) || !actor(by) || !command(c, manage)) return { error: 'contactInput' };
    const next = JSON.parse(JSON.stringify(d));
    const old = find(next, c.id),
      rev = ++next.seq,
      at = Date.now();
    if (c.id && !old) return { error: 'contactMissing' };
    if (old) {
      if ((c.op !== 'status' || c.state === 'void') && !canEdit(old, by, manage))
        return { error: 'contactAccess' };
      if (c.rev !== (c.op === 'remove' && old.op === 'person' ? touch(next, old) : old.rev))
        return { error: 'contactStale' };
    }
    if (c.op === 'remove') {
      next.people = next.people.filter((p) => p.id !== c.id);
      next.entries = next.entries.filter((n) => n.id !== c.id && n.person !== c.id);
    } else if (c.op === 'status') {
      if (old.op !== 'deal') return { error: 'contactInput' };
      if (c.state === 'open' && duplicate(next, old, old)) return { error: 'contactSame' };
      Object.assign(old, { state: c.state, rev, editor: by, at });
    } else {
      if (old && (old.op !== c.op || old.person !== c.person || old.source !== c.source))
        return { error: 'contactInput' };
      if (c.op === 'person') {
        if (
          next.people.some(
            (p) =>
              p !== old &&
              (normalize(p.name) === normalize(c.name) || (p.source && p.source === c.source)),
          )
        )
          return { error: 'contactName' };
      } else {
        if (!next.people.some((p) => p.id === c.person)) return { error: 'contactMissing' };
        if (c.op === 'deal' && (!old || old.state === 'open') && duplicate(next, old, c))
          return { error: 'contactSame' };
      }
      const item = old ?? { op: c.op, id: rev, created: at, by };
      if (!old) {
        if (c.op === 'person') {
          item.past = [];
          next.people.unshift(item);
        } else {
          if (c.op === 'deal') item.state = 'open';
          next.entries.unshift(item);
        }
      } else if (c.op === 'person' && (item.tone !== c.tone || item.why !== c.why)) {
        item.past = [
          { tone: item.tone, why: item.why, by: item.editor, at: item.at },
          ...item.past,
        ].slice(0, 12);
      }
      Object.assign(item, { editor: by, rev, at });
      for (const k of content[c.op]) item[k] = c[k];
    }
    return valid(next) ? { next } : { error: 'contactLimit' };
  }
  Object.assign(globalThis, {
    ContactRules: {
      fresh,
      heroes,
      normalize,
      valid,
      find,
      canEdit,
      command,
      change,
      pending,
      touch,
      content,
      tones,
      states,
      errors,
    },
  });
})();
