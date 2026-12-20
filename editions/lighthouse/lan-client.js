// Injected only by the optional LAN launcher. File editions have no fetch calls.
(() => {
  const role = document.documentElement.dataset.lan;
  const book = role === 'book';
  const key = book ? 'ltw:hosting' : 'ltw:invitation';
  let session = null;
  try {
    session = JSON.parse(sessionStorage.getItem(key));
  } catch {
    /* no saved invitation */
  }
  if (!book && session?.role !== role) {
    location.replace('./');
    return;
  }
  let instance,
    handle,
    inFlight,
    initial = true,
    restart = false,
    urgent = false,
    buffer = [],
    callbacks,
    job,
    since,
    ended = false;
  const nextInstance = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (c) =>
      c.toString(16).padStart(2, '0'),
    ).join('');
  const active = () => !!session;
  async function post(data) {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 3000);
    try {
      const r = await fetch('link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: ctrl.signal,
      });
      if (!r.ok) throw new Error('offline');
      return await r.json();
    } finally {
      clearTimeout(timeout);
    }
  }
  async function begin(slot) {
    const data = await post({ action: 'open', slot });
    if (!data.token) throw new Error('occupied');
    session = { token: data.token, slot, role };
    try {
      sessionStorage.setItem(key, JSON.stringify(session));
    } catch {
      /* current page only */
    }
    instance = nextInstance();
    ended = false;
    initial = true;
    schedule(0);
  }
  function schedule(delay = 450) {
    if (!session || ended) return;
    clearTimeout(handle);
    if (inFlight) {
      urgent = true;
      return;
    }
    handle = setTimeout(tick, delay);
  }
  function finish() {
    clearTimeout(handle);
    ended = true;
    buffer = [];
    since = 0;
    job?.resolve(null);
    job = null;
    session = null;
    try {
      sessionStorage.removeItem(key);
    } catch {
      /* restricted */
    }
  }
  async function tick() {
    if (inFlight || !session || ended) return;
    inFlight = true;
    const pending = job;
    job = null;
    const batch = buffer.splice(0);
    let result;
    try {
      const data = await post({
        instance,
        attach: initial,
        restart,
        slot: session.slot,
        token: session.token,
        packets: batch,
        ...callbacks.snapshot?.(),
        ...pending?.data,
      });
      result = data;
      initial = restart = false;
      if (data.left || data.error === 'closed') {
        finish();
        callbacks.lost(true);
      } else if (data.error === 'waiting') {
        since = 0;
        callbacks.lost(false);
      } else {
        since = Date.now();
        callbacks.update(data);
      }
    } catch (error) {
      // Only transport failures are retried. Surface local rendering errors.
      if (result) throw error;
      buffer = [];
      restart = true;
      since = 0;
      callbacks.lost(false);
    } finally {
      pending?.resolve(result);
      inFlight = false;
      const delay = urgent ? 0 : result ? 450 : 1100;
      urgent = false;
      schedule(delay);
    }
  }
  function attach(events) {
    callbacks = events;
    instance = nextInstance();
    schedule(0);
  }
  function command(data) {
    if (!session || job || ended) return Promise.resolve(null);
    return new Promise((resolve) => {
      job = { data, resolve };
      schedule(0);
    });
  }
  function send(message) {
    if (!session || ended || buffer.length >= 64 || !since || Date.now() - since > 5500)
      return false;
    buffer.push(message);
    schedule(0);
    return true;
  }
  window.addEventListener('online', () => schedule(0));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) schedule(0);
  });
  window.addEventListener('offline', () => {
    if (active()) {
      since = 0;
      buffer = [];
      restart = true;
      callbacks.lost(false);
    }
  });
  window.TableLAN = {
    role,
    slot: session?.slot,
    active,
    begin,
    attach,
    command,
    send,
    refresh: () => schedule(0),
  };
})();
