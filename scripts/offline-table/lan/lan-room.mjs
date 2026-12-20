// One short-lived table. No file, book storage, player notes or game engine here.
import { randomBytes, randomInt } from 'node:crypto';
import './table-data.js';
import './chart-data.js';
import { seat, forBook, forPlayer } from './lan-trade.mjs';

const token = () => randomBytes(24).toString('hex');
const code = () => String(randomInt(100000, 1000000));
const id = (n) => typeof n === 'string' && /^[0-9a-f]{32}$/.test(n);
const max = globalThis.LifeRules.maximum;
const integer = (x, limit) => Number.isInteger(x) && x >= 0 && x <= limit;
const hero = (h) => typeof h === 'string' && Object.hasOwn(max, h);
const online = (p, now) => Boolean(p && now - p.last < 5500);
function peer(role, now) {
  return { role, token: token(), last: now, queue: [], hero: null, instance: null };
}
function enqueue(p, event) {
  if (!p || p.queue.length >= 64) return false;
  p.queue.push(event);
  return true;
}
function cleanRoll(p, actor) {
  const r = p.roll;
  if (
    !id(p.id) ||
    ![3100, 7000, 15000].includes(p.duration) ||
    !r ||
    r.actor !== actor ||
    !(hero(actor) || actor === 'dm') ||
    ![4, 6, 8, 20].includes(r.sides) ||
    !Array.isArray(r.faces) ||
    !(r.faces.length === 1 || (r.sides === 6 && r.faces.length === 2)) ||
    !r.faces.every((x) => integer(x, r.sides) && x > 0) ||
    !integer(r.seed, 0xffffffff) ||
    !Number.isInteger(r.modifier) ||
    Math.abs(r.modifier) > 20 ||
    typeof r.check !== 'string' ||
    !/^[a-z-]{0,32}$/.test(r.check)
  )
    return;
  const { sides, faces, modifier, seed, check } = r;
  return {
    type: 'roll',
    id: p.id,
    duration: p.duration,
    roll: { actor, sides, faces, modifier, seed, check },
  };
}
function spot(p) {
  return (
    [p.x, p.y].every((n) => Number.isFinite(n) && n >= 0 && n <= 1) &&
    [1, 2, 3].includes(p.zoom) &&
    typeof p.marked === 'boolean'
  );
}
function display(p, ticket) {
  if (
    !id(ticket) ||
    p.ticket !== ticket ||
    !integer(p.width, 100000) ||
    !integer(p.height, 100000) ||
    typeof p.full !== 'boolean' ||
    !['clear', 'result', 'rolling'].includes(p.phase) ||
    !integer(p.waiting, 12) ||
    !(p.roll === '' || id(p.roll))
  )
    return;
  const { width, height, full, phase, waiting, roll } = p;
  return { type: 'display', ticket, width, height, full, phase, waiting, roll };
}

export function createTable(url, clock = Date.now) {
  let room, now;
  const closed = { error: 'closed' };
  const attempts = new Map();
  function clear() {
    room.view = room.focus = room.visible = null;
    room.epoch = (room.epoch ?? 0) + 1;
    room.rolls.clear();
    room.owner.queue = [];
    for (const p of room.peers.values()) p.queue = [];
  }
  function drop(p) {
    if (!p) return;
    room.peers.delete(p.token);
    if (room.tv === p) {
      room.tv = null;
      clear();
    }
  }
  function tick() {
    now = clock();
    if (!room) return;
    if (now - room.owner.last > 120000) {
      room = null;
      return;
    }
    for (const p of room.peers.values()) if (now - p.last > 300000) drop(p);
    if ((room.view || room.rolls.size) && (!online(room.owner, now) || !online(room.tv, now)))
      clear();
    for (const [k, r] of room.rolls) if (now - r.at > 210000) room.rolls.delete(k);
  }
  function open(b) {
    if (!integer(b.slot, 5)) return closed;
    if (room && online(room.owner, now)) return { error: 'occupied' };
    const player = code();
    let tv = code();
    while (tv === player) tv = code();
    room = {
      slot: b.slot,
      owner: peer('book', now),
      peers: new Map(),
      codes: { player, tv },
      rolls: new Map(),
      chart: globalThis.SeaChart.empty(),
      chartVersion: 0,
    };
    clear();
    return { token: room.owner.token };
  }
  function join(b, address) {
    if (!room || !online(room.owner, now)) return closed;
    const trial = attempts.get(address);
    if (trial && now < trial.until && trial.n >= 8) return { error: 'slow' };
    const role = ['player', 'tv'].find((r) => room.codes[r] === b.code);
    if (!role) {
      for (const [k, t] of attempts) if (t.until <= now) attempts.delete(k);
      if (attempts.size < 512)
        attempts.set(address, {
          n: (attempts.get(address)?.n ?? 0) + 1,
          until: trial?.until > now ? trial.until : now + 30000,
        });
      return { error: 'code' };
    }
    if (role === 'tv' && room.tv) return { error: 'screen' };
    if (room.peers.size >= 16) return { error: 'full' };
    const p = peer(role, now);
    if (role === 'tv') room.tv = p;
    room.peers.set(p.token, p);
    return { role, token: p.token, slot: room.slot };
  }
  function screenOn() {
    const { tv, owner } = room;
    return !!(online(owner, now) && online(tv, now) && tv.instance);
  }
  function fromPlayer(p, m) {
    if (m.type !== 'roll') return;
    const roll = cleanRoll(m, p.hero);
    if (!roll) return;
    if (
      !screenOn() ||
      room.rolls.has(roll.id) ||
      room.rolls.size >= 32 ||
      !enqueue(room.owner, { from: 'player', packet: roll })
    ) {
      enqueue(p, { type: 'roll-status', id: roll.id, phase: 'missed' });
      return;
    }
    room.rolls.set(roll.id, { at: now, source: p, packet: roll });
  }
  function fromBook(m) {
    const { tv, rolls } = room;
    if (m.type === 'roll-status' && id(m.id)) {
      const r = rolls.get(m.id);
      if (!r || !['queued', 'rolling', 'visible', 'done', 'cancelled', 'missed'].includes(m.phase))
        return;
      enqueue(r.source, { type: 'roll-status', id: m.id, phase: m.phase });
      if (['done', 'cancelled', 'missed'].includes(m.phase)) rolls.delete(m.id);
      return;
    }
    if (!screenOn()) return;
    if (m.type === 'frame' && id(m.ticket) && globalThis.TableData.frame(m.frame)) {
      if (m.frame.kind === 'idle') clear();
      room.view = { type: 'frame', frame: m.frame, ticket: m.ticket, move: m.move === true };
      room.focus = null;
    } else if (m.type === 'spot' && room.view?.frame.kind === 'map' && spot(m)) {
      room.focus = { type: 'spot', x: m.x, y: m.y, zoom: m.zoom, marked: m.marked };
    } else if (m.type === 'advance' && id(m.id)) {
      enqueue(tv, { type: 'advance', id: m.id });
    } else if (m.type === 'roll') {
      const packet = cleanRoll(m, m.roll?.actor);
      if (!packet) return;
      const r = rolls.get(m.id);
      if (r?.sent || (!r && rolls.size >= 32)) return;
      if (r && JSON.stringify(packet) !== JSON.stringify(r.packet)) return;
      if (enqueue(tv, packet)) rolls.set(m.id, { ...r, packet, at: now, sent: true });
    }
  }
  function fromTV(m) {
    let packet;
    if (m.type === 'display') packet = display(m, room.view?.ticket);
    if (m.type === 'roll-status' && id(m.id)) {
      const r = room.rolls.get(m.id);
      if (!r?.sent || !['queued', 'rolling', 'visible', 'done'].includes(m.phase)) return;
      const next = { sent: 'queued', queued: 'rolling', rolling: 'visible', visible: 'done' }[
        r.phase ?? 'sent'
      ];
      if (next !== m.phase) return;
      r.phase = next;
      if (next === 'visible') room.visible = r.packet;
      if (next === 'done') {
        if (room.visible?.id === m.id) room.visible = null;
        if (!r.source) room.rolls.delete(m.id);
      }
      packet = { type: 'roll-status', id: m.id, phase: next };
    }
    if (packet) enqueue(room.owner, { from: 'tv', packet });
  }
  function request(book, b, address = 'local') {
    tick();
    if (!b || typeof b !== 'object') return closed;
    if (book && b.action === 'open') return open(b);
    if (!book && b.action === 'join') return join(b, address);
    if (!room) return closed;
    const p = book ? room.owner : room.peers.get(b.token);
    if (!p || p.token !== b.token || !id(b.instance)) return closed;
    if (book && b.slot !== room.slot) return closed;
    // A duplicate tab inherits sessionStorage. Only the latest navigation
    // owns the seat. Polls from its predecessor cannot reclaim or drop it.
    if (p.instance && p.instance !== b.instance && !b.attach) return closed;
    if (b.action === 'leave') {
      if (book) room = null;
      else drop(p);
      return { left: true };
    }
    if (!book && !online(room.owner, now)) return { error: 'waiting' };
    if (book && b.action === 'drop') {
      const target =
        b.target === 'tv'
          ? room.tv
          : [...room.peers.values()].find((v) => v.hero && v.hero === b.target);
      drop(target);
    }
    const renewed = b.restart || p.instance !== b.instance || !online(p, now);
    if (renewed) {
      p.queue = [];
      if (book || p.role === 'tv') clear();
      p.instance = b.instance;
      if (p.role === 'tv') p.display = token();
    }
    p.last = now;
    const members = [...room.peers.values()].filter((v) => v.role === 'player');
    let error;
    if (book) {
      const chart = globalThis.SeaChart.valid(b.chart) ? b.chart : globalThis.SeaChart.empty();
      if (JSON.stringify(chart) !== JSON.stringify(room.chart)) {
        room.chart = chart;
        room.chartVersion++;
        for (const member of members) member.suggestion = null;
      }
    }
    if (p.role === 'player') {
      if (b.action === 'suggest') {
        const dest = b.destination;
        if (
          !p.hero ||
          p.hero !== b.hero ||
          b.chartVersion !== room.chartVersion ||
          (dest !== null &&
            (!integer(dest, room.chart.sites.length - 1) || dest === room.chart.route.at(-1)))
        )
          error = 'destination';
        else p.suggestion = dest;
      }
      if (b.action === 'pick') {
        if (p.order || !hero(b.hero) || members.some((v) => v !== p && v.hero === b.hero))
          error = 'taken';
        else {
          if (p.hero !== b.hero) p.suggestion = null;
          seat(p);
          p.hero = b.hero;
        }
      }
    }
    if (!renewed && Array.isArray(b.packets)) {
      for (const m of b.packets.slice(0, 64)) {
        if (!m || typeof m !== 'object') continue;
        if (book) fromBook(m);
        else if (p.role === 'tv') fromTV(m);
        else fromPlayer(p, m);
      }
    }
    const messages = p.queue.splice(0);
    const active = screenOn();
    if (book)
      return {
        messages,
        url,
        codes: room.codes,
        trade: forBook(room, b, members),
        proposals: members
          .filter((m) => m.hero && Number.isInteger(m.suggestion) && online(m, now))
          .map((m) => ({
            by: m.hero,
            destination: m.suggestion,
            name: room.chart.sites[m.suggestion].name,
          })),
        renewed: Boolean(renewed),
        display: active ? room.tv.display : null,
        screen: !!room.tv,
        players: members
          .filter((v) => v.hero)
          .map((v) => ({
            hero: v.hero,
            hp: room.inventory?.life?.[v.hero]?.hp ?? max[v.hero],
            online: online(v, now),
          })),
      };
    const state = {
      messages,
      view: active ? room.view : null,
      focus: active ? room.focus : null,
      owner: room.owner.instance,
      epoch: room.epoch,
    };
    if (p.role === 'tv') {
      const kind = state.view?.frame.kind;
      const weather = globalThis.WeatherRules.project(room.inventory?.adventure, kind);
      if (weather) state.weather = weather;
      const sign = globalThis.RoadRules.project(room.inventory?.adventure, kind);
      if (sign) state.road = sign;
      return kind === 'map' ? { ...state, chart: room.chart } : state;
    }
    return {
      ...state,
      active,
      visible: room.visible,
      hero: p.hero,
      ...(p.hero
        ? { chart: room.chart, chartVersion: room.chartVersion, suggestion: p.suggestion ?? null }
        : {}),
      trade: forPlayer(room, p, b),
      error,
      occupied: members.filter((v) => v !== p && v.hero).map((v) => v.hero),
    };
  }
  function allows(ticket, path) {
    tick();
    const v = room?.view;
    if (!v || v.ticket !== ticket || !screenOn()) return false;
    const f = v.frame;
    if (f.kind === 'idle') return false;
    return (
      path === globalThis.TableData.asset(f) ||
      (f.kind === 'battle' && f.pieces.some((q) => path === 'art/portrait-' + q.portrait + '.webp'))
    );
  }
  return { request, allows };
}
