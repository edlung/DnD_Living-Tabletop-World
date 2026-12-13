// The history entry survives reload but is not cloned into a new player or TV window.
(() => {
  const sets = [];
  function create(kind, accept) {
    const key = window.TableSlots.scope('ltw:offline:work:' + kind);
    let rows = [];
    try {
      const source = history.state?.[key];
      if (Array.isArray(source))
        rows = source.filter((pair) => Array.isArray(pair) && pair.length === 2 && accept(...pair));
    } catch {
      rows = [];
    }
    let timer,
      dirty = false;
    const values = new Map(rows);
    function flush() {
      clearTimeout(timer);
      if (!dirty) return;
      try {
        history.replaceState({ ...history.state, [key]: [...values] }, '');
        dirty = false;
      } catch {
        window.AtTable.tell('Черновик пока только в памяти. Сохраните запись до перезагрузки.');
      }
    }
    function schedule() {
      dirty = true;
      clearTimeout(timer);
      timer = setTimeout(flush, 350);
    }
    const drafts = {
      get size() {
        return values.size;
      },
      get: (k) => values.get(k),
      has: (k) => values.has(k),
      keys: () => values.keys(),
      set(k, v) {
        values.set(k, v);
        schedule();
      },
      delete(k) {
        if (values.delete(k)) {
          dirty = true;
          flush();
        }
      },
    };
    sets.push({ flush, unsaved: () => dirty && values.size });
    return drafts;
  }
  const flush = () => sets.forEach((s) => s.flush());
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush();
  });
  window.addEventListener('beforeunload', (e) => {
    flush();
    if (sets.some((s) => s.unsaved())) {
      e.preventDefault();
      e.returnValue = true;
    }
  });
  window.TableDrafts = { create };
})();
