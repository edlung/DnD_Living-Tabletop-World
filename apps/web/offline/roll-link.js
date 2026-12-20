// One ticket per public throw. Acknowledgements carry only its id and phase.
// No roll history, invitations or book data are stored here.
(() => {
  const validId = (id) => typeof id === 'string' && /^[a-f0-9]{32}$/.test(id);
  const durations = [3100, 7000, 15000];
  const labels = {
    queued: 'В очереди на ТВ',
    rolling: 'Бросок на ТВ',
    visible: 'Результат на ТВ',
    done: 'Показано на ТВ',
    cancelled: 'Показ прерван',
    missed: 'Показ не подтверждён',
  };
  const timeout = 15000;
  function packet(roll, duration) {
    return { type: 'roll', id: window.TableWindows.nonce(), duration: Number(duration), roll };
  }
  function valid(p) {
    return (
      p?.type === 'roll' &&
      Object.keys(p).length === 4 &&
      validId(p.id) &&
      durations.includes(p.duration) &&
      window.TableRolls.valid(p.roll)
    );
  }
  function status(id, phase) {
    return { type: 'roll-status', id, phase };
  }
  function notice(p) {
    return (
      p?.type === 'roll-status' &&
      Object.keys(p).length === 3 &&
      validId(p.id) &&
      typeof p.phase === 'string' &&
      Object.hasOwn(labels, p.phase)
    );
  }

  // The local result can already be closed, or show another throw entirely.
  const watching = new Map();
  let current;
  function stop() {
    if (current) current.node = null;
    current = null;
  }
  function watch(node, id, prefix, update) {
    stop();
    if (!id) return;
    current = { node, prefix: prefix ? prefix + ' · ' : '', update };
    watching.set(id, current);
    receivePending(id, 'Запрошен показ на ТВ', timeout);
  }
  function receivePending(id, text, wait, phase) {
    const item = watching.get(id);
    clearTimeout(item.deadline);
    if (item.node) {
      item.node.textContent = item.prefix + text;
      if (phase) item.node.dataset.phase = phase;
    }
    item.update?.(text);
    if (wait) item.deadline = setTimeout(() => receive(status(id, 'missed')), wait);
    else {
      watching.delete(id);
      if (current === item) stop();
    }
  }
  function receive(p) {
    if (!notice(p) || !watching.has(p.id)) return;
    // A full queue may contain twelve 15-second displays ahead of this roll.
    const wait = { queued: 300000, rolling: timeout, visible: 30000 }[p.phase];
    receivePending(p.id, labels[p.phase], wait, p.phase);
  }
  function disconnected() {
    for (const id of watching.keys()) receive(status(id, 'cancelled'));
  }
  // The book and a standalone player are both able to host a TV.
  function relay(send) {
    const pending = new Map();
    function retire(item, phase) {
      clearTimeout(item.deadline);
      pending.delete(item.packet.id);
      item.notify(status(item.packet.id, phase));
    }
    function queue(packet, notify = receive, shown) {
      if (!valid(packet) || pending.has(packet.id)) return false;
      if (pending.size >= 12) return false;
      const item = { packet, notify, shown, phase: 'sent', expires: Date.now() + timeout };
      pending.set(packet.id, item);
      item.sent = send(packet);
      item.deadline = setTimeout(() => retire(item, 'missed'), timeout);
      return true;
    }
    function acknowledge(p) {
      if (!notice(p)) return;
      const item = pending.get(p.id);
      if (!item?.sent) return;
      const phases = { sent: 'queued', queued: 'rolling', rolling: 'visible', visible: 'done' };
      if (phases[item.phase] !== p.phase) return;
      clearTimeout(item.deadline);
      if (p.phase === 'done') return retire(item, p.phase);
      item.phase = p.phase;
      item.notify(status(p.id, p.phase));
      if (p.phase === 'visible') item.shown?.();
    }
    function ready() {
      // Rebinding a reloaded receiver must not replay a throw from the old one.
      for (const item of pending.values()) {
        if (item.sent) retire(item, 'cancelled');
        else if (Date.now() >= item.expires) retire(item, 'missed');
        else item.sent = send(item.packet);
      }
    }
    function clear() {
      for (const item of pending.values()) retire(item, 'cancelled');
    }
    return { queue, ready, acknowledge, clear };
  }
  window.RollLink = { packet, valid, status, relay, watch, receive, disconnected, stop };
})();
