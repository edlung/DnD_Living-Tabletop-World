// A seat can propose a destination only while it owns the current public turn.
(() => {
  const M = window.MoveRules;
  let owner, view, dialog, info;
  function open() {
    if (!info || !owner || info.pending || dialog) return;
    const by = owner,
      { token, t } = info;
    dialog = window.MovePanel.open(view, {
      phone: true,
      actor: t.who,
      read: () => t,
      confirm: async ({ to, dash, escape }) => {
        if (token !== info?.token || by !== owner) return M.errors.walkStale;
        const error = await window.SheetInventory.send(by, {
          type: 'walk',
          token,
          to,
          dash,
          ...(escape ? { escape: true } : {}),
        });
        if (error) return window.TradeRules.errors[error] ?? M.errors.walkStale;
        return null;
      },
      closed: (d) => {
        if (dialog === d) dialog = null;
      },
    });
  }
  function refresh() {
    const shown = document.querySelector('[data-open-quests]')?.dataset.openQuests;
    const mine = !!info && owner === shown;
    const label = !mine
      ? ''
      : info.pending?.paused
        ? 'Провоцированная атака · Путь в ' +
          window.SightView.cell(info.pending.to) +
          ' приостановлен'
        : info.pending
          ? 'Путь в ' + window.SightView.cell(info.pending.to) + ' · Ждём мастера'
          : (info.status ? info.status + ' ' : '') +
            'Переместиться · ' +
            M.left(info.t) +
            ' фт · ' +
            window.SightView.cell(info.at);
    for (const b of document.querySelectorAll('[data-walk-seat],[data-walk-feed]')) {
      b.hidden = !mine;
      b.disabled = !mine || !!info?.pending || !window.SheetInventory.ready(owner);
      if (b.textContent !== label) b.textContent = label;
      b.onclick = open;
    }
  }
  function sync(id, f, packet) {
    const t = packet?.t;
    const match =
      id &&
      t &&
      f?.kind === 'battle' &&
      f.art === packet.art &&
      f.turn === t.who &&
      f.round === t.round &&
      window.SightRules.index(f.pieces[f.turn]) === packet.at;
    const next = match ? packet : null;
    if (dialog?.open && (info?.token !== next?.token || owner !== id)) {
      dialog.close();
      if (!next?.pending && id) window.AtTable.tell('Условия движения изменились. Сверьте поле.');
    }
    view = f;
    info = next;
    owner = id;
    refresh();
  }
  window.MoveSheet = { sync, refresh };
})();
