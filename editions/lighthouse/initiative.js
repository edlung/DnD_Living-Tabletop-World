// Private queue. The public frame keeps stable piece indices, even after a reorder.
(() => {
  const { esc, tell } = window.AtTable;
  const { fights } = window.Lighthouse;
  const { store } = window.EncounterHealth;
  const { fields, record } = window.TableBackup;
  const key = window.TableSlots.scope('ltw:offline:initiative:1');
  const moves = new Map();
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
    describe: (data) => 'Очередь и состояния · ' + Object.keys(data).length,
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
    const { order } = group(id);
    const virtual = { ...frame, turn: order.indexOf(frame.turn) };
    const next = window.TableBattle.step(virtual, by);
    return next === virtual ? frame : { ...next, turn: order[next.turn] };
  }
  function mount(area, id, frame, update, refresh) {
    const open = area.querySelector('details')?.open && area.dataset.fight === id;
    area.dataset.fight = id;
    const { order, states } = group(id);
    const undo = moves.get(id);
    area.innerHTML = `<div class="queue-actions">
      <button class="paper-action" data-skip>Пропустить ход</button>
      <button class="paper-action" data-rewind ${undo?.after === frame.pieces ? '' : 'disabled'}>Отменить перемещение</button></div>
      <details ${open ? 'open' : ''}><summary>Очередь и состояния · Только мастеру</summary>
      <p>Смена очереди сохраняет активного участника. Состояния служат напоминанием. Пропуск действует на один ход.</p>
      ${order
        .map((index, pos) => {
          const name = esc(actors(id)[index].name);
          return `<div class="queue-row ${index === frame.turn ? 'current' : ''}"><b>${pos + 1} · ${name}${index === frame.turn ? ' · ходит' : ''}</b>
          <button aria-label="Выше · ${name}" data-up="${pos}" ${pos ? '' : 'disabled'}>↑</button>
          <button aria-label="Ниже · ${name}" data-down="${pos}" ${pos + 1 === order.length ? 'disabled' : ''}>↓</button>
          <input aria-label="Состояние · ${name}" data-state="${index}" maxlength="60" value="${esc(states[index])}" placeholder="Состояние или напоминание"></div>`;
        })
        .join('')}</details>`;
    area.querySelector('[data-skip]').onclick = () => {
      const next = step(id, frame, 1);
      if (next === frame) return;
      update(next, 'Пропуск хода');
      tell('Пропущен ход · ' + actors(id)[frame.turn].name);
    };
    area.querySelector('[data-rewind]').onclick = () => {
      if (undo?.after !== frame.pieces) return;
      moves.delete(id);
      update({ ...frame, pieces: undo.before }, 'Отмена перемещения');
    };
    area.querySelectorAll('[data-up],[data-down]').forEach((button) => {
      button.onclick = () => {
        const from = Number(button.dataset.up ?? button.dataset.down);
        const to = from + (button.hasAttribute('data-up') ? -1 : 1);
        const next = order.slice();
        [next[from], next[to]] = [next[to], next[from]];
        if (!save(id, { order: next, states }, 'Порядок ходов')) return;
        mount(area, id, frame, update, refresh);
        refresh();
        area.querySelector(`[data-state="${order[from]}"]`).focus({ preventScroll: true });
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
  function reset(id) {
    if (!save(id, null)) return false;
    moves.delete(id);
    return true;
  }
  window.Initiative = {
    extension,
    step,
    group,
    mount,
    reset,
    changed: (id) => !!read()[id],
    remember: (id, before, after) => moves.set(id, { before, after }),
  };
})();
