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
  const n = Number(linked ? params.get('slot') : (history.state?.[key] ?? get(key)));
  const id = Number.isInteger(n) && n >= 0 && n < 6 ? n : 0;
  const scope = (name) => (id ? name + ':group' + id : name);
  const battle = (key) => 'ltw:offline:battle:' + (id ? 'group' + id + ':' : '') + key;
  const nameFor = (i) =>
    get(prefix + ':name:' + i)
      ?.trim()
      .slice(0, 40) || 'Партия ' + (i + 1);
  try {
    if (history.state?.[key] !== id) history.replaceState({ ...history.state, [key]: id }, '');
  } catch {
    /* Session without durable navigation. */
  }
  function controls(host, blocked, connected) {
    const { esc, tell } = window.AtTable;
    host.innerHTML = `<summary>Партии · ${esc(nameFor(id))}</summary>
      <p>У каждой партии свои записи на этом устройстве. Первая сохраняет прежние данные. Выберите тот же номер на отдельных листах. Названия видны только в этой роли.</p>
      <label>Название этой партии<input maxlength="40" value="${esc(nameFor(id))}"></label>
      <button type="button" class="paper-action" data-rename>Сохранить название</button>
      <div class="ledger-tools">${Array.from({ length: 6 }, (_, i) => `<button class="paper-action" data-slot="${i}" ${id === i ? 'aria-current="true" disabled' : ''}>${i + 1} · ${esc(nameFor(i))}${i === id ? ' ✓' : ''}</button>`).join('')}</div>
      <p>${linked ? 'Лист открыт из книги. Смените партию в книге после закрытия листа.' : 'При смене партии это окно перезагрузится. Скачайте копию перед переносом на другое устройство.'}</p>`;
    host.querySelector('[data-rename]').onclick = () => {
      const value = host.querySelector('input').value.trim();
      if (!value) return tell('Введите название партии.');
      try {
        localStorage.setItem(prefix + ':name:' + id, value);
        controls(host, blocked, connected);
        tell('Название сохранено');
      } catch {
        tell('Не удалось переименовать партию.');
      }
    };
    host.querySelectorAll('[data-slot]').forEach((b) => {
      if (linked) b.disabled = true;
      b.onclick = () => {
        const reason = blocked(false);
        if (reason) return tell(reason);
        if (linked || connected?.())
          return tell('Сначала закройте подключённые окна показа и листа.');
        const next = Number(b.dataset.slot);
        try {
          history.replaceState({ ...history.state, [key]: next }, '');
          localStorage.setItem(key, String(next));
        } catch {
          try {
            history.replaceState({ ...history.state, [key]: id }, '');
          } catch {
            /* restricted */
          }
          return tell('Браузер не позволяет сменить партию.');
        }
        location.reload();
      };
    });
  }
  window.TableSlots = { id, scope, battle, name: () => nameFor(id), controls };
})();
