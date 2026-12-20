// Only the independent sheet writes this entry. A connected seat always reads the
// book, including while the connection is down. The two stores never auto-merge.
(() => {
  const { storageKey, panel, read, write, exclusive } = window.AtTable;
  const rules = window.PowerRules,
    sheet = window.SheetInventory,
    key = 'sheetPowers';
  const valid = (data) => rules.valid(data) && !data.asya.magic;
  function snapshot() {
    const raw = localStorage.getItem(storageKey(key));
    if (raw === null) return null;
    const data = JSON.parse(raw);
    if (!valid(data)) throw new Error(key);
    return data;
  }
  function local() {
    try {
      return snapshot() ?? rules.fresh();
    } catch {
      return null;
    }
  }
  const extension = {
    key,
    version: 8,
    valid,
    snapshot,
    entry: (value) => window.TableBackup.entry(key, value),
    describe: () => 'Способности героев',
  };
  async function save(id, command) {
    let error = 'localSave';
    await exclusive(() => {
      const data = local();
      if (!data) return;
      const result = rules.change(data, id, command, true);
      if (result.error) error = result.error;
      else if (write(key, result.next)) error = null;
    });
    return error;
  }
  function open(id) {
    const shared = !!window.TableLAN;
    const dialog = panel('Способности и отдых', '<div data-power-sheet></div>');
    dialog.scrollTop = 0;
    window.PowerView.mount(dialog.querySelector('[data-power-sheet]'), id, {
      shared,
      read: () => {
        if (!shared) return local();
        const data = sheet.current(id)?.powers;
        return data ? { [id]: data } : null;
      },
      ready: () => !shared || sheet.ready(id),
      hint: () => {
        if (!shared) return 'На этом устройстве · Отдых согласуйте с мастером.';
        if (!sheet.connected()) return 'Нет связи. После подключения сверьте остатки.';
        if (!sheet.current(id)) return 'Нет данных книги. Проверьте место за столом.';
        return 'Мастер видит записи и подтверждает отдых.';
      },
      send: shared ? sheet.send : save,
      personal() {
        const bag = read('kit-' + id);
        const privateRows =
          bag?.items
            ?.filter?.((v) => v.kind === 'ability')
            .map((v) => ({
              name: v.name,
              max: Math.max(1, v.count),
              left: v.count,
              rest: 'manual',
            })) ?? [];
        const personal = shared ? local()?.[id] : null;
        const mine = shared
          ? (personal?.rows.filter((_, i) => !rules.builtin(id, i, personal.rank)) ?? [])
          : [];
        return [...privateRows, ...mine];
      },
    });
  }
  window.addEventListener('storage', (event) => {
    if (!window.TableLAN && event.key === storageKey(key))
      window.dispatchEvent(new Event('inventory-change'));
  });
  window.SheetPowers = { extension, open };
})();
