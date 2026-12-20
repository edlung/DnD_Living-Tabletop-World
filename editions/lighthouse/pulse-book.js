// Book-only turn phases. High water marks survive navigating backwards,
// reloading, and changing initiative. Previewing the next actor never rolls.
(() => {
  const S = window.CharmState,
    R = window.PulseRules;
  const { num, fields } = R;
  const fights = window.Lighthouse.fights;
  const party = (id) => fights[id].actors;
  const count = 40;
  function validEvent(e, seq) {
    if (
      !fields(
        e,
        'n',
        'name',
        'fight',
        'i',
        'round',
        'when',
        'cast',
        'shared',
        'pulse',
        'check',
        'faces',
        'stone',
        'from',
        'buffer',
        'cap',
      )
    )
      return false;
    const { n, name, fight, i, round, when, pulse: p, check, faces } = e;
    if (
      !num(n, seq, 1) ||
      !window.CharmRules.validName(name) ||
      typeof fight !== 'string' ||
      !Object.hasOwn(fights, fight) ||
      !num(i, party(fight).length - 1) ||
      !num(round, Number.MAX_SAFE_INTEGER, 1) ||
      !R.phase(when) ||
      !R.valid(p) ||
      !R.due(p, when) ||
      !Array.isArray(faces) ||
      ![e.shared, e.cast, e.stone].every((t) => typeof t === 'boolean') ||
      !num(e.cap, 999, 1) ||
      !num(e.from, e.cap) ||
      !num(e.buffer, 999) ||
      (i >= 3 && (e.cap !== party(fight)[i].hp || e.stone || e.buffer))
    )
      return false;
    if (
      p.save?.when === when
        ? check?.i !== i ||
          !window.AreaBook.validSave(check, p.save.stat, 0, true) ||
          check.stone !== e.stone ||
          (check.auto && i >= 3 && e.from > 0) ||
          (!e.from && ['str', 'dex'].includes(p.save.stat) && !check.auto)
        : check !== null
    )
      return false;
    const result = R.outcome(p, when, check, [], e.stone);
    return (
      faces.length === (result.applies && !result.blocked ? p.count : 0) &&
      Array.from(faces).every((n) => num(n, p.die, 1))
    );
  }
  function valid(s) {
    const b = s.beats;
    if (
      !fields(b, 'seen', 'events') ||
      !Array.isArray(b.events) ||
      b.events.length > count ||
      !b.seen ||
      Array.isArray(b.seen) ||
      typeof b.seen !== 'object'
    )
      return false;
    if (
      !Object.entries(b.seen).every(
        ([id, a]) =>
          Object.hasOwn(fights, id) &&
          Array.isArray(a) &&
          a.length === 2 * party(id).length &&
          Array.from(a).every((n) => num(n, Number.MAX_SAFE_INTEGER)),
      )
    )
      return false;
    return (
      Array.from(b.events).every(
        (e) => validEvent(e, s.seq) && b.seen[e.fight]?.[slot(e.i, e.when)] >= e.round,
      ) &&
      new Set(b.events.map((e) => [e.fight, e.n, e.round, e.when].join('/'))).size ===
        b.events.length
    );
  }
  const slot = (who, when) => who * 2 + Number(when === 'end');
  function attach(s, { id, f }) {
    const b = (s.beats ??= { seen: {}, events: [] });
    const order = window.Initiative.group(id).order;
    const pos = order.indexOf(f.turn);
    const seen = (b.seen[id] ??= Array(order.length * 2).fill(0));
    // Installing an effect mid-turn cannot revive an earlier phase.
    for (const [j, i] of order.entries()) {
      seen[2 * i] = Math.max(seen[2 * i], f.round - Number(j > pos));
      seen[2 * i + 1] = Math.max(seen[2 * i + 1], f.round - Number(j >= pos));
    }
  }
  function restart(s, id) {
    if (!s?.beats?.seen[id]) return false;
    s.beats.seen = Object.fromEntries(Object.entries(s.beats.seen).filter(([key]) => key !== id));
    s.beats.events = s.beats.events.filter((e) => e.fight !== id);
    return true;
  }
  function project(e, privateRoll) {
    const { n, i, round, when, name, check, pulse: p, faces, from, buffer, cap, stone } = e;
    const r = R.outcome(p, when, check, faces, stone);
    const summary = {
      n,
      to: i,
      round,
      when,
      name,
      op: p.op,
      ended: r.ended,
      applies: r.applies,
      ok: r.ok,
      blocked: r.blocked,
    };
    // A caster gets the outcome on another target, never its hit points or dice.
    if (!privateRoll) return summary;
    return {
      ...summary,
      ...r,
      check,
      pulse: p,
      faces,
      from,
      buffer,
      ...R.delta(p, r.amount, from, buffer, cap),
    };
  }
  function view(d, id, who, seat) {
    return (d.charms?.beats?.events ?? [])
      .filter(
        (e) => e.fight === id && (!seat || (e.shared && (e.i === who || (who === 2 && e.cast)))),
      )
      .slice(0, 12)
      .map((e) => project(e, !seat || who === e.i));
  }
  function advance(id, step, next, d, live) {
    const patches = [],
      H = window.EncounterHealth;
    let dirty = false;
    const members = party(id);
    const active = () => d.charms?.rows.some((t) => t.pulse && members.some((a) => a.id === t.to));
    if (step.by > 0 && active()) {
      if (!d.charms.beats.seen[id]) attach(d.charms, { id, f: step.previous });
      apply(step.previous, 'end');
      apply(next, 'start');
    }
    const clock = window.SpellBook.tick(id, next, step, d);
    if (!dirty && !clock) return { clock };
    d.seq++;
    if (!window.BookInventory.extension.valid(d)) throw new Error('turn effects');
    const changes = patches.filter((t) => t.from !== t.to);
    const patch = changes.length ? H.adjust(id, changes) : null;
    if (changes.length && !patch) throw new Error('encounter health');
    if (next.grip && dirty) {
      const after = window.GripBook.clean(id, next, d, changes);
      if (after.grip) next.grip = after.grip;
      else delete next.grip;
    }
    return {
      clock,
      entries: [window.BookInventory.extension.entry(d), ...(patch ? [patch.entry] : [])],
      after: () => {
        patch?.after();
        window.BookInventory.changed();
        window.TableLAN?.refresh();
      },
    };
    function apply(f, when) {
      const i = f.turn,
        a = members[i],
        who = a.id;
      const seen = d.charms.beats.seen[id],
        k = slot(i, when);
      if (seen[k] >= f.round) return;
      dirty = true;
      seen[k] = f.round;
      // Process the oldest effect first. Damage can break focus and cancel later ones.
      const active = S.list(d, who)
        .filter((t) => t.pulse && R.due(t.pulse, when))
        .reverse();
      for (const t of active) {
        const row = S.list(d, who).find((v) => v.n === t.n);
        if (!row) continue;
        const p = row.pulse,
          hero = i < 3;
        const life = hero ? window.StrikeBook.life(who, d) : null;
        const npc = patches.find((t) => t.actor === a);
        const from = hero ? life.hp : (npc?.to ?? H.value(id, a)),
          buffer = life?.temp ?? 0;
        const cap = hero ? window.LifeRules.limit(who, life) : a.hp;
        const stone = life?.states.some((s) => s.toLowerCase() === 'окаменение') ?? false;
        const check =
          p.save?.when === when
            ? window.AreaBook.save({ id, f }, d, p.save.stat, { i, level: 0 }, from)
            : null;
        const first = R.outcome(p, when, check, [], stone);
        const faces =
          first.applies && !first.blocked
            ? Array.from({ length: p.count }, () => window.StrikeView.random(p.die))
            : [];
        const result = R.outcome(p, when, check, faces, stone);
        const { after, temp } = R.delta(p, result.amount, from, buffer, cap);
        if (result.ended) S.clear(d, row, 'saved');
        if (after !== from || buffer !== temp) {
          if (hero) {
            const change = window.SpellBook.change(
              { ...d, life: { ...d.life, [who]: life } },
              who,
              { type: 'life', op: p.op, amount: result.amount, version: life.version },
            );
            if (change.error) throw new Error(change.error);
            d = change.next;
          } else if (npc) npc.to = after;
          else patches.push({ actor: a, from, to: after });
        }
        const history = d.charms.beats.events;
        history.unshift({
          n: t.n,
          name: t.name,
          cast: t.cast,
          fight: id,
          i,
          round: f.round,
          when,
          shared: live,
          pulse: p,
          check,
          faces,
          stone,
          from,
          buffer,
          cap,
        });
        if (history.length > count) history.length = count;
      }
    }
  }
  window.PulseBook = { valid, attach, restart, view, advance };
})();
