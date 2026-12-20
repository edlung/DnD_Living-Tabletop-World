// Only explicit saves go to disk. Keep them separate from live records, window
// history and the storage events shared with other roles. No TV entry loads this.
(() => {
  const { tell, el, storageKey } = window.AtTable;
  const { id } = window.TableSlots;
  const date = (at) => new Date(at).toLocaleString('ru-RU');
  const conflict = 'В другом окне уже сохранили партию. Сверьте новую копию.';
  const unavailable = 'Сохранения в браузере недоступны. Скачайте файл перед закрытием.';
  const database = (role) =>
    new Promise((resolve, reject) => {
      const request = indexedDB.open('ltw:offline:lighthouse:' + role, 1);
      let blocked = false;
      request.onupgradeneeded = () => request.result.createObjectStore('saves');
      request.onsuccess = () => (blocked ? request.result.close() : resolve(request.result));
      request.onerror = request.onblocked = () => {
        blocked = true;
        reject(new Error('storage'));
      };
    });
  // Compare and replace in a single transaction. If quota runs out both old
  // copies survive. No restore runs as a side effect of loading a checkpoint.
  async function access(role, change, keysOnly = false) {
    const db = await database(role);
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction('saves', change ? 'readwrite' : 'readonly');
        const store = tx.objectStore('saves');
        const read = keysOnly ? store.getAllKeys() : store.get(id);
        let value;
        read.onsuccess = () => {
          value = read.result ?? null;
          if (!change) return;
          try {
            value = change(value);
            store.put(value, id);
          } catch (error) {
            tx.abort();
            reject(error);
          }
        };
        tx.oncomplete = () => resolve(value);
        tx.onabort = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  }
  function points(value, decode) {
    if (value === null) return [];
    const saved = JSON.parse(value);
    const { valid, fields } = window.TableBackup;
    valid(fields(saved, ['version', 'items']) && saved.version === 1);
    valid(Array.isArray(saved.items) && saved.items.length > 0 && saved.items.length <= 2);
    for (const row of saved.items) {
      valid(fields(row, ['at', 'copy']) && Number.isSafeInteger(row.at) && row.at > 0);
      valid(typeof row.copy === 'string');
      decode(row.copy);
    }
    return saved.items;
  }

  function mount({
    find,
    role,
    current,
    decode,
    position,
    blocked,
    pending,
    review,
    message,
    summary,
  }) {
    const list = find('[data-saves]');
    const save = find('[data-save-here]');
    const hint = find('[data-save-hint]');
    let seen, items;
    const display = (value) => {
      items = points(value, decode);
      seen = value;
      save.disabled = pending;
      list.replaceChildren();
      hint.textContent = '';
      items.forEach(({ at, copy }, i) => {
        const button = document.createElement('button');
        button.className = 'paper-action';
        button.disabled = pending;
        button.dataset.resume = i;
        const label = (i ? 'Предыдущее' : 'Продолжить') + ' · ' + date(at);
        button.textContent = label;
        const info = document.createElement('span');
        info.textContent = position(JSON.parse(copy).data);
        button.append(info);
        button.onclick = () => {
          const source = seen;
          review({
            name: 'Сохранено здесь · ' + date(at),
            size: 0,
            text: () => copy,
            unchanged: async () => {
              const now = await access(role);
              if (source === now) return true;
              display(now);
              return false;
            },
          });
        };
        list.append(button);
      });
    };
    function failed() {
      save.disabled = true;
      hint.textContent = unavailable;
    }
    void access(role).then(display).catch(failed);
    save.onclick = async () => {
      const reason = blocked(false);
      if (reason) return message(reason);
      save.disabled = true;
      message('Сохраняем… Дождитесь подтверждения перед закрытием.');
      try {
        const copy = current();
        const at = Date.now();
        const value = await access(role, (old) => {
          if (old !== seen) throw new Error('conflict');
          const previous = items.find((item) => item.copy !== copy);
          return JSON.stringify({
            version: 1,
            items: previous ? [{ at, copy }, previous] : [{ at, copy }],
          });
        });
        display(value);
        summary();
        message('Сохранено в этом браузере · ' + date(at));
      } catch (error) {
        save.disabled = false;
        if (error?.message === 'conflict') {
          message(conflict);
          await access(role).then(display).catch(failed);
        } else message('Не удалось сохранить здесь. Прежние копии на месте. Скачайте файл.');
      }
    };
  }

  const receipt = (role) => storageKey('restored-' + role);
  function restored(role, target) {
    try {
      history.replaceState({ ...history.state, [receipt(role)]: target || true }, '');
    } catch {
      // A missing confirmation banner must not undo a successful restore.
    }
  }
  async function remind(role, paused) {
    try {
      if (paused(await access(role)) && !el('panel').open && !el('notice').textContent)
        tell('Есть сохранённый бой. Откройте «Стол мастера» → «Сохранения».');
    } catch {
      // The save panel offers file recovery when local copies are unavailable.
    }
  }
  function bind(role, open, resume, paused) {
    document.addEventListener('keydown', (event) => {
      if (
        !(event.ctrlKey || event.metaKey) ||
        event.code !== 'KeyS' ||
        event.altKey ||
        event.shiftKey ||
        event.defaultPrevented ||
        document.querySelector('dialog[open]') ||
        !el('throw')?.hidden ||
        event.target.closest('textarea,input,select,[contenteditable]')
      )
        return;
      event.preventDefault();
      open(() => el('panel').close());
    });
    const state = history.state;
    const target = state?.[receipt(role)];
    if (!target) {
      if (paused) void remind(role, paused);
      return;
    }
    try {
      Reflect.deleteProperty(state, receipt(role));
      history.replaceState(state, '');
    } catch {
      return;
    }
    if (typeof target === 'string') resume?.(target);
    tell('Копия восстановлена · ' + window.TableSlots.name());
  }
  window.TableResume = {
    occupied: (role) => access(role, null, true),
    bind,
    restored,
    mount,
    conflict,
    unavailable,
    points,
  };
})();
