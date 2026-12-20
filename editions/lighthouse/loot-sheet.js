// Only an independent file settles locally. The linked notebook receives
// receipts, while a LAN seat also gets its own bag and progression.
(() => {
  const { exclusive, storageKey } = window.AtTable;
  const r = window.LootRules,
    port = window.NotebookSheet;
  const selected = () => document.querySelector('[data-open-quests]')?.dataset.openQuests;
  function read(key, fallback) {
    const raw = localStorage.getItem(storageKey(key));
    return raw === null ? fallback : JSON.parse(raw);
  }
  function ledger(id, offer) {
    const state = { bags: {} };
    if (offer.items.length)
      for (const k of r.ids) {
        const bag = read('kit-' + k, window.Satchel.initial(k));
        if (!window.Satchel.valid(bag)) throw new Error('kit');
        state.bags[k] = bag;
      }
    if (offer.coins) {
      state.purse = read('purse', window.TableExchange.blank());
      if (!window.TableExchange.extension.valid(state.purse)) throw new Error('purse');
    }
    if (offer.xp) Object.assign(state, window.SheetGrowth.local(id));
    return state;
  }
  async function save(id, c) {
    let error = 'localSave';
    await exclusive(() => {
      try {
        if (!port.standalone() || selected() !== id) return;
        const ext = window.QuestSheet.extension,
          purse = window.TableExchange.extension;
        const adventure = ext.snapshot() ?? window.QuestRules.fresh();
        const offer = c.op === 'award' && adventure.loot?.live?.offer;
        const state = { adventure, ...(offer ? ledger(id, offer) : {}) };
        const problem = r.apply(state, id, c, true);
        if (problem) {
          error = problem;
          return;
        }
        if (!ext.valid(state.adventure)) return;
        const updates = [ext.entry(state.adventure)];
        for (const k of r.ids) {
          const bag = state.bags?.[k];
          if (!bag || !c.shares.some((row) => row[r.ids.indexOf(k)])) continue;
          const value = { items: bag.items, notes: bag.notes };
          if (!window.Satchel.valid(value)) return;
          updates.push(window.TableBackup.entry('kit-' + k, value));
        }
        if (state.purse) {
          if (!purse.valid(state.purse)) return;
          updates.push(purse.entry(state.purse));
        }
        if (state.growth) updates.push(window.SheetGrowth.extension.entry(state.growth));
        const point = window.TableVault.before('Добыча и награды');
        window.TableBackup.apply(updates);
        error = null;
        point?.();
      } catch (e) {
        if (e.message === 'rollback') error = 'lootRollback';
      }
    });
    if (!error) window.dispatchEvent(new Event('inventory-change'));
    return error;
  }
  function connect() {
    const id = selected(),
      local = port.standalone();
    const same = () => id && id === selected() && local === port.standalone();
    return {
      id,
      local,
      manage: local,
      ledger: (offer) => (local && same() ? ledger(id, offer) : null),
      linked: !local && !window.TableLAN,
      read: () => (same() ? window.QuestSheet.read(id) : null),
      ready: () => same() && (local || port.ready(id)),
      lost: () => window.TableLAN && !window.SheetInventory.connected(),
      send: (c) => (local ? save(id, c) : port.send(id, c)),
    };
  }
  window.LootSheet = { connect };
})();
