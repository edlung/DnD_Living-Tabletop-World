// Linked sheets use one authenticated MessagePort for the shared notebooks.
// The LAN seat and local file store are mutually exclusive with that channel.
(() => {
  const { panel, write, exclusive, storageKey } = window.AtTable;
  const seat = window.SheetInventory,
    lan = window.TableLAN;
  const linked = () => window.TableWindows.linked;
  let port,
    live,
    permit,
    waiting,
    online = false;
  const changed = () => window.dispatchEvent(new Event('inventory-change'));
  function finish(error) {
    const current = waiting;
    waiting = null;
    if (!current) return;
    clearTimeout(current.timer);
    current.resolve(error);
  }
  function connection(next) {
    if (lan) return;
    const was = online;
    online = next === 'online';
    if (!online) {
      finish('offline');
      permit = null;
    }
    if (next === 'solo') live = null;
    if (was !== online || next === 'solo') changed();
  }
  function receive(p) {
    if (
      lan ||
      !linked() ||
      (p.data !== null &&
        ((p.data?.adventure !== null &&
          (!window.QuestRules.valid(p.data?.adventure) ||
            !!p.data.adventure.road?.guide ||
            p.data.adventure.clock?.events.some((v) => v.private))) ||
          (p.data?.craft !== undefined &&
            p.data.craft !== null &&
            (!window.CraftRules.valid(p.data.craft) || p.data.craft.plans.length)) ||
          (p.data?.market !== undefined &&
            p.data.market !== null &&
            (!window.MarketRules.valid(p.data.market) || p.data.market.asks.length)) ||
          !window.ContactRules.valid(p.data?.contacts) ||
          !window.DecisionRules.valid(p.data?.decisions, true) ||
          !window.ClueRules.valid(p.data?.clues, true)))
    )
      return;
    live = p.data;
    permit = p.permit;
    if (waiting && p.receipt?.ticket === waiting.ticket) finish(p.receipt.error);
    else if (waiting && permit && permit !== waiting.ticket) finish('offline');
    changed();
  }
  function send(by, change) {
    if (lan) return seat.send(by, change);
    if (!online || waiting || !permit) return 'offline';
    const ticket = permit;
    if (!port.send({ type: 'notebook', by, ticket, change })) return 'offline';
    return new Promise((resolve) => {
      waiting = {
        resolve,
        ticket,
        timer: setTimeout(() => {
          finish('offline');
          changed();
        }, 10000),
      };
    });
  }
  const standalone = () => !lan && !linked();

  const ready = (id) => (lan ? seat.ready(id) : !!(online && permit && !waiting));
  function create({ prop, key, version, r, view, title, explain, drafts, summary }) {
    const marker = prop === 'decisions' ? 'data-new-decision' : 'data-new-clue';
    const localDrafts = drafts(key);
    const liveDrafts = drafts((lan ? 'guest' : 'linked') + key.slice(5));
    function snapshot() {
      const raw = localStorage.getItem(storageKey(key));
      if (raw === null) return null;
      const data = JSON.parse(raw);
      if (!r.valid(data)) throw new Error(key);
      return data;
    }
    const extension = {
      key,
      version,
      snapshot,
      valid: (d) => r.valid(d),
      entry: (d) => window.TableBackup.entry(key, d),
      describe: view.describe,
    };
    function read(id) {
      if (lan) return seat.current(id)?.[prop] ?? null;
      if (linked()) return live?.[prop] ?? null;
      try {
        return snapshot() ?? r.fresh();
      } catch {
        return null;
      }
    }
    async function save(id, c) {
      let error = 'localSave';
      await exclusive(() => {
        const d = read(id);
        if (!d) return;
        const result = r.change(d, id, c, true);
        if (result.error) error = result.error;
        else if (write(key, result.next)) error = null;
      });
      if (!error) changed();
      return error;
    }

    function open(id) {
      const dialog = panel(title, '<div data-notebook></div>');
      dialog.scrollTop = 0;
      const local = standalone();
      view.mount(dialog.querySelector('[data-notebook]'), {
        by: id,
        local,
        manage: local,
        drafts: local ? localDrafts : liveDrafts,
        read: () => (local === standalone() ? read(id) : null),
        ready: () => local === standalone() && (local || ready(id)),
        unavailable: local
          ? 'Проверьте сохранение этой партии.'
          : 'Выберите героя и дождитесь связи с книгой.',
        explain: local
          ? 'Записи этой партии на устройстве. Для общей игры войдите по коду мастера.'
          : explain,
        send: (c) => (local ? save(id, c) : send(id, c)),
      });
    }
    function refresh() {
      const attr = 'data-open-' + prop;
      const b = document.querySelector('[' + attr + ']');
      if (!b) return;
      const id = b.getAttribute(attr),
        d = read(id),
        local = standalone();
      b.disabled = !d;
      b.querySelector('small').textContent = !d
        ? local
          ? 'Проверьте копию'
          : 'Ждём связь с книгой'
        : (local ? localDrafts : liveDrafts).has(id)
          ? 'Черновик'
          : summary(d) || (local ? 'На этом устройстве' : 'Для всей команды');
      if (!d) b.removeAttribute(marker);
      b.onclick = () => {
        b.removeAttribute(marker);
        open(id);
      };
    }
    window.addEventListener('inventory-change', refresh);
    window.addEventListener('storage', (e) => {
      if (standalone() && e.key === storageKey(key)) changed();
    });
    document.querySelector('#panel').addEventListener('close', refresh);
    const pending = () =>
      [...localDrafts.keys()].map((id) => ({
        label: title + ' · ' + window.QuestForm.actor(id),
        edit: () => open(id),
      }));
    return { extension, open, refresh, pending };
  }
  window.NotebookSheet = {
    create,
    standalone,
    send,
    ready,
    craft: () => (linked() && live ? (live.craft ?? window.CraftRules.fresh()) : null),
    market: () => (linked() && live ? (live.market ?? window.MarketRules.fresh()) : null),
    adventure: (id) =>
      lan
        ? (seat.current(id)?.adventure ?? null)
        : live
          ? (live.adventure ?? window.QuestRules.fresh())
          : null,
    receive,
    connection,
    link: (p) => {
      port = p;
    },
  };
})();
