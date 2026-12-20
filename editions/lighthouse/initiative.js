// Private queue. The public frame keeps stable piece indices, even after a reorder.
(() => {
  const { esc, tell } = window.AtTable;
  const { fights } = window.Lighthouse;
  const { store } = window.EncounterHealth;
  const { fields, record } = window.TableBackup;
  const key = window.TableSlots.scope('ltw:offline:initiative:1');
  const moves = new Map();
  // Actual turns within this session survive changes to the private order.
  // Rewinding only changes the turn and round, never positions or health.
  const turns = new Map();
  function trail(id) {
    if (!turns.has(id)) turns.set(id, { original: group(id).order, past: [] });
    return turns.get(id);
  }
  function recordTurn(id, frame, by) {
    const path = trail(id);
    if (by < 0) path.past.pop();
    else {
      path.past.push({ turn: frame.turn, round: frame.round });
      if (path.past.length > 100) {
        path.past.shift();
        path.original = group(id).order;
      }
    }
  }
  const actors = (id) => fights[id].actors;
  const defaults = (id) => ({
    order: actors(id).map((_, i) => i),
    states: actors(id).map(() => ''),
  });
  function valid(data) {
    return (
      record(data) &&
      Object.keys(data).length > 0 &&
      Object.entries(data).every(([id, value]) => {
        if (!Object.hasOwn(fights, id) || !fields(value, ['order', 'states'])) return false;
        const { order, states } = value;
        const n = actors(id).length;
        return (
          Array.isArray(order) &&
          order.length === n &&
          new Set(order).size === n &&
          order.every((index) => Number.isInteger(index) && index >= 0 && index < n) &&
          Array.isArray(states) &&
          states.length === n &&
          states.every((s) => typeof s === 'string' && s.length <= 60)
        );
      })
    );
  }
  const snapshot = () => JSON.parse(store.getItem(key));
  const extension = {
    key: 'initiative',
    valid,
    snapshot,
    entry: (value) => [store, key, value],
    describe: (data) => 'Очередь и пометки · ' + Object.keys(data).length,
  };
  function read() {
    try {
      const data = snapshot();
      if (data === null || valid(data)) return data ?? {};
    } catch {
      /* Allow a table to proceed without custom initiative. */
    }
    return {};
  }
  const group = (id) => read()[id] ?? defaults(id);
  function save(id, queue, label) {
    const done = label && window.TableVault.before(label);
    const data = Object.fromEntries(Object.entries(read()).filter(([fight]) => fight !== id));
    if (queue && JSON.stringify(queue) !== JSON.stringify(defaults(id))) data[id] = queue;
    try {
      if (Object.keys(data).length) store.setItem(key, JSON.stringify(data));
      else if (store.getItem(key) !== null) store.removeItem(key);
      done?.();
      return true;
    } catch {
      tell('Не удалось сохранить очередь. Прежний порядок оставлен.');
      return false;
    }
  }
  function step(id, frame, by) {
    const path = turns.get(id);
    if (by < 0 && path?.past.length) return { ...frame, ...path.past.at(-1) };
    const order = by < 0 && path ? path.original : group(id).order;
    const virtual = { ...frame, turn: order.indexOf(frame.turn) };
    const next = window.TableBattle.step(virtual, by);
    return next === virtual ? frame : { ...next, turn: order[next.turn] };
  }
  function mount(area, id, frame, update, refresh) {
    const open = area.querySelector('details')?.open && area.dataset.fight === id;
    area.dataset.fight = id;
    const { order, states } = group(id);
    const undo = moves.get(id);
    area.innerHTML = `<details ${open ? 'open' : ''}><summary>Очередь и пометки · Только мастеру</summary>
      <p>Участники ходят сверху вниз. Номер фигуры на поле и текущий ход сохраняются при перестановке. Пропуск действует на один ход. Для общего с игроком состояния нажмите здоровье героя в очереди и откройте «Состояния».</p>
      ${order
        .map((index, pos) => {
          const name = esc(actors(id)[index].name);
          return `<div class="queue-row ${index === frame.turn ? 'current' : ''}"><b>№${index + 1} · ${name}${index === frame.turn ? ' · ходит' : ''}</b>
          <button aria-label="Выше · ${name}" data-up="${pos}" ${pos ? '' : 'disabled'}>↑</button>
          <button aria-label="Ниже · ${name}" data-down="${pos}" ${pos + 1 === order.length ? 'disabled' : ''}>↓</button>
          <input aria-label="Состояние · ${name}" data-state="${index}" maxlength="60" value="${esc(states[index])}" placeholder="Личная пометка мастера"></div>`;
        })
        .join('')}</details>`;
    const actions = area.closest('dialog').querySelector('.queue-actions');
    actions.querySelector('[data-skip]').onclick = () => {
      if (window.StrikeBook.pending()?.fight === id) return window.StrikeDesk.open();
      const next = step(id, frame, 1);
      if (next === frame) return;
      update(next, 'Пропуск хода', { by: 1 });
      tell('Пропущен ход · ' + actors(id)[frame.turn].name);
    };
    const rewind = actions.querySelector('[data-rewind]');
    rewind.disabled =
      undo?.after !== frame.pieces || !window.TableData.frame({ ...frame, pieces: undo.before });
    rewind.onclick = () => {
      if (rewind.disabled || undo?.after !== frame.pieces) return;
      const pending = window.StrikeBook.pending();
      if ((pending?.exit || pending?.prepared) && pending.fight === id)
        return window.StrikeDesk.open();
      const bill = undo.bill
        ? {
            before: undo.bill.after,
            after: undo.bill.before,
            dashKey: undo.bill.dashKey,
            escapeKey: undo.bill.escapeKey,
          }
        : null;
      if (
        !update({ ...frame, pieces: undo.before }, 'Отмена перемещения', {
          move: { bill, undo: true },
        })
      )
        tell('Не удалось вернуть позицию. Проверьте сохранение боя.');
    };
    area.querySelectorAll('[data-up],[data-down]').forEach((button) => {
      button.onclick = () => {
        const from = Number(button.dataset.up ?? button.dataset.down);
        const to = from + (button.hasAttribute('data-up') ? -1 : 1);
        const next = order.slice();
        [next[from], next[to]] = [next[to], next[from]];
        trail(id);
        if (!save(id, { order: next, states }, 'Порядок ходов')) return;
        mount(area, id, frame, update, refresh);
        refresh();
        const row = area.querySelectorAll('.queue-row')[to];
        const repeat = row.querySelector(to < from ? '[data-up]' : '[data-down]');
        (repeat.disabled ? row.querySelector('button:enabled') : repeat).focus();
      };
    });
    area.querySelectorAll('[data-state]').forEach((input) => {
      input.onchange = () => {
        const index = Number(input.dataset.state);
        const next = states.slice();
        next[index] = input.value.trim();
        if (save(id, { order, states: next }, 'Состояние участника')) {
          states[index] = next[index];
          refresh();
        }
        input.value = states[index];
      };
      input.onkeydown = (e) => {
        if (e.key === 'Enter') input.blur();
      };
    });
  }
  function forget(id) {
    moves.delete(id);
    turns.delete(id);
  }
  window.Initiative = {
    extension,
    step,
    group,
    mount,
    forget,
    recordTurn,
    changed: (id) => !!read()[id],
    remember: (id, before, after, move) =>
      move.undo ? moves.delete(id) : moves.set(id, { before, after, bill: move.bill }),
  };
})();
