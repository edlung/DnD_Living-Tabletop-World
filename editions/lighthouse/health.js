// The card and its fixed shortcut display the same confirmed record. Local
// drafts remain visible only on their originating sheet until saved or discarded.
(() => {
  const { el, tell } = window.AtTable;
  const rules = window.LifeRules;
  let active, visible, reread;
  const value = (id) => window.LifeSheet.current(id)?.hp;
  function refresh(rechecked = false) {
    const id = active;
    if (!id) return;
    const io = window.LifeSheet;
    const d = io.current(id),
      max = rules.limit(id, d);
    // A sibling tab can observe the scalar HP key just before its matching
    // journal arrives. Keep the confirmed display during that short interval.
    // Any click still reads both keys again inside the write lock.
    if (!d && !io.shared && visible && rechecked !== true) {
      reread ??= setTimeout(() => refresh(true), 100);
      return;
    }
    clearTimeout(reread);
    reread = undefined;
    const card = el('hero-card'),
      find = (s) => card.querySelector(s);
    const hp = d?.hp ?? '—',
      text = hp + ' / ' + max;
    if (el('hero-hp').textContent !== text) el('hero-hp').textContent = text;
    find('[data-pocket-hp]').textContent = hp + '/' + max;
    find('[data-adjust-hp]').setAttribute('aria-label', 'Здоровье ' + text + ' · Урон и лечение');
    const locked = !d || !io.ready(id);
    find('[data-hp="-1"]').disabled = locked || (!hp && !d?.temp);
    find('[data-hp="1"]').disabled = locked || hp === max;
    find('[data-zero]').hidden = hp !== 0;
    const state = find('[data-life-alert]');
    const importing =
      io.shared &&
      d?.version === 0 &&
      !io.local(id)?.cap &&
      window.LifeView.different(d, io.local(id));
    state.textContent = io.sending.has(id)
      ? io.shared
        ? 'Ждём подтверждения книги…'
        : 'Сохраняем…'
      : !d || (locked && !io.draft.has(id))
        ? io.shared
          ? io.hint(id)
          : 'Не удалось прочитать здоровье. Проверьте копию листа.'
        : importing
          ? 'На личном листе другие значения. Откройте здоровье, чтобы сверить их перед первым изменением.'
          : '';
    const magic =
      id === 'asya' && io.shared ? window.SheetInventory.current(id)?.powers?.magic : null;
    if (!state.textContent && magic)
      state.textContent =
        window.SpellRules.notice(magic) ||
        (!window.ActionSheet.personal(id) ? window.SpellRules.summary(magic.focus) : '');
    state.hidden = !state.textContent;
    const temp = find('[data-life-temp]');
    temp.hidden = !d?.temp;
    temp.textContent = d?.temp ? 'Временные +' + d.temp : '';
    const flags = find('[data-life-flags]');
    flags.hidden = !d?.states.length;
    flags.textContent = d ? rules.summary(d.states) : '';
    const correction = find('[data-correction]'),
      undo = find('[data-undo-hp]');
    const last = d?.log[0];
    const reversible = !!last && io.canUndo(id, d);
    correction.hidden = !last || io.draft.has(id) || (!io.shared && !reversible);
    if (!correction.hidden) {
      correction.querySelector('span').textContent =
        rules.author(last, true) + rules.describe(last);
      undo.hidden = !reversible;
      undo.disabled = locked;
      undo.setAttribute('aria-label', 'Отменить · ' + rules.describe(last));
    }
    const warning = find('[data-temporary]');
    warning.hidden = !io.draft.size;
    if (io.draft.size) {
      const names = [...io.draft.keys()].map((k) => window.LighthouseHeroes[k].name).join(', ');
      warning.querySelector('span').textContent =
        'Временно в этом окне · ' + names + '. При перезагрузке или закрытии изменения пропадут.';
      find('[data-retry]').hidden = find('[data-discard-life]').hidden = !io.draft.has(id);
      const jump = find('[data-open-pending]');
      const other = [...io.draft.keys()].find((k) => k !== id);
      jump.hidden = !other;
      if (other) {
        jump.dataset.openPending = other;
        jump.textContent = 'Открыть ' + { asya: 'Асю', tess: 'Тэс', finn: 'Финна' }[other];
      }
    }
    const option = document.querySelector('[data-hero="' + id + '"] [data-seat-life]');
    if (option) option.textContent = d ? ' · ♥ ' + hp + '/' + max : '';
    visible = d;
    window.dispatchEvent(new Event('life-change'));
  }
  function bind(id, selectHero) {
    active = id;
    visible = null;
    const io = window.LifeSheet,
      card = el('hero-card'),
      find = (s) => card.querySelector(s);
    const perform = async (op, amount) => {
      if (!visible || !io.ready(id)) return;
      const error = await io.send(
        id,
        {
          type: 'life',
          op,
          version: visible.version,
          ...(amount ? { amount } : {}),
        },
        { step: amount === 1 },
      );
      if (error) tell(window.TradeRules.errors[error]);
      else if (op === 'undo' && active === id)
        find('[data-adjust-hp]').focus({ preventScroll: true });
    };
    find('[data-hp="-1"]').onclick = () => perform('damage', 1);
    find('[data-hp="1"]').onclick = () => perform('heal', 1);
    find('[data-undo-hp]').onclick = () => perform('undo');
    find('[data-adjust-hp]').onclick = () => window.LifeView.open(id, io);
    card.querySelectorAll('[data-life-link]').forEach((b) => {
      b.onclick = () => window.LifeView.open(id, io, b.dataset.lifeLink);
    });
    const jump = find('[data-open-pending]');
    jump.onclick = () => selectHero(jump.dataset.openPending);
    find('[data-retry]').onclick = async () => {
      if (await io.send(id, null, { retry: true }))
        tell('Повтор не удался. Проверьте остаток и доступ к хранилищу.');
    };
    find('[data-discard-life]').onclick = () => {
      if (window.confirm('Сбросить временную правку здоровья этого героя?')) {
        io.draft.delete(id);
        refresh();
      }
    };
    refresh();
  }
  window.AtTable.watchSaved(() => {
    if (
      active &&
      !window.LifeSheet.shared &&
      JSON.stringify(window.LifeSheet.current(active)) !== JSON.stringify(visible)
    )
      refresh();
  });
  window.addEventListener('inventory-change', refresh);
  window.SheetHealth = {
    bind,
    refresh,
    value,
    pending: () => [...window.LifeSheet.draft.keys()],
    dirty: () => window.LifeSheet.draft.size > 0,
  };
})();
