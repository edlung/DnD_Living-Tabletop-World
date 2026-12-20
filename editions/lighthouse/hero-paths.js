// Independent records for one party and one role. The shared sheet has one row per pair.
(() => {
  const { paths, pairs } = window.PathStories;
  const { entry, apply, record, fields } = window.TableBackup;
  const { el, tell, storageKey, exclusive } = window.AtTable;
  const sheet = !!el('hero-card');
  const key = sheet ? 'heroSheet' : 'heroBook';
  const ids = Object.keys(paths);
  const short = (id) => window.LighthouseHeroes[id].name.split(' ')[0];
  const pair = (a, b) => [a, b].sort().join('-');
  const names = (key) => key.split('-').map(short).join(' и ');
  const known = (obj, k) => typeof k === 'string' && Object.hasOwn(obj, k);
  const validScene = (n) =>
    sheet ? n === null : Number.isInteger(n) && n >= 0 && n < window.Lantern.pages.length;
  const label = (n) => (sheet ? '' : window.Lantern.pages[n].page.title);
  const text = (t) => typeof t === 'string' && t.length <= 240;
  const memory = (v) =>
    fields(v, sheet ? ['text'] : ['text', 'scene']) &&
    text(v.text) &&
    v.text.trim() !== '' &&
    (sheet || validScene(v.scene));
  const next = (prev, v) => v === null || (prev !== null && memory(v));
  const each = (obj, ok) => record(obj) && Object.entries(obj).every(([id, row]) => ok(id, row));
  const distinct = (rows) => new Set(rows.map((v) => v.text.trim())).size === rows.length;
  function validHero(id, h) {
    return (
      known(paths, id) &&
      fields(h, ['proofs', 'chosen', 'use', 'gift']) &&
      each(h.proofs, (k, v) => known(paths[id], k) && memory(v)) &&
      Object.keys(h.proofs).length > 0 &&
      distinct(Object.values(h.proofs)) &&
      (h.chosen === null || known(h.proofs, h.chosen)) &&
      next(h.chosen, h.use) &&
      next(h.use, h.gift)
    );
  }
  const validPair = (id, p) =>
    known(pairs, id) &&
    fields(p, ['pact', 'strain', 'kept', 'use']) &&
    memory(p.pact) &&
    next(p.pact, p.strain) &&
    next(p.pact, p.kept) &&
    next(p.kept, p.use) &&
    distinct([p.pact, p.strain, p.kept].filter(Boolean));
  const valid = (d) =>
    fields(d, ['heroes', 'pairs']) &&
    each(d.heroes, validHero) &&
    each(d.pairs, validPair) &&
    Object.keys(d.heroes).length + Object.keys(d.pairs).length > 0;
  const blank = () => ({ heroes: {}, pairs: {} });
  const snapshot = () => JSON.parse(localStorage.getItem(storageKey(key)));
  function current() {
    try {
      const data = snapshot();
      if (valid(data)) return data;
    } catch {
      /* The read-only overview remains usable. */
    }
    return blank();
  }
  function status(h) {
    if (!h) return 'Два пути';
    if (!h.chosen) return 'Пора выбрать путь';
    return h.gift ? 'Опыт передан' : h.use ? 'Приём использован' : 'Приём доступен';
  }
  function summary(id, d = current()) {
    const h = d.heroes[id];
    const ready = Object.entries(d.pairs).some(
      ([key, p]) => key.split('-').includes(id) && p.kept && !p.use,
    );
    return (
      (h?.chosen ? paths[id][h.chosen].title + ' · ' : '') +
      status(h) +
      (ready ? ' · Есть общий ход' : '')
    );
  }
  const together = (kind) => ['pact', 'strain', 'keep', 'duet'].includes(kind);
  const row = (d, id, kind, arg) =>
    (together(kind) ? d.pairs[pair(id, arg)] : d.heroes[id]) ?? null;
  // Check prerequisites both when resuming a draft and inside the write lock.
  function allowed(id, kind, arg, base) {
    if (!ids.includes(id)) return false;
    if (together(kind)) {
      const k = pair(id, arg);
      if (!ids.includes(arg) || id === arg) return false;
      if (kind === 'pact') return base === null;
      if (!validPair(k, base)) return false;
      if (kind === 'strain') return !base.kept && !base.strain;
      return kind === 'keep' ? !base.kept : !!base.kept && !base.use;
    }
    if (base !== null && !validHero(id, base)) return false;
    if (kind === 'earn') return known(paths[id], arg) && !base?.use && !base?.proofs[arg];
    if (kind === 'choose')
      return !!base && known(base.proofs, arg) && !base.use && base.chosen !== arg;
    if (arg !== '' || !base?.chosen) return false;
    return (kind === 'use' && !base.use) || (kind === 'gift' && !!base.use && !base.gift);
  }
  const drafts = window.TableDrafts.create(
    key,
    (id, d) =>
      fields(d, ['kind', 'arg', 'base', 'scene', 'text']) &&
      validScene(d.scene) &&
      text(d.text) &&
      d.kind !== 'choose' &&
      allowed(id, d.kind, d.arg, d.base),
  );
  const pending = () =>
    [...drafts.keys()].map((id) => ({
      label: 'Личный путь · ' + short(id),
      edit: () => window.PathView.open(id),
    }));
  function start(d, id, kind, arg, scene) {
    return { kind, arg, base: row(d, id, kind, arg), scene, text: '' };
  }
  function noteAt(v) {
    return v.text + (sheet ? '' : ' · ' + label(v.scene));
  }
  function edit(d, id, { kind, arg, scene, text }) {
    const v = sheet ? { text: text.trim() } : { text: text.trim(), scene };
    if (together(kind)) {
      const k = pair(id, arg);
      const p = (d.pairs[k] ??= { pact: null, strain: null, kept: null, use: null });
      const field = { pact: 'pact', strain: 'strain', keep: 'kept', duet: 'use' }[kind];
      p[field] = v;
      return;
    }
    const h = (d.heroes[id] ??= { proofs: {}, chosen: null, use: null, gift: null });
    if (kind === 'earn') h.proofs[arg] = v;
    else if (kind === 'choose') h.chosen = arg;
    else h[kind] = v;
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function save(id, work, after) {
    const { base, kind, arg, scene } = work;
    void exclusive(() => {
      let data;
      try {
        data = snapshot();
      } catch {
        return tell('Не удалось прочесть путь. Запись не изменена.');
      }
      if ((data !== null && !valid(data)) || !allowed(id, kind, arg, base) || !validScene(scene))
        return tell('Проверьте данные героя. Запись не изменена.');
      data ??= blank();
      if (!same(row(data, id, kind, arg), base))
        return tell(
          'Запись изменилась в другом окне. Скопируйте свой текст и вернитесь к пути, чтобы сверить его.',
        );
      edit(data, id, work);
      if (!valid(data)) return tell('Опишите отдельный эпизод своими словами.');
      const done = window.TableVault.before(
        together(kind) ? 'Договорённость героев' : 'Личный путь · ' + short(id),
      );
      try {
        apply([entry(key, data)]);
      } catch {
        return tell('Не удалось сохранить. Приём и записи остались без изменений.');
      }
      done?.();
      if (same(drafts.get(id), work)) drafts.delete(id);
      after();
    });
  }
  function describeChanges(extras, put) {
    const d = extras?.[key];
    if (!d) return;
    for (const [id, h] of Object.entries(d.heroes)) {
      const who = short(id) + ' · ';
      for (const [k, v] of Object.entries(h.proofs)) put(who + paths[id][k].title, noteAt(v));
      if (h.chosen) put(who + 'путь', paths[id][h.chosen].title);
      if (h.use) put(who + 'приём', noteAt(h.use));
      if (h.gift) put(who + 'передача опыта', noteAt(h.gift));
    }
    for (const [k, p] of Object.entries(d.pairs)) {
      const who = names(k) + ' · ';
      put(who + 'уговор', noteAt(p.pact));
      if (p.strain) put(who + 'что помешало', noteAt(p.strain));
      if (p.kept) put(who + (p.strain ? 'как исправили' : 'слово сдержано'), noteAt(p.kept));
      if (p.use) put(who + window.PathStories.move(k, p).title, noteAt(p.use));
    }
  }
  const extension = {
    key,
    version: 6,
    snapshot,
    valid,
    entry: (d) => entry(key, d),
    describe: (d) =>
      'Личные истории · ' +
      Object.keys(d.heroes).length +
      ' · Договорённости · ' +
      Object.keys(d.pairs).length,
  };
  window.HeroPaths = {
    ids,
    short,
    pair,
    names,
    sheet,
    label,
    summary,
    status,
    current,
    save,
    start,
    drafts,
    pending,
    extension,
    describeChanges,
  };
})();
