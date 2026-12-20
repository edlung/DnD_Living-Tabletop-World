// No per-seat data is inferred from the world or from another device's board.
(() => {
  let owner,
    current,
    offline = false;
  const personal = (by) => (!offline && by === owner ? current : null);
  function open(gripTarget, spell) {
    if (!current) return;
    const by = owner;
    window.ActionView.open({
      name: window.LighthouseHeroes[by].name,
      start: current.who,
      spell,
      gripTarget,
      read: () => (by === owner ? current : null),
      tactic: (_who, choice, s) => {
        if (
          !current ||
          current.token !== s.token ||
          owner !== by ||
          !window.SheetInventory.ready(by)
        )
          return 'actStale';
        return window.SheetInventory.send(by, {
          type: 'act',
          op: 'tactic',
          choice,
          token: s.token,
        });
      },
      ready: () => current && window.SheetInventory.ready(by),
      edit: (_who, key, undo, s) => {
        if (!current || current.token !== s.token || owner !== by) return 'actStale';
        return window.SheetInventory.send(by, {
          type: 'act',
          op: undo ? 'undo' : 'spend',
          key,
          token: s.token,
        });
      },
    });
  }
  function refresh() {
    const shown = document.querySelector('[data-open-quests]')?.dataset.openQuests;
    const card = document.getElementById('hero-card');
    if (shown && card?.querySelector('[data-sheet-ac]'))
      window.SheetWeapons.refresh(card, window.GrowthStats.current(shown));
    const speed = document.querySelector('[data-combat-speed]');
    if (speed) {
      const value = String(personal(shown)?.tactics.speed ?? speed.dataset.combatSpeed) + ' ';
      if (speed.firstChild.nodeValue !== value) speed.firstChild.nodeValue = value;
    }
    for (const b of document.querySelectorAll('[data-act-seat],[data-act-feed]')) {
      window.ActionView.strip(b, personal(shown), open);
      b.disabled = !current || !window.SheetInventory.ready(owner);
    }
    window.ActionView.refresh();
  }
  function sync(by, f, packet) {
    offline = false;
    const next =
      by &&
      packet &&
      f?.kind === 'battle' &&
      f.round === packet.round &&
      f.turn === packet.turn &&
      f.pieces[packet.who]?.portrait === by
        ? packet
        : null;
    if (next?.token === current?.token && owner === by) {
      refresh();
      return;
    }
    owner = by;
    current = next;
    refresh();
    window.dispatchEvent(new Event('action-change'));
  }
  function lost(final) {
    if (final) return sync(null, null, null);
    offline = true;
    refresh();
  }
  window.ActionSheet = { open, personal, sync, refresh, lost };
})();
