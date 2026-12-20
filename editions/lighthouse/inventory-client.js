// A phone keeps its private notebook and uses just the selected hero's
// book inventory. Never turn an interrupted transfer into a local one.
(() => {
  const lan = window.TableLAN;
  let owner,
    stock,
    permit,
    pending,
    connected = false,
    waiting = null;
  const changed = () => window.dispatchEvent(new Event('inventory-change'));
  function finish(error) {
    const fn = waiting?.resolve;
    waiting = null;
    fn?.(error);
  }
  function sync(id, trade) {
    const old = stock,
      prior = owner,
      busy = pending;
    const restored = !connected;
    connected = true;
    if (id !== owner) {
      stock = null;
      finish('offline');
    }
    owner = id;
    permit = trade?.permit;
    pending = trade?.pending;
    if (trade && Object.hasOwn(trade, 'stock')) stock = trade.stock;
    if (waiting && trade?.receipt?.id === waiting.id) finish(trade.receipt.error);
    // A dropped response can hide a committed debit. Read its receipt on
    // reconnect before enabling another action. Never resubmit on a timeout.
    else if (waiting?.sent && !pending) finish('offline');
    if (old !== stock || owner !== prior || restored || pending !== busy) {
      changed();
      if (old && prior === owner && !waiting && !busy) {
        for (const [key, attr] of [
          ['clues', 'data-new-clue'],
          ['decisions', 'data-new-decision'],
        ])
          if (
            stock?.[key]?.seq > (old[key]?.seq ?? 0) &&
            !document.querySelector(
              key === 'decisions' ? 'dialog[open] .decisions' : 'dialog[open] .investigation',
            )
          )
            document.querySelector('[data-open-' + key + ']')?.setAttribute(attr, '');
      }
      if (
        old &&
        prior === owner &&
        stock?.contacts?.seq > (old.contacts?.seq ?? 0) &&
        !waiting &&
        !busy &&
        !document.querySelector('dialog[open]')
      )
        window.AtTable.tell(window.ContactView.notice(stock.contacts));
      const camp = stock?.adventure?.camp;
      if (
        old &&
        prior === owner &&
        !waiting &&
        camp?.seq > (old.adventure?.camp?.seq ?? 0) &&
        !document.querySelector('dialog[open]')
      )
        window.AtTable.tell(camp.log[0].text.slice(0, 105));
      const event = stock?.adventure?.history[0];
      if (
        old &&
        prior === owner &&
        event &&
        event.by !== owner &&
        event.rev > (old.adventure?.seq ?? 0) &&
        !document.querySelector('dialog[open]')
      )
        window.AtTable.tell(
          'Задания и журнал · ' +
            (event.op === 'finish' ? 'Выполнено · ' : '') +
            event.label.slice(0, 70),
        );
      const latest = stock?.powers?.log[0];
      if (
        old &&
        prior === owner &&
        latest?.dm &&
        old.powers?.version !== stock.powers.version &&
        !document.querySelector('dialog[open]')
      )
        window.AtTable.tell(latest.text);
      const receipt = stock?.moves[0];
      if (old && owner === prior && receipt?.to === owner && receipt.seq > old.seq)
        window.AtTable.tell(
          window.LighthouseHeroes[receipt.from].name +
            ' передаёт · ' +
            receipt.name +
            ' × ' +
            receipt.count,
        );
    }
  }
  function disconnect(final) {
    if (!connected && !final) return;
    connected = false;
    if (final) {
      stock = owner = permit = null;
      finish('offline');
    }
    changed();
  }
  async function send(id, change) {
    if (!connected || !stock || id !== owner) return 'offline';
    if (waiting || pending) return 'busy';
    const ticket = permit;
    const response = new Promise((resolve) => {
      waiting = { resolve, id: ticket };
    });
    const res = await lan.command({ action: 'trade', hero: id, ticket, change });
    if (waiting?.id === ticket) {
      waiting.sent = true;
      if (connected && !res?.trade?.pending) finish('offline');
    }
    return response;
  }
  window.SheetInventory = {
    sync,
    disconnect,
    send,
    current: (id) => (id === owner ? stock : null),
    ready: (id) => !!(connected && owner === id && stock && !pending),
    connected: () => connected,
    known: () => (stock ? { known: stock.seq, seat: permit } : {}),
  };
})();
