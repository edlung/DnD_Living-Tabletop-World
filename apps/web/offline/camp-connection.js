// Shared seats always wait for the book's receipt. The independent file
// commits its journal, satchel and counters with one rollback plan.
(() => {
  const { storageKey, exclusive } = window.AtTable;
  const book = window.BookInventory,
    r = window.CampRules,
    port = window.NotebookSheet;
  const selected = () => document.querySelector('[data-open-quests]')?.dataset.openQuests;
  function standaloneBag(id) {
    const raw = localStorage.getItem(storageKey('kit-' + id));
    const bag = raw === null ? window.Satchel.initial(id) : JSON.parse(raw);
    if (!window.Satchel.valid(bag)) throw new Error('kit');
    return { ...bag, version: 0 };
  }
  function readLocal(id) {
    try {
      const d = window.QuestSheet.read(id);
      if (!d) return null;
      return {
        d,
        data: window.SheetPowers.extension.snapshot() ?? window.PowerRules.fresh(),
        bags: { [id]: standaloneBag(id) },
      };
    } catch {
      return null;
    }
  }
  async function store(id, c, previous) {
    let error = 'localSave';
    await exclusive(() => {
      if (!port.standalone() || selected() !== id) return;
      const state = readLocal(id);
      if (!state) return;
      const { d, data, bags } = state,
        bag = bags[id];
      if (
        c.op === 'pack' &&
        JSON.stringify(bag.items) !== JSON.stringify(previous.bags[id].items)
      ) {
        error = 'campChanged';
        return;
      }
      const result = r.change(d, id, c, { data, bag, bagOwner: id, local: true });
      if (result.error) {
        error = result.error;
        return;
      }
      if (!window.QuestSheet.extension.valid(result.next)) return;
      const { apply, entry } = window.TableBackup;
      const updates = [entry('sheetAdventure', result.next)];
      if (result.powers) updates.push(entry('sheetPowers', result.powers));
      if (result.items) updates.push(entry('kit-' + id, { items: result.items, notes: bag.notes }));
      const done = window.TableVault.before('Привалы и ночлег');
      try {
        apply(updates);
      } catch (e) {
        if (e.message === 'rollback') error = 'campRollback';
        return;
      }
      done?.();
      error = null;
    });
    if (!error) window.dispatchEvent(new Event('inventory-change'));
    return error;
  }
  function connect() {
    if (book)
      return {
        manage: true,
        ready: () => true,
        read() {
          const state = book.state();
          return state
            ? {
                d: state.adventure ?? window.QuestRules.fresh(),
                data: state.powers ?? window.PowerRules.fresh(),
                bags: state.bags,
              }
            : null;
        },
        async send(c, previous, id) {
          const error = await book.commit(id ?? r.ids[0], c);
          if (!error) window.TableLAN?.refresh();
          return error;
        },
      };
    const id = selected(),
      local = port.standalone(),
      linked = !local && !window.TableLAN;
    const matches = () => !!id && id === selected() && local === port.standalone();
    return {
      id,
      manage: local,
      local,
      linked,
      disconnected: () => !local && !linked && !window.SheetInventory.connected(),
      ready: () => matches() && (local || port.ready(id)),
      read() {
        if (!matches()) return null;
        if (local) return readLocal(id);
        const d = port.adventure(id);
        if (!d) return null;
        if (linked) return { d, bags: {} };
        const stock = window.SheetInventory.current(id);
        if (!stock) return null;
        return {
          d,
          data: { [id]: stock.powers },
          bags: { [id]: { items: stock.items, version: stock.version } },
        };
      },
      send: (c, previous) => (local ? store(id, c, previous) : port.send(id, c)),
    };
  }
  window.CampConnection = { connect, book: !!book };
})();
