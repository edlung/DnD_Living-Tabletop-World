// A table number scopes local records. The first table retains the original keys.
// The number alone may accompany a sheet invitation. Names never leave their role.
(() => {
  const params = new URLSearchParams(location.hash.slice(1));
  const sheet = !!document.getElementById('hero-card');
  const linked = sheet && !!window.opener && /^[a-f0-9]{32}$/.test(params.get('desk') ?? '');
  const prefix = 'ltw:offline:tables:' + (sheet ? 'sheet' : 'book');
  const key = prefix + ':selected';
  function get(name) {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  }
  const n = Number(
    sheet && window.TableLAN
      ? window.TableLAN.slot
      : linked
        ? params.get('slot')
        : (history.state?.[key] ?? get(key)),
  );
  const id = Number.isInteger(n) && n >= 0 && n < 6 ? n : 0;
  const scope = (name, group = id) => (group ? name + ':group' + group : name);
  const battle = (key, group = id) =>
    'ltw:offline:battle:' + (group ? 'group' + group + ':' : '') + key;
  const nameFor = (i) =>
    get(prefix + ':name:' + i)
      ?.trim()
      .slice(0, 40) || 'Партия ' + (i + 1);
  try {
    if (history.state?.[key] !== id) history.replaceState({ ...history.state, [key]: id }, '');
  } catch {
    /* Session without durable navigation. */
  }
  const label = () => {
    const name = nameFor(id);
    return name === 'Партия ' + (id + 1) ? name : '№' + (id + 1) + ' · ' + name;
  };
  const arrival = prefix + ':arrival';
  const named = (i) => localStorage.getItem(prefix + ':name:' + i) !== null;
  function arrived() {
    const state = history.state;
    if (state?.[arrival] !== id) return false;
    Reflect.deleteProperty(state, arrival);
    try {
      history.replaceState(state, '');
    } catch {
      return false;
    }
    return true;
  }
  // Some file: popups lose permission to reopen the document after the
  // owning window closes. Never edit this sheet under the next number.
  function watchReload(next, failed) {
    const timeout = setTimeout(() => {
      const state = { ...history.state };
      if (state[key] !== next) return;
      state[key] = id;
      Reflect.deleteProperty(state, arrival);
      try {
        history.replaceState(state, '');
      } catch {
        /* restricted */
      }
      failed(
        'Окно не перезагрузилось. Здесь осталась партия №' +
          (id + 1) +
          '. Для партии №' +
          (next + 1) +
          ' откройте ' +
          (sheet ? 'player.html' : 'index.html') +
          ' из папки.',
      );
    }, 2000);
    window.addEventListener('pagehide', () => clearTimeout(timeout), { once: true });
  }
  function select(
    next,
    { blocked, connected, confirmLeave },
    { welcome, name, failed = window.AtTable.tell } = {},
  ) {
    const reason = blocked(false);
    if (reason) return reason;
    if (window.TableLAN?.active())
      return sheet
        ? 'Номер партии задаёт мастер.'
        : 'Сначала закройте доступ в разделе «Устройства».';
    if ((sheet && window.TableWindows.linked) || connected?.())
      return 'Сначала закройте подключённые окна показа и листа.';
    const warning = confirmLeave?.();
    if (warning) return warning;
    const state = history.state;
    let previous;
    try {
      previous = localStorage.getItem(key);
      if (name && named(next)) return 'Номер уже занят. Откройте список заново.';
      const target = { ...state, [key]: next };
      if (welcome) target[arrival] = next;
      history.replaceState(target, '');
      localStorage.setItem(key, String(next));
      if (name) localStorage.setItem(prefix + ':name:' + next, name);
    } catch {
      try {
        history.replaceState(state, '');
        if (previous === null) localStorage.removeItem(key);
        else if (previous !== undefined) localStorage.setItem(key, previous);
      } catch {
        /* restricted */
      }
      return 'Браузер не позволяет сменить партию.';
    }
    watchReload(next, failed);
    location.reload();
    return '';
  }
  function controls(host, blocked, connected, confirmLeave) {
    const linked = sheet && window.TableWindows.linked;
    const { esc, tell } = window.AtTable;
    host.innerHTML = `<summary>Партии · ${esc(label())}</summary>
      <p>У каждой партии свои записи на этом устройстве. Первая сохраняет прежние данные. Выберите тот же номер на отдельных листах. Названия видны только в этой роли.</p>
      <label>Название этой партии<input maxlength="40" value="${esc(nameFor(id))}"></label>
      <button type="button" class="paper-action" data-rename>Сохранить название</button>
      <div class="ledger-tools">${Array.from({ length: 6 }, (_, i) => `<button class="paper-action" data-slot="${i}" ${id === i ? 'aria-current="true" disabled' : ''}>${i + 1} · ${esc(nameFor(i))}${i === id ? ' ✓' : ''}</button>`).join('')}</div>
      <p>${window.TableLAN?.role === 'player' ? 'Номер партии задаёт мастер. Чтобы сменить его, освободите место и войдите по коду новой партии.' : linked ? 'Лист открыт из книги. Смените партию в книге после закрытия листа.' : 'При смене партии это окно перезагрузится. Скачайте копию перед переносом на другое устройство.'}</p>
      ${linked ? '<button type="button" class="paper-action" data-detach hidden>Связь потеряна · Играть отдельно</button>' : ''}`;
    host.querySelector('[data-rename]').onclick = () => {
      const value = host.querySelector('input').value.trim();
      if (!value) return tell('Введите название партии.');
      try {
        localStorage.setItem(prefix + ':name:' + id, value);
        host.querySelector('summary').textContent = 'Партии · ' + label();
        host.querySelector('input').value = nameFor(id);
        host.querySelector('[aria-current]').textContent = id + 1 + ' · ' + nameFor(id) + ' ✓';
        tell('Название сохранено');
      } catch {
        tell('Не удалось переименовать партию.');
      }
    };
    host.querySelectorAll('[data-slot]').forEach((b) => {
      if (linked) b.disabled = true;
      b.onclick = () => {
        const reason = select(Number(b.dataset.slot), { blocked, connected, confirmLeave });
        if (reason) tell(reason);
      };
    });
  }
  window.TableSlots = {
    id,
    scope,
    battle,
    select,
    arrived,
    named,
    nameFor,
    name: () => nameFor(id),
    label,
    controls,
  };
})();
