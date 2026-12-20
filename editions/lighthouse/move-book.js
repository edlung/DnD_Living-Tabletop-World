// The request is ephemeral. Only a foreground, public book desk offers a
// move to its active hero. The DM must check and confirm the same route.
(() => {
  const M = window.MoveRules,
    R = window.SightRules,
    L = window.MoveLedger;
  let desk, offer;
  const token = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
      n.toString(16).padStart(2, '0'),
    ).join('');
  const open = () => desk?.dialog.open && desk.button.isConnected;
  const stamp = (f, t) =>
    JSON.stringify([f.art, f.pieces, f.ground, f.sight?.cells, f.turn, f.round, t]);
  function label(t, pending) {
    if (!open()) return;
    const title = pending ? 'Путь · ' + window.SightView.cell(pending.to) : 'Переместить';
    if (desk.button.textContent !== title) desk.button.textContent = title;
    desk.button.toggleAttribute('data-walk-review', !!pending);
    desk.button.setAttribute(
      'aria-label',
      pending
        ? 'Проверить маршрут игрока до ' + window.SightView.cell(pending.to)
        : 'Переместить · Осталось ' + M.left(t) + ' фт',
    );
    const line = desk.dialog.querySelector('[data-walk-left]');
    const hint = pending ? 'Запрос · ' + window.SightView.cell(pending.to) : M.left(t) + ' фт';
    if (line && line.textContent !== hint) line.textContent = hint;
  }
  function current(data = window.BookInventory.state()) {
    if (!open() || !data) {
      offer = null;
      return null;
    }
    const { id, f, live } = desk;
    const by = window.Lighthouse.fights[id].actors[f.turn].id;
    const t = L.allowance(id, f, f.turn, data);
    const pause = window.ReachBook.current();
    const mark = stamp(f, t) + (pause ? 'paused' : '');
    if (
      !live ||
      !Object.hasOwn(window.LighthouseHeroes, by) ||
      !window.TableLAN?.onField?.(by) ||
      (!pause && window.StrikeBook.pending()) ||
      window.EncounterHealth.dirty()
    )
      offer = null;
    else if (!offer || offer.mark !== mark || by !== offer.by)
      offer = {
        by,
        mark,
        t,
        token: token(),
        pending: pause ? { to: pause.path.at(-1), paused: true } : null,
        status: '',
      };
    label(t, offer?.pending);
    return offer;
  }
  function focus(dialog, id, f, live) {
    window.ReachBook.focus(id, f, live);
    if (!id || desk?.id !== id || desk?.dialog !== dialog || desk?.live !== live) offer = null;
    desk = id ? { dialog, id, f, live, button: dialog.querySelector('[data-move]') } : null;
    current();
  }
  function packet() {
    const v = current();
    if (!v) return null;
    const { t, by, token, pending, status } = v;
    return {
      [by]: { t, token, pending, status, art: desk.f.art, at: R.index(desk.f.pieces[t.who]) },
    };
  }
  function signal() {
    current();
    window.TableLAN?.refresh();
  }
  function request(data, by, c, ticket) {
    if (!M.command(c) || !ticket) return 'invalid';
    const v = current(data);
    if (!v || by !== v.by || c.token !== v.token) return 'walkStale';
    if (v.pending) return 'walkBusy';
    const { t } = v;
    const path = M.route(M.search(desk.f, t.who, t), c.to);
    if (!path || path.cost > M.left(t, c.dash) || !window.ReachRules.cost(t, c.dash, c.escape))
      return 'walkDenied';
    v.pending = { to: c.to, dash: c.dash, ...(c.escape ? { escape: true } : {}) };
    v.status = 'Ждём решения мастера';
    v.token = token();
    signal();
    window.AtTable.tell(
      'Запрос на движение · ' + desk.f.pieces[t.who].name + ' → ' + window.SightView.cell(c.to),
    );
    return null;
  }
  function reject(v) {
    if (!v || current() !== v) return;
    v.pending = null;
    v.token = token();
    v.status = 'Мастер отклонил путь.';
    signal();
  }
  function resolve(f, id, actor, to, dash, escape, correct, expected, request) {
    if (!open() || desk.f !== f || desk.id !== id || !f.pieces[actor]) return null;
    const hit = window.StrikeBook.pending();
    if (hit?.prepared || hit?.exit) return null;
    const t = L.allowance(id, f, actor);
    if (stamp(f, t) !== stamp(f, expected)) return null;
    if (
      request &&
      (current() !== request ||
        !request.pending ||
        request.pending.to !== to ||
        request.pending.dash !== dash ||
        !!request.pending.escape !== escape ||
        correct ||
        actor !== f.turn)
    )
      return null;
    const grid = M.search(f, actor, t),
      cell = grid[to];
    if (!cell || cell.wall || cell.n !== undefined) return null;
    let path;
    if (!correct) {
      const trip = M.route(grid, to);
      if (
        !trip ||
        actor !== f.turn ||
        trip.cost > M.left(t, dash) ||
        !window.ReachRules.cost(t, dash, escape)
      )
        return null;
      path = trip.path;
    }
    const pieces = f.pieces.map((p, i) => (i === actor ? { ...p, ...R.point(to) } : p));
    return { next: { ...f, pieces }, move: { path } };
  }
  function openEditor(f, id, live, commit, actor = f.turn) {
    const hit = window.StrikeBook.pending();
    if (window.ReachBook.current() || hit?.exit || hit?.prepared) return window.StrikeDesk.open();
    const v = current();
    const review = actor === f.turn && v?.pending ? v : null;
    window.MovePanel.open(f, {
      valid: () => !review || current() === review,
      actor,
      live,
      review: review?.pending,
      risks: (path) => window.ReachBook.risks(id, f, path),
      closed: () => {
        if (window.ReachBook.current()) window.StrikeDesk.open();
      },
      reject: () => reject(review),
      read: (i) => L.allowance(id, f, i),
      stats: (i) => {
        const a = window.Lighthouse.fights[id].actors[i];
        const h = Object.hasOwn(window.LighthouseHeroes, a.id);
        const stats = h ? window.GrowthStats.current(a.id) : a;
        const hp = h
          ? (window.BookInventory.state()?.life?.[a.id] ?? window.BookLife.seed(a.id)).hp
          : window.EncounterHealth.value(id, a);
        return 'Защита ' + stats.ac + ' · Здоровье ' + hp + ' / ' + stats.hp;
      },
      confirm: ({ actor, to, dash, escape, correct, t }) => {
        const result = resolve(f, id, actor, to, dash, escape, correct, t, review);
        if (!result) return 'Поле или скорость изменились. Откройте перемещение заново.';
        if (!correct)
          return window.ReachBook.travel({
            id,
            f,
            live,
            commit,
            path: result.move.path,
            dash,
            escape,
            valid: (frame) => open() && desk.f === frame && desk.id === id && desk.live === live,
          });
        if (!commit(result.next, result.move))
          return 'Не удалось подтвердить путь. Проверьте поле и сохранение.';
        return null;
      },
    });
  }
  window.addEventListener('inventory-change', () => current());
  window.addEventListener('strike-change', () => current());
  window.MoveBook = { focus, request, packet, openEditor, refresh: () => current() };
})();
