(() => {
  const { el, read, write, exclusive, tell } = window.AtTable;
  const { clamp, adjust } = window.TableVitals;
  const previous = new Map();
  const heroes = window.LighthouseHeroes;
  const pending = new Map();
  let active;
  function saved(id) {
    const n = read('hp-' + id);
    return window.TableData.health(n, heroes[id].hp) ? n : heroes[id].hp;
  }
  // A temporary adjustment is a delta. Preview it against the same saved
  // total that the next confirmed write will use, even after another tab edits.
  function value(id, latest = saved(id)) {
    const draft = pending.get(id);
    return draft ? clamp(latest + draft.value - draft.base, heroes[id].hp) : latest;
  }
  function refresh() {
    const id = active;
    if (!id) return;
    const hp = value(id),
      max = heroes[id].hp;
    const card = el('hero-card');
    const set = (selector, disabled) => {
      card.querySelector(selector).disabled = disabled;
    };
    const text = hp + ' / ' + max;
    if (el('hero-hp').textContent !== text) el('hero-hp').textContent = text;
    card
      .querySelector('[data-adjust-hp]')
      .setAttribute('aria-label', 'Здоровье ' + text + ' · Урон и лечение');
    set('[data-hp="-1"]', hp === 0);
    set('[data-hp="1"]', hp === max);
    card.querySelector('[data-zero]').hidden = hp > 0;
    const correction = card.querySelector('[data-correction]');
    const last = previous.get(id);
    if (last && (hp !== last.to || last.saved !== saved(id))) previous.delete(id);
    correction.hidden = !previous.has(id);
    if (!correction.hidden) {
      correction.querySelector('span').textContent = `Здоровье · ${last.from} → ${hp}`;
      correction
        .querySelector('button')
        .setAttribute('aria-label', `Отменить изменение здоровья · вернуть ${last.from}`);
    }
    const warning = card.querySelector('[data-temporary]');
    warning.hidden = !pending.size;
    if (pending.size) {
      const names = [...pending.keys()].map((k) => heroes[k].name).join(', ');
      warning.querySelector('span').textContent =
        'Временно в этом окне · ' + names + '. При перезагрузке или закрытии изменения пропадут.';
      warning.querySelector('[data-retry]').hidden = !pending.has(id);
      const jump = warning.querySelector('[data-open-pending]');
      const other = [...pending.keys()].find((k) => k !== id);
      jump.hidden = !other;
      if (other) {
        jump.dataset.openPending = other;
        jump.textContent = 'Открыть ' + { asya: 'Асю', tess: 'Тэс', finn: 'Финна' }[other];
      }
    }
  }
  function change(id, delta, confirm, undo) {
    return exclusive(() => {
      const latest = saved(id);
      const draft = pending.get(id);
      const base = draft?.base ?? latest;
      const max = heroes[id].hp;
      const before = value(id, latest);
      if (confirm && (confirm.before !== before || confirm.saved !== latest)) return;
      if (undo && (previous.get(id) !== undo || before !== undo.to || latest !== undo.saved)) {
        refresh();
        return tell('Здоровье уже изменилось. Проверьте текущее значение.');
      }
      const adjusted = clamp(before + delta, max);
      if (delta && adjusted === before) return;
      const stored = adjusted === latest || write('hp-' + id, adjusted);
      if (stored) pending.delete(id);
      else if (delta) pending.set(id, { base: latest, value: adjusted });
      if (undo || (!delta && base !== latest)) previous.delete(id);
      else if (delta)
        previous.set(id, { from: before, to: adjusted, saved: stored ? adjusted : latest });
      else if (stored && previous.has(id)) previous.get(id).saved = adjusted;
      if (confirm) confirm.applied = true;
      refresh();
      if (undo && active === id)
        el('hero-card').querySelector('[data-adjust-hp]').focus({ preventScroll: true });
    });
  }
  function edit(id) {
    adjust({
      person: heroes[id],
      snapshot: () => ({ before: value(id), saved: saved(id) }),
      async commit(start, after) {
        await change(id, after - start.before, start);
        return start.applied;
      },
    });
  }
  function bind(id, selectHero) {
    active = id;
    const card = el('hero-card');
    card.querySelectorAll('[data-hp]').forEach((b) => {
      b.onclick = () => void change(id, Number(b.dataset.hp));
    });
    card.querySelector('[data-adjust-hp]').onclick = () => edit(id);
    card.querySelector('[data-undo-hp]').onclick = () => {
      const last = previous.get(id);
      if (last) void change(id, last.from - last.to, null, last);
    };
    const jump = card.querySelector('[data-open-pending]');
    jump.onclick = () => selectHero(jump.dataset.openPending);
    card.querySelector('[data-retry]').onclick = () => void change(id, 0);
    refresh();
  }
  window.AtTable.watchSaved(() => {
    let changed = false;
    for (const [id, last] of previous) {
      if (saved(id) !== last.saved) {
        previous.delete(id);
        if (active === id) changed = true;
      }
    }
    if (
      changed ||
      (active && el('hero-hp').textContent !== value(active) + ' / ' + heroes[active].hp)
    )
      refresh();
  });
  window.SheetHealth = { bind, dirty: () => pending.size > 0, value };
})();
