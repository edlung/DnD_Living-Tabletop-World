// This is the local player port. A LAN invitation uses the relay's own
// one-use tickets. Never forward arbitrary commands, book data or TV packets.
(() => {
  const book = window.BookInventory;
  let port, permit, last;
  const nonce = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
      x.toString(16).padStart(2, '0'),
    ).join('');
  function publish(receipt) {
    if (!port?.bound('player')) return;
    const d = book.state();
    const tag = d
      ? [
          d.contacts?.seq ?? 0,
          d.clues?.seq ?? 0,
          d.decisions?.seq ?? 0,
          d.adventure?.seq ?? 0,
          d.adventure?.clock?.seq ?? 0,
          d.adventure?.weather?.seq ?? 0,
          d.adventure?.camp?.seq ?? 0,
          d.adventure?.road?.seq ?? 0,
          d.adventure?.loot?.seq ?? 0,
          d.market?.seq ?? 0,
          d.craft?.seq ?? 0,
        ].join('/')
      : 'unavailable';
    if (!receipt && last === tag) return;
    last = tag;
    const data = d
      ? {
          craft: d.craft ? window.CraftRules.visible(d.craft) : null,
          market: d.market ? window.MarketRules.visible(d.market) : null,
          adventure: window.CalendarRules.visible(d.adventure ?? null),
          contacts: d.contacts ?? window.ContactRules.fresh(),
          clues: window.ClueRules.visible(d.clues),
          decisions: window.DecisionRules.visible(d.decisions),
        }
      : null;
    port.send('player', { type: 'notebooks', data, permit, receipt });
  }
  function connect(windows) {
    port = windows;
    permit = nonce();
    last = null;
    publish();
  }
  async function accept(p) {
    if (!port?.bound('player') || !permit || p.ticket !== permit) return;
    const ticket = permit;
    permit = null;
    const valid =
      window.TradeRules.hero(p.by) &&
      !(p.change?.type === 'camp' && p.change.op === 'pack') &&
      ['loot', 'road', 'camp', 'clue', 'contact', 'decision', 'quest', 'calendar'].includes(
        p.change?.type,
      ) &&
      window.TradeRules.command(p.change);
    const error = valid ? await book.commit(p.by, p.change, ticket) : 'invalid';
    permit = nonce();
    publish({ ticket, error });
  }
  window.addEventListener('inventory-change', () => publish());
  window.NotebookBook = { connect, accept };
})();
