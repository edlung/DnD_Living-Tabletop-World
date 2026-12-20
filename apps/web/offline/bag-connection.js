// The book alone can spend from a remote bag. In a standalone file the
// feature record, kit and optional purse must be committed or rolled back together.
(() => {
  const { storageKey, exclusive } = window.AtTable;
  const book = window.BookInventory,
    port = window.NotebookSheet,
    seat = window.SheetInventory;
  const selected = () => document.querySelector('[data-open-quests]')?.dataset.openQuests;
  const changed = () => window.dispatchEvent(new Event('inventory-change'));
  function read(key, fallback) {
    const raw = localStorage.getItem(storageKey(key));
    return raw === null ? fallback : JSON.parse(raw);
  }
  const keys = ['purse', ...window.TradeRules.seats.map((id) => 'kit-' + id)];
  if (!book)
    window.addEventListener('storage', (e) => {
      if (port.standalone() && keys.some((k) => e.key === storageKey(k))) changed();
    });
  function create({
    prop,
    key,
    label,
    version,
    r,
    valid,
    describe,
    mutates,
    rollback,
    wallet = false,
    revision = (data) => data.seq,
  }) {
    keys.push(key);
    const extension = {
      key,
      version,
      valid,
      describe,
      snapshot() {
        const d = read(key, null);
        if (d !== null && !valid(d)) throw new Error(key);
        return d;
      },
      entry: (value) => window.TableBackup.entry(key, value),
    };
    function local(id) {
      const data = extension.snapshot() ?? r.fresh();
      const bag = read('kit-' + id, window.Satchel.initial(id));
      const purse = wallet ? read('purse', window.TableExchange.blank()) : undefined;
      if (!window.Satchel.valid(bag) || (wallet && !window.TableExchange.extension.valid(purse)))
        throw new Error('kit');
      return { [prop]: data, purse, bag: { ...bag, version: revision(data, id) } };
    }
    async function save(id, c, before) {
      let error = 'localSave';
      await exclusive(() => {
        try {
          if (!port.standalone() || selected() !== id) return;
          const { [prop]: data, bag, purse } = local(id),
            deal = mutates(c);
          if (deal && JSON.stringify(bag.items) !== JSON.stringify(before.bag.items)) {
            error = 'conflict';
            return;
          }
          const next = { [prop]: data, seq: data.seq + 1, bags: { [id]: bag }, purse };
          const problem = r.apply(next, id, c, true);
          if (problem) {
            error = problem;
            return;
          }
          if (!valid(data)) return;
          const entries = [extension.entry(data)];
          if (deal) {
            const kit = { items: bag.items, notes: bag.notes };
            if (!window.Satchel.valid(kit)) return;
            entries.push(window.TableBackup.entry('kit-' + id, kit));
            if (wallet) {
              if (!window.TableExchange.extension.valid(purse)) return;
              entries.push(window.TableExchange.extension.entry(purse));
            }
          }
          const point = window.TableVault.before(label);
          window.TableBackup.apply(entries);
          error = null;
          point?.();
        } catch (e) {
          if (e.message === 'rollback') error = rollback;
        }
      });
      if (!error) changed();
      return error;
    }
    function connect() {
      if (book)
        return {
          manage: true,
          book: true,
          id: document.querySelector('[data-bag][aria-pressed=true]')?.dataset.bag ?? r.ids[0],
          ready: () => true,
          read(id) {
            const data = book.state();
            return data
              ? { [prop]: data[prop] ?? r.fresh(), bag: data.bags[id], purse: data.purse }
              : null;
          },
          async send(id, c) {
            const error = await book.commit(id, c);
            if (!error) window.TableLAN?.refresh();
            return error;
          },
        };
      const id = selected(),
        solo = port.standalone(),
        linked = !solo && !window.TableLAN;
      const same = () => !!id && id === selected() && solo === port.standalone();
      return {
        manage: solo,
        local: solo,
        linked,
        id,
        ready: () => same() && (solo || port.ready(id)),
        lost: () => window.TableLAN && !seat.connected(),
        read() {
          if (!same()) return null;
          if (linked) {
            const d = port[prop]?.();
            return d ? { [prop]: d } : null;
          }
          if (solo) {
            try {
              return local(id);
            } catch {
              return null;
            }
          }
          const data = seat.current(id);
          return data
            ? {
                [prop]: data[prop] ?? r.fresh(),
                bag: { items: data.items, version: data.version },
                purse: data.purse,
              }
            : null;
        },
        send: (by, c, before) =>
          !same() || by !== id || linked
            ? 'offline'
            : solo
              ? save(id, c, before)
              : seat.send(id, c),
      };
    }
    return { connect, extension };
  }
  window.BagConnection = { create };
})();
