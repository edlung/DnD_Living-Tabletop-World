// The personal health file stays independent of a connected seat. Store the
// legacy HP number and its journal in one rollback plan, including on restore.
(() => {
  const { storageKey, exclusive, read } = window.AtTable;
  const rules = window.LifeRules,
    shelf = window.SheetInventory,
    key = 'sheetLife';
  const shared = !!window.TableLAN;
  const last = new Map(),
    draft = new Map(),
    sending = new Set();
  const hpKey = (id) => 'hp-' + id;
  function snapshot() {
    const raw = localStorage.getItem(storageKey(key));
    if (raw === null) return null;
    const data = JSON.parse(raw);
    if (!rules.valid(data)) throw new Error(key);
    return data;
  }
  const extension = {
    key,
    version: 9,
    snapshot,
    valid: (d, base) =>
      rules.valid(d) &&
      Object.entries(d).every(([id, row]) => base.party.find((v) => v.hero === id)?.hp === row.hp),
    entry: (d) => window.TableBackup.entry(key, d),
    describe: () => 'Здоровье и состояния',
  };
  function saved(id) {
    const n = read(hpKey(id));
    return window.TableData.health(n, rules.maximum[id] + 23) ? n : rules.maximum[id];
  }
  function local(id) {
    try {
      const d = snapshot()?.[id];
      if (d && d.hp !== saved(id)) return null;
      if (!d && saved(id) > rules.maximum[id]) return null;
      return d ?? rules.initial(id, saved(id));
    } catch {
      return null;
    }
  }
  function current(id) {
    if (shared) return shelf.current(id)?.life ?? null;
    const d = local(id);
    if (!d || !draft.has(id)) return d;
    const hp = Math.max(0, Math.min(rules.limit(id, d), d.hp + draft.get(id)));
    return { ...d, hp };
  }
  const ready = (id) => !sending.has(id) && (shared ? shelf.ready(id) : !draft.has(id));
  const canUndo = (id, d) =>
    rules.undoable(d, false) && (shared || last.get(id) === JSON.stringify(d.log[0]));
  async function save(id, c, { retry, step }) {
    let error = 'localLife';
    await exclusive(() => {
      const before = local(id);
      if (!before || (!retry && draft.has(id))) return;
      // Quick local steps add up under the same lock, even before the other
      // tab's storage event. Previews, undo and LAN commands keep their revision.
      let command = step ? { ...c, version: before.version } : c;
      if (retry) {
        const delta = draft.get(id);
        if (!delta) return;
        if (before.temp) {
          error = 'lifeChanged';
          return;
        }
        command = {
          type: 'life',
          op: delta > 0 ? 'heal' : 'damage',
          amount: Math.abs(delta),
          version: before.version,
        };
      }
      const result = rules.change(before, id, command, false);
      if (result.error) {
        error = result.error;
        if (retry && error === 'noChange') {
          draft.delete(id);
          error = null;
        }
        return;
      }
      const next = result.next;
      const point = window.TableVault.before('Здоровье и состояния');
      try {
        const data = { ...snapshot(), [id]: next };
        window.TableBackup.apply([
          window.TableBackup.entry(hpKey(id), next.hp),
          extension.entry(data),
        ]);
      } catch {
        if (!retry && !before.temp && ['damage', 'heal'].includes(c.op)) {
          draft.set(id, next.hp - before.hp);
          error = null;
        }
        return;
      }
      draft.delete(id);
      last.set(id, JSON.stringify(next.log[0]));
      point?.();
      error = null;
    });
    return error;
  }
  async function send(id, c, options = {}) {
    if (sending.has(id)) return 'busy';
    if (!options.retry && !ready(id)) return 'offline';
    // Local +/- presses can queue behind each other. A submitted form or
    // network command must finish before accepting another confirmation.
    const lock = shared || !options.step;
    if (lock) {
      sending.add(id);
      window.SheetHealth.refresh();
    }
    try {
      return await (shared ? shelf.send(id, c) : save(id, c, options));
    } finally {
      if (lock) sending.delete(id);
      window.SheetHealth.refresh();
    }
  }
  function hint(id) {
    if (!shared) return 'На этом устройстве · Лист ведётся отдельно.';
    if (!shelf.connected()) return 'Нет связи. После подключения сверьте журнал.';
    if (!shelf.current(id)) return 'Выберите героя за столом.';
    return 'Мастер и вы видите одни и те же записи.';
  }
  window.LifeSheet = {
    current,
    ready,
    send,
    hint,
    canUndo,
    shared,
    saved,
    local,
    extension,
    draft,
    sending,
  };
})();
