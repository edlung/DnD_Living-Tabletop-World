// A physical second display is a window opened from this table. file: pages
// have opaque origins, so verify the opener, role and per-role invitation.
(() => {
  const lan = window.TableLAN;
  const roles = ['player', 'tv'];
  const origin = location.protocol === 'file:' ? '*' : location.origin;
  const localOrigin = (value) =>
    value === (location.protocol === 'file:' ? 'null' : location.origin);
  const nonce = () =>
    Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) =>
      n.toString(16).padStart(8, '0'),
    ).join('');
  const invitation = new URLSearchParams(location.hash.slice(1)).get('desk');
  let linked = Boolean(window.opener && /^[a-f0-9]{32}$/.test(invitation ?? ''));
  function ticket(role) {
    const key = window.TableSlots.scope('ltw:offline:window:' + role);
    try {
      const saved = sessionStorage.getItem(key);
      if (/^[a-f0-9]{32}$/.test(saved ?? '')) return saved;
      const value = nonce();
      sessionStorage.setItem(key, value);
      return value;
    } catch {
      return nonce();
    }
  }
  function host(allowed, { ready, message, changed, closed, opening }) {
    const peers = new Map(allowed.map((role) => [role, { ticket: ticket(role) }]));
    const active = (role) => {
      const p = peers.get(role);
      return Boolean(p?.win && !p.win.closed);
    };
    const bound = (role) => active(role) && !!peers.get(role)?.port;
    function send(role, packet) {
      const p = peers.get(role);
      if (!active(role) || !p.port) return false;
      p.port.postMessage(packet);
      return true;
    }
    function open(role) {
      if (!peers.has(role)) return false;
      if (active(role)) return true;
      const p = peers.get(role);
      p.port?.close();
      p.port = null;
      opening?.(role);
      p.win = window.open(
        `${role}.html#desk=${p.ticket}${role === 'player' && window.TableSlots.id ? '&slot=' + window.TableSlots.id : ''}`,
        `ltw-${role}-${p.ticket}`,
        'popup,width=1120,height=780',
      );
      if (!p.win)
        window.AtTable.tell(
          'Окно не открылось. Разрешите всплывающие окна для этого стола и повторите.',
        );
      changed?.();
      return active(role);
    }
    window.addEventListener('message', (e) => {
      const m = e.data;
      if (!localOrigin(e.origin) || !e.source || m?.type !== 'table-ready') return;
      const p = peers.get(m.role);
      if (!p || e.source.closed || m.ticket !== p.ticket || (active(m.role) && p.win !== e.source))
        return;
      p.seen = Date.now();
      if (p.port && p.instance === m.instance && p.win === e.source) {
        if (m.role === 'player') send('player', { type: 'table-alive' });
        return;
      }
      const rebound = Boolean(p.port);
      p.port?.close();
      const channel = new MessageChannel();
      p.win = e.source;
      p.instance = m.instance;
      p.port = channel.port1;
      p.port.onmessage = ({ data }) => {
        if (p.port === channel.port1 && active(m.role)) message?.(m.role, data);
      };
      e.source.postMessage({ type: 'table-bind', ticket: p.ticket }, origin, [channel.port2]);
      ready?.(m.role, rebound);
      changed?.();
    });
    setInterval(() => {
      for (const [role, p] of peers)
        if (p.win?.closed) {
          p.port?.close();
          p.win = p.port = null;
          closed?.(role);
          changed?.();
        } else if (role === 'player' && p.port && Date.now() - p.seen > 6500) {
          p.port.close();
          p.port = null;
          changed?.();
        }
    }, 700);
    const local = {
      open,
      active,
      bound,
      send,
      focus: (role) => {
        if (active(role)) peers.get(role).win.focus();
      },
    };
    return lan?.host ? lan.host(local, { ready, message, changed, closed, opening }) : local;
  }
  function join(role, receive, disconnected, state) {
    if (lan?.join) return lan.join(role, receive, disconnected, state);
    if (!linked || !roles.includes(role)) return { send: () => false };
    // Linked receivers need neither the opener's invitations nor the
    // per-encounter layouts a browser may have cloned into the child.
    try {
      for (const key of Object.keys(sessionStorage)) {
        if (/^ltw:offline:(?:battle:|window:|projected(?:$|:))/.test(key))
          sessionStorage.removeItem(key);
      }
    } catch {
      // The live connection also works without session storage.
    }
    let port;
    let seen = Date.now();
    let status = 'waiting';
    function update(next) {
      if (status === next) return;
      status = next;
      state?.(status);
    }
    let instance = nonce();
    function detach() {
      if (!port) return;
      port.close();
      port = null;
      disconnected?.();
    }
    function knock() {
      if (!linked) return;
      const closed = !window.opener || window.opener.closed;
      if (closed || (role === 'player' && Date.now() - seen > 5000)) {
        if (!closed && port) instance = nonce();
        detach();
        update('lost');
        if (closed) return;
      }
      window.opener.postMessage(
        { type: 'table-ready', role, ticket: invitation, instance },
        origin,
      );
    }
    window.addEventListener('message', (e) => {
      if (
        !linked ||
        e.source !== window.opener ||
        !localOrigin(e.origin) ||
        e.data?.type !== 'table-bind' ||
        e.data.ticket !== invitation ||
        !e.ports[0]
      )
        return;
      detach();
      const receiver = e.ports[0];
      port = receiver;
      receiver.onmessage = ({ data }) => {
        if (port !== receiver) return;
        if (role === 'player') {
          seen = Date.now();
          update('online');
          if (data?.type === 'table-alive') return;
        }
        receive(data);
      };
    });
    // Let the sheet finish binding its controls before reporting a lost opener.
    queueMicrotask(knock);
    // Rebind if the master reloads while the TV is still displaying a frame.
    const timer = setInterval(knock, 1000);
    window.addEventListener('pagehide', () => clearInterval(timer), { once: true });
    return {
      leave() {
        if (role !== 'player' || status !== 'lost') return false;
        try {
          history.replaceState(history.state, '', location.href.split('#')[0]);
        } catch {
          return false;
        }
        linked = false;
        clearInterval(timer);
        detach();
        update('solo');
        return true;
      },
      send(packet) {
        if (!port || !window.opener || window.opener.closed) return false;
        port.postMessage(packet);
        return true;
      },
    };
  }
  window.TableWindows = {
    host,
    join,
    get linked() {
      return lan?.linked?.() ?? linked;
    },
    nonce,
  };
})();
