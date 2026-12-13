(() => {
  const icon = window.shelfIcon;
  const esc = (value) =>
    String(value ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const el = (id) => document.getElementById(id);
  const store =
    'ltw:offline:lighthouse:1:' +
    (window.TableSlots?.id ? 'group' + window.TableSlots.id + ':' : '');
  const storageKey = (key) => store + key;
  // Serialize related writes across same-origin windows, including backup restores.
  const outstanding = new Set();
  const scope = storageKey(el('hero-card') ? 'sheet' : 'book');
  const marker = scope + ':revision:';
  function revision() {
    try {
      const n = Number(localStorage.getItem(marker));
      return Number.isSafeInteger(n) && n >= 0 ? n : 0;
    } catch {
      return 0;
    }
  }
  // WebKit can grant the lock before a file: tab sees the previous
  // localStorage writes. Advertise only a revision, never the saved data.
  // A new writer must see that revision before reading the user's values.
  async function synchronized(locks, commit, cancel) {
    const { held } = await locks.query();
    let expected = 0;
    for (const lock of held) {
      if (lock.name.startsWith(marker))
        expected = Math.max(expected, Number(lock.name.slice(marker.length)) || 0);
    }
    const deadline = performance.now() + 1200;
    while (revision() < expected) {
      if (performance.now() > deadline) {
        cancel();
        tell('Другое окно ещё сохраняет изменения. Повторите действие.');
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 8));
    }
    commit();
    const next = Math.max(Date.now(), revision() + 1);
    try {
      localStorage.setItem(marker, String(next));
    } catch {
      return;
    }
    // Hold the marker independently for overlapping operations only. The
    // primary lock is released as soon as the marker is visible to peers.
    await new Promise((resolve) => {
      void locks
        .request(marker + next, () => {
          resolve();
          return new Promise((release) => setTimeout(release, 1500));
        })
        .catch(resolve);
    });
  }
  function exclusive(change, flushOnExit = true) {
    if (!navigator.locks) return change();
    let done = false;
    const commit = () => {
      if (done) return;
      done = true;
      outstanding.delete(commit);
      change();
    };
    if (flushOnExit) outstanding.add(commit);
    function cancel() {
      done = true;
      outstanding.delete(commit);
    }
    return navigator.locks
      .request(scope, () => synchronized(navigator.locks, commit, cancel))
      .catch((error) => {
        if (done) throw error;
        // Storage-restricted browsers can also refuse Web Locks.
        commit();
      });
  }
  // Reload can cancel a lock request before its first callback. Finish explicit
  // saves once, reading the latest values again. Never run a pending import here.
  window.addEventListener('pagehide', () => {
    for (const commit of outstanding) commit();
  });
  function watchSaved(refresh) {
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    window.addEventListener('storage', refresh);
    document.addEventListener('visibilitychange', refresh);
    // WebKit sometimes updates file: storage without dispatching the event to the older tab.
    setInterval(refresh, 1200);
  }
  function read(key) {
    try {
      return JSON.parse(localStorage.getItem(storageKey(key)));
    } catch {
      return null;
    }
  }
  function write(key, value) {
    try {
      const done = window.TableVault?.saving(key);
      localStorage.setItem(storageKey(key), JSON.stringify(value));
      done?.();
      return true;
    } catch {
      tell('Браузер разрешает хранить изменения только до закрытия окна.');
      return false;
    }
  }
  let timer;
  function tell(message) {
    const notice = el('panel')?.open ? el('panel').querySelector('.panel-feedback') : el('notice');
    clearTimeout(timer);
    notice.textContent = message;
    timer = setTimeout(() => {
      notice.textContent = '';
    }, 5500);
  }
  function panel(title, body) {
    const dialog = el('panel');
    el('notice').textContent = '';
    dialog.innerHTML = `<header class="panel-head"><h2 id="panel-title">${esc(title)}</h2><button class="icon-button" aria-label="Закрыть" data-dismiss>${icon('close')}</button></header><div class="panel-body">${body}<p class="panel-feedback" role="status"></p></div>`;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('[data-dismiss]').onclick = () => dialog.close();
    return dialog;
  }
  el('panel')?.addEventListener('click', (e) => {
    if (e.target === el('panel')) {
      const r = e.target.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        e.target.close();
    }
  });
  document.querySelectorAll('[data-glyph]').forEach((node) => {
    node.innerHTML = icon(node.dataset.glyph);
  });
  const signed = (n) => (n < 0 ? '−' + Math.abs(n) : '+' + n);
  el('panel')?.addEventListener('close', () => {
    if (!el('panel').open) el('panel').replaceChildren();
  });
  window.AtTable = {
    el,
    esc,
    icon,
    panel,
    tell,
    read,
    write,
    storageKey,
    signed,
    exclusive,
    watchSaved,
  };
})();
