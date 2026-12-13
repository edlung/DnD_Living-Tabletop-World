// A physical second display is a window opened from this table. file: pages
// have opaque origins, so verify the opener, role and per-role invitation.
(() => {
  const roles = ['player', 'tv'];
  const origin = location.protocol === 'file:' ? '*' : location.origin;
  const localOrigin = (value) =>
    value === (location.protocol === 'file:' ? 'null' : location.origin);
  const nonce = () =>
    Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) =>
      n.toString(16).padStart(8, '0'),
    ).join('');
  const invitation = new URLSearchParams(location.hash.slice(1)).get('desk');
  const linked = Boolean(window.opener && /^[a-f0-9]{32}$/.test(invitation ?? ''));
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
      if (p.port && p.instance === m.instance && p.win === e.source) return;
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
        }
    }, 700);
    return {
      open,
      active,
      send,
      focus: (role) => {
        if (active(role)) peers.get(role).win.focus();
      },
    };
  }
  function join(role, receive, disconnected) {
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
    const instance = nonce();
    function detach() {
      if (!port) return;
      port.close();
      port = null;
      disconnected?.();
    }
    function knock() {
      if (!window.opener || window.opener.closed) return detach();
      window.opener.postMessage(
        { type: 'table-ready', role, ticket: invitation, instance },
        origin,
      );
    }
    window.addEventListener('message', (e) => {
      if (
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
        if (port === receiver) receive(data);
      };
    });
    knock();
    // Rebind if the master reloads while the TV is still displaying a frame.
    const timer = setInterval(knock, 1000);
    window.addEventListener('pagehide', () => clearInterval(timer), { once: true });
    return {
      send(packet) {
        if (!port || !window.opener || window.opener.closed) return false;
        port.postMessage(packet);
        return true;
      },
    };
  }
  window.TableWindows = { host, join, linked, nonce };
})();
