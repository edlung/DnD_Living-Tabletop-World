// The browser holding the book is the authority for this local encounter.
(() => {
  const A = window.ActionRules,
    L = window.ActionLedger,
    book = window.BookInventory;
  let desk;
  const seats = new Map();
  const here = () => desk?.panel.open && desk.root?.isConnected;
  const actors = () => window.Lighthouse.fights[desk.id].actors;
  const find = (by) => actors().findIndex((a) => a.id === by);
  const random = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
      x.toString(16).padStart(2, '0'),
    ).join('');
  const dismissArea = () => {
    window.AreaBook.focus(null);
    window.CharmBook.focus(null);
  };
  function focus(panel, id, f, live, refresh, update) {
    if (
      !id ||
      !here() ||
      desk.id !== id ||
      desk.live !== live ||
      desk.f.turn !== f.turn ||
      desk.f.round !== f.round
    )
      seats.clear();
    if (id) panel.addEventListener('close', dismissArea, { once: true });
    window.AreaBook.focus(id, f, live);
    window.CharmBook.focus(id, f, live);
    desk = id
      ? { panel, id, f, live, refresh, update, root: panel.querySelector('[data-act-desk]') }
      : null;
    render();
  }
  function state(who, data = book.state(), seat = false) {
    if (!here() || who < 0 || !data) return null;
    const { id, f } = desk;
    const budget = L.info(id, f, who, data);
    const tactics = window.TacticBook.view(id, f, who, budget, data);
    const grip = window.GripBook.view(id, f, who, budget, data);
    const spells = window.SpellBook.view(id, f, who, data);
    const area = window.AreaBook.view(desk, who, budget, data, spells, seat);
    return {
      round: f.round,
      ...(area ? { area } : {}),
      charms: window.CharmBook.view(desk, who, budget, data, spells, seat),
      turn: f.turn,
      who,
      budget,
      tactics,
      grip,
      ...(spells ? { spells } : {}),
    };
  }
  function personal(by, data) {
    if (!here() || !desk.live || !window.TableLAN?.onField?.(by)) {
      seats.delete(by);
      return null;
    }
    const current = state(find(by), data, true);
    if (!current) return null;
    // A rejected choice leaves the sheet's offer usable. A committed
    // request gets a fresh token even when both dice repeat.
    const record = data ?? book.state();
    const stamp = JSON.stringify([
      current,
      record?.bags[by].last,
      // Only an active caster can choose a target. An unrelated health
      // update must not cancel a reaction on another combatant's turn.
      current.spells &&
        current.budget.active &&
        window.PowerRules.keys.map((k) => record?.life?.[k]?.version),
    ]);
    if (seats.get(by)?.stamp !== stamp) seats.set(by, { stamp, token: random() });
    return { ...current, token: seats.get(by).token };
  }
  function packet() {
    if (!here() || !desk.live) {
      seats.clear();
      return null;
    }
    const data = book.state();
    const out = {};
    for (const by of window.TradeRules.seats) {
      const view = personal(by, data);
      if (view) out[by] = view;
    }
    return Object.keys(out).length ? out : null;
  }
  function render() {
    if (!here()) return;
    const s = state(desk.f.turn);
    if (s) {
      const saved = L.snapshot();
      const held = actors().flatMap((a, i) =>
        i !== s.turn && window.TacticRules.held(L.info(desk.id, desk.f, i, book.state(), saved))
          ? ['№' + (i + 1)]
          : [],
      );
      if (held.length) s.reminder = 'Подготовлено · ' + held.join(', ');
      window.ActionView.strip(desk.root, s, () => open());
    }
    window.ActionView.refresh();
  }
  function updated() {
    window.dispatchEvent(new Event('inventory-change'));
    window.TableLAN?.refresh();
  }
  function commit(change, inventory) {
    if (change.error) return change.error;
    if (inventory && !book.extension.valid(inventory)) return 'invalid';
    const plan = change.entry ? [change.entry] : [];
    if (inventory) plan.push(book.extension.entry(inventory));
    if (!plan.length) return 'actStale';
    try {
      const done = window.TableVault.before('Действия в бою');
      window.TableBackup.apply(plan);
      done?.();
    } catch {
      return 'actSave';
    }
    if (inventory) {
      book.changed();
      window.TableLAN?.refresh();
    } else updated();
    return null;
  }
  function manual(who, key, undo, s) {
    if (!here() || !s || JSON.stringify(s) !== JSON.stringify(state(who))) return 'actStale';
    if (
      !A.manual.includes(key) &&
      !(undo && ['attack', 'opportunity'].includes(key) && !window.StrikeBook.pending())
    )
      return 'actLinked';
    seats.delete(actors()[who].id);
    return commit(L.edit(desk.id, desk.f, who, key, { undo }));
  }
  function open(gripTarget, spell) {
    if (!here()) return;
    const context = desk;
    const same = () =>
      here() &&
      desk.id === context.id &&
      desk.panel === context.panel &&
      desk.live === context.live;
    window.ActionView.open({
      start: spell ? find('asya') : desk.f.turn,
      spell,
      gripTarget,
      names: actors().map((a) => a.name),
      read: (i) => (same() ? state(i) : null),
      edit: manual,
      tactic: async (who, choice, s) => {
        let error = 'actStale';
        await window.AtTable.exclusive(() => {
          const data = book.state();
          if (!same() || !data || JSON.stringify(state(who, data)) !== JSON.stringify(s)) return;
          error = window.TacticBook.apply(desk, who, choice, s, data, null, commit);
        });
        return error;
      },
    });
  }
  function request(data, by, c, ticket) {
    if (
      !A.command(c) ||
      !ticket ||
      !/^[a-f0-9]{32}$/.test(ticket) ||
      !window.TradeRules.seats.includes(by)
    )
      return 'invalid';
    if (data.bags[by].last === ticket) return null;
    const offer = personal(by, data);
    if (!offer || offer.token !== c.token) return 'actStale';
    if (c.op === 'power') return applyPower(data, by, c.change, ticket, true);
    const receipt = {
      ...data,
      seq: data.seq + 1,
      bags: { ...data.bags, [by]: { ...data.bags[by], last: ticket } },
    };
    if (c.op === 'tactic')
      return window.TacticBook.apply(desk, offer.who, c.choice, offer, data, receipt, commit);
    const change = L.edit(desk.id, desk.f, offer.who, c.key, { undo: c.op === 'undo', data });
    return commit(change, receipt);
  }
  function applyPower(data, by, c, ticket, authorized = false) {
    const result = window.TradeRules.change(data, by, c, ticket);
    if (result.error) return result.error;
    if (result.next === data) return null;
    const rank = data.powers?.[by]?.rank;
    const key = c.op === 'use' ? A.power(by, c.index, c.spell, rank) : null;
    // During a fight a counter-only request must not bypass targeting, even behind the screen.
    if (key && window.SpellRules.usesSlot(key) && here()) return 'spellTurn';
    const active = here() && (!ticket || desk.live);
    if (ticket && active && !authorized && key) return 'actStale';
    let change = {};
    if (c.op === 'undo') change = L.undoPower(by, c.version, rank);
    else if (key && active) {
      const who = find(by);
      if (who < 0) return 'actStale';
      change = L.edit(desk.id, desk.f, who, key, { data, ref: c.version + 1 });
    }
    return commit(change, result.next);
  }
  function power(by) {
    return here() ? state(find(by)) : null;
  }
  function refresh() {
    if (here()) desk.refresh();
  }
  window.addEventListener('inventory-change', refresh);
  window.addEventListener('strike-change', refresh);
  window.ActionBook = { focus, open, packet, request, applyPower, power, render };
})();
