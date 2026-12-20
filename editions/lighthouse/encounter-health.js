// Private DM scratchpad. No fields are added to a piece or to a public frame.
(() => {
  const { esc, icon } = window.AtTable;
  const { fights } = window.Lighthouse;
  const key = window.TableSlots.scope('ltw:offline:encounter-health:1');
  const hero = (actor) => Object.hasOwn(window.LighthouseHeroes, actor.id);
  const record = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
  const undo = new Map();
  let pending, redraw;
  function valid(data) {
    if (!record(data)) return false;
    return Object.entries(data).every(
      ([fight, values]) =>
        Object.hasOwn(fights, fight) &&
        record(values) &&
        Object.keys(values).length > 0 &&
        Object.entries(values).every(([id, hp]) => {
          const actor = fights[fight].actors.find((a) => a.id === id);
          return actor && !hero(actor) && window.TableData.health(hp, actor.hp - 1);
        }),
    );
  }
  // An open() child gets a copy of sessionStorage. History state stays in the
  // book's own entry across reloads. Use the same rollback interface as backups.
  const store = {
    getItem: (name) => history.state?.[name] ?? null,
    setItem(name, value) {
      history.replaceState({ ...history.state, [name]: value }, '');
    },
    removeItem(name) {
      history.replaceState(without(history.state ?? {}, name), '');
    },
  };
  const entry = (data) => [store, key, data ?? null];
  function snapshot() {
    if (pending) return pending;
    const raw = store.getItem(key);
    const data = raw === null ? {} : JSON.parse(raw);
    if (!valid(data)) throw new Error('Invalid encounter health');
    return data;
  }
  function read() {
    try {
      return snapshot();
    } catch {
      return null;
    }
  }
  function save(data) {
    try {
      if (Object.keys(data).length) store.setItem(key, JSON.stringify(data));
      else store.removeItem(key);
      pending = null;
    } catch {
      pending = data;
    }
  }
  function value(fight, actor) {
    return read()?.[fight]?.[actor.id] ?? actor.hp;
  }
  function changed(fight) {
    return Boolean(read()?.[fight]);
  }
  const without = (data, name) =>
    Object.fromEntries(Object.entries(data).filter(([id]) => id !== name));
  function write(fight, actor, next) {
    const data = read();
    if (!data) return;
    const done = window.TableVault.before('Здоровье участника');
    const values = without(data[fight] ?? {}, actor.id);
    if (next !== actor.hp) values[actor.id] = next;
    save(Object.keys(values).length ? { ...data, [fight]: values } : without(data, fight));
    done?.();
  }
  const idFor = (fight, actor) => fight + '/' + actor.id;
  function forget(fight) {
    for (const actor of fights[fight].actors) undo.delete(idFor(fight, actor));
    pending = null;
  }
  function describe(data) {
    const changes = [];
    for (const [fight, group] of Object.entries(data ?? {})) {
      for (const actor of fights[fight].actors)
        if (Object.hasOwn(group, actor.id))
          changes.push(`${actor.name} ${group[actor.id]}/${actor.hp}`);
    }
    return changes.length ? changes.join(' · ') : 'начальные значения';
  }

  // Build a reversible entry. Publish the undo only once the whole attack
  // (including its private log) has actually reached storage.
  function damage(fight, actor, from, to) {
    return damages(fight, [{ actor, from, to }]);
  }
  function damages(fight, patches) {
    return patches.every((t) => t.to < t.from) ? adjust(fight, patches) : null;
  }
  // Reaching full health removes the override, just as in the editor.
  function adjust(fight, patches) {
    const d = read();
    if (!d || pending || !patches.length) return null;
    let next = { ...d, [fight]: { ...d[fight] } };
    for (const { actor, from, to } of patches) {
      if (
        (next[fight][actor.id] ?? actor.hp) !== from ||
        !window.TableData.health(to, actor.hp) ||
        from === to
      )
        return null;
      if (to === actor.hp) next[fight] = without(next[fight], actor.id);
      else next[fight][actor.id] = to;
    }
    if (!Object.keys(next[fight]).length) next = without(next, fight);
    if (!valid(next)) return null;
    return {
      entry: entry(Object.keys(next).length ? next : null),
      after() {
        for (const { actor, from, to } of patches) undo.set(idFor(fight, actor), { from, to });
        redraw?.();
      },
    };
  }
  function mount(area, fight, onChange) {
    const { actors } = fights[fight];
    const others = actors.filter((actor) => !hero(actor));
    area.innerHTML = `<details class="battle-list">
      <summary>${icon('lock')} Здоровье и защита <span data-health-count></span>${icon('down')}</summary>
      <p class="health-hint">Только мастеру · При нуле вы решаете, как продолжить ход.</p>
      <div data-health-warning role="alert" hidden></div>
      <button class="paper-action" data-retry-health hidden>Повторить сохранение</button>
      ${others
        .map(
          (actor) => `<section class="dm-health" data-npc="${esc(actor.id)}">
        <div><strong>${esc(actor.name)}</strong><span class="acting">Ходит</span>
          <p>Защита ${actor.ac} · <span data-health-total role="status"></span></p>
          <progress max="${actor.hp}" aria-label="Здоровье · ${esc(actor.name)}"></progress>
        </div>
        <button class="paper-action" data-change-health aria-haspopup="dialog" aria-label="Урон и лечение · ${esc(actor.name)}">Урон и лечение</button>
        <button class="paper-action" data-undo-health hidden></button>
        ${actor.action ? `<small>${esc(actor.action)}</small>` : ''}
      </section>`,
        )
        .join('')}
      <p class="health-hint">Здоровье героев общее с подключёнными листами. Нажмите на число для изменения.</p>
      ${actors
        .filter(hero)
        .map(
          (actor) =>
            `<p class="base-stat" data-life-key="${actor.id}"><strong>${esc(actor.name)}</strong> · Защита <span data-hero-ac>${actor.ac}</span> <button data-life-open aria-haspopup="dialog"></button> <span data-life-tags hidden></span></p>`,
        )
        .join('')}
    </details>`;
    window.BookLife.refresh();
    const list = area.querySelector('details');
    const rows = [...list.querySelectorAll('[data-npc]')];
    const warning = list.querySelector('[data-health-warning]');
    const retry = list.querySelector('[data-retry-health]');
    retry.onclick = () => {
      if (pending) save(pending);
      refresh();
      onChange();
      if (retry.hidden) list.querySelector('summary').focus();
    };
    const count = list.querySelector('[data-health-count]');
    list.ontoggle = () => {
      if (list.open && list.isConnected)
        list.querySelector('summary').scrollIntoView({ block: 'start' });
    };
    function refresh() {
      const data = read();
      const n = Object.keys(data?.[fight] ?? {}).length;
      count.textContent = n ? 'Изменено · ' + n : '';
      warning.hidden = Boolean(data && !pending);
      retry.hidden = !pending;
      warning.textContent = !data
        ? 'Не удалось прочитать здоровье. Показаны начальные значения.'
        : pending
          ? 'Изменения останутся только до перезагрузки окна.'
          : '';
      others.forEach((actor, i) => {
        const row = rows[i];
        row.querySelector('[data-change-health]').disabled = !data;
        const hp = data?.[fight]?.[actor.id] ?? actor.hp;
        const last = undo.get(idFor(fight, actor));
        const reverse = row.querySelector('[data-undo-health]');
        row.classList.toggle('depleted', hp === 0);
        row.querySelector('[data-health-total]').textContent = `Здоровье ${hp} / ${actor.hp}`;
        row.querySelector('progress').value = hp;
        reverse.hidden = !last || last.to !== hp;
        if (!reverse.hidden) {
          reverse.textContent = 'Отменить · вернуть ' + last.from;
          reverse.setAttribute(
            'aria-label',
            `Отменить изменение · ${actor.name} · вернуть ${last.from}`,
          );
        }
      });
    }
    others.forEach((actor, i) => {
      const id = idFor(fight, actor);
      const edit = rows[i].querySelector('[data-change-health]');
      edit.onclick = () =>
        window.TableVitals.adjust({
          person: actor,
          nested: true,
          snapshot: () => ({ before: value(fight, actor) }),
          commit({ before }, after) {
            if (!edit.isConnected || !read() || before !== value(fight, actor)) return false;
            write(fight, actor, after);
            undo.set(id, { from: before, to: after });
            refresh();
            onChange();
            requestAnimationFrame(() => {
              if (edit.isConnected && list.open && !document.activeElement.closest('[data-roster]'))
                rows[i].scrollIntoView({ block: 'nearest' });
            });
            return true;
          },
        });
      rows[i].querySelector('[data-undo-health]').onclick = () => {
        const last = undo.get(id);
        if (last && value(fight, actor) === last.to) write(fight, actor, last.from);
        undo.delete(id);
        refresh();
        onChange();
        if (list.open && !document.activeElement.closest('[data-roster]'))
          edit.focus({ preventScroll: true });
      };
    });
    redraw = () => {
      if (area.isConnected) {
        refresh();
        onChange();
      }
    };
    return (turn) => {
      refresh();
      rows.forEach((row, i) => row.classList.toggle('current', actors[turn] === others[i]));
    };
  }
  window.EncounterHealth = {
    damage,
    damages,
    adjust,
    dirty: () => !!pending,
    store,
    entry,
    valid,
    snapshot,
    describe,
    value,
    changed,
    forget,
    mount,
  };
})();
