// Only the book may approve an area, choose affected figures and roll.
// Drafts are scoped to an open turn. Committed results live with its action.
(() => {
  const R = window.AreaRules,
    H = window.EncounterHealth,
    L = window.ActionLedger,
    P = window.PowerRules,
    S = window.SpellRules;
  const npc = { str: 1, dex: 0, con: 1, int: -2, wis: 0, cha: -1 };
  const trained = { finn: ['str', 'con'], tess: ['dex', 'int'], asya: ['wis', 'cha'] };
  const actors = (id) => window.Lighthouse.fights[id].actors;
  const hp = (id, a, d) =>
    Object.hasOwn(trained, a.id) ? window.StrikeBook.life(a.id, d).hp : H.value(id, a);
  const prof = (by, d) => (d.growth?.[by]?.level === 5 ? 3 : 2);
  const roll = (n) => window.StrikeView.random(n);
  const field = (f) => ({
    pos: f.pieces.map(window.SightRules.index),
    cells: f.sight?.cells ?? window.SightRules.blank,
  });
  const fields = window.StrikeRules.shape,
    num = window.StrikeRules.num;
  const dice = (v, n, max) =>
    Array.isArray(v) && v.length === n && Array.from(v).every((k) => num(k, max, 1));
  let draft;
  function valid(record, n, power) {
    if (!fields(record, 'choice', 'map', 'dc', 'dice', 'rows', 'shared')) return false;
    const { choice: c, map, dc, rows } = record;
    if (
      c?.key !== 'area' ||
      !R.command(c) ||
      !num(dc, 16, 5) ||
      (c.effect?.pulse?.save && c.effect.pulse.save.dc !== dc) ||
      typeof record.shared !== 'boolean' ||
      (power && !P.spellSlot('asya', c.circle, power.rank)) ||
      !fields(map, 'pos', 'cells') ||
      !Array.isArray(map.pos) ||
      map.pos.length !== n ||
      new Set(map.pos).size !== n ||
      typeof map.cells !== 'string' ||
      !/^[0-4]{80}$/.test(map.cells) ||
      !Array.from(map.pos).every((v) => num(v, 79) && map.cells[v] !== '4') ||
      !dice(record.dice, c.count, c.die) ||
      !Array.isArray(rows)
    )
      return false;
    const aim = R.aim(map, c);
    if (aim.reason || aim.hits.length !== rows.length) return false;
    return Array.from(rows).every((t, index) => {
      const target = aim.hits[index];
      if (!t || t.i !== target.i) return false;
      if (t.out === true) return fields(t, 'i', 'out');
      return validSave(t, c.save, target.level);
    });
  }
  function validSave(t, stat, level, repeat = false) {
    if (!t) return false;
    const dex = stat === 'dex',
      physical = dex || stat === 'str';
    return (
      fields(
        t,
        'i',
        'rolls',
        'mod',
        'cover',
        'fatigue',
        'stone',
        'bound',
        'auto',
        'dodge',
        ...(Object.hasOwn(t, 'charm') ? ['charm'] : []),
      ) &&
      (!Object.hasOwn(t, 'charm') || [-2, 2].includes(t.charm)) &&
      [t.stone, t.bound, t.auto, t.dodge].every((k) => typeof k === 'boolean') &&
      (dex || (!t.bound && !t.dodge)) &&
      (physical || !t.auto) &&
      (!physical || !t.stone || t.auto) &&
      num(t.mod, 8, -5) &&
      num(t.fatigue, 6) &&
      (t.i < 3 ||
        (t.mod === npc[stat] && !t.fatigue && !t.stone && (repeat || !t.auto) && !t.bound)) &&
      t.cover === (dex ? window.SightRules.bonus(level) : 0) &&
      dice(t.rolls, t.auto ? 0 : R.mode(t) ? 2 : 1, 20)
    );
  }
  function save(desk, d, save, { i, level }, phaseHP) {
    const { id, f } = desk,
      a = actors(id)[i],
      key = a.id;
    // The previous effect may already have wounded or revived a figure
    // inside this turn's pending health update.
    const currentHP = phaseHP ?? hp(id, a, d);
    if (phaseHP === undefined && !currentHP) return { i, out: true };
    const hero = Object.hasOwn(trained, key),
      dex = save === 'dex';
    const states = hero ? window.StrikeBook.life(key, d).states.map((s) => s.toLowerCase()) : [];
    const mod = hero
      ? window.GrowthStats.forRecord(key, d).abilities.find((v) => v.key === save).modifier +
        (trained[key].includes(save) ? prof(key, d) : 0)
      : npc[save];
    const charm = window.CharmState.mods(d, key).save;
    const t = {
      i,
      ...(charm ? { charm } : {}),
      mod,
      cover: dex ? window.SightRules.bonus(level) : 0,
      fatigue: d.adventure?.camp?.people?.[key]?.fatigue ?? 0,
      stone: states.includes('окаменение'),
      auto:
        (dex || save === 'str') &&
        (!currentHP ||
          states.some((v) => ['паралич', 'оглушение', 'без сознания', 'окаменение'].includes(v))),
      bound: dex && states.includes('обездвиженность'),
      dodge: dex && L.info(id, f, i, d).dodging,
    };
    return { ...t, rolls: Array.from({ length: t.auto ? 0 : R.mode(t) ? 2 : 1 }, () => roll(20)) };
  }
  function last(id, f, who, seat) {
    const all = L.snapshot()?.[id]?.usage ?? [];
    let recent;
    for (const row of all) {
      const use = row.uses.find((v) => v.key === 'area');
      if (!use || row.round > f.round || recent?.ref > use.ref) continue;
      const r = use.detail;
      if (seat && !r.shared) continue;
      if (who !== 2 && !r.rows.some((t) => t.i === who && !t.out)) continue;
      recent = { ...use, round: row.round };
    }
    if (!recent) return null;
    const { round, ref, detail: r } = recent;
    const c = r.choice,
      damage = R.sum(r.dice);
    const caster = who === 2;
    // Never relay a different target's modifiers, health or dice.
    const rows = r.rows.flatMap((t) => {
      if (t.out) return seat || !caster ? [] : [t];
      const v = R.result(t, r.dc, damage, c.pass);
      if (t.i === who || (!seat && caster)) return [{ ...t, ...v }];
      return caster ? [{ i: t.i, ok: v.ok }] : [];
    });
    return {
      ref,
      round,
      save: c.save,
      pass: c.count ? c.pass : null,
      ...(c.effect ? { effect: c.effect } : {}),
      dc: r.dc,
      rows,
      ...(caster ? { name: c.name, at: c.at, shape: c.shape, die: c.die, dice: r.dice } : {}),
    };
  }
  function focus(id, f, live) {
    if (draft && (draft.id !== id || !live || draft.round !== f?.round || f?.turn !== 2))
      draft = null;
  }
  function view(desk, who, b, d, spells, seat) {
    const { id, f, live } = desk;
    const result = last(id, f, who, seat);
    if (!spells) return result ? { result } : null;
    const map = field(f);
    if (
      draft &&
      (!b.active ||
        b.reason ||
        !b.main ||
        S.used(b) ||
        draft.id !== id ||
        !live ||
        draft.stamp !== stamp(map, spells))
    )
      draft = null;
    return {
      map,
      live,
      dc: 8 + prof('asya', d) + spells.wis,
      names: actors(id).map((a) => a.name.split(' ')[0]),
      ...(!seat ? { out: actors(id).map((a) => !hp(id, a, d)) } : {}),
      pending: draft?.choice ?? null,
      notice: draft?.notice ?? '',
      result,
    };
  }
  const stamp = (map, v) => JSON.stringify([map, v.version, v.wis, v.focus]);
  function propose(desk, s, receipt, c, commit) {
    const prior = draft;
    draft = {
      id: desk.id,
      round: s.round,
      stamp: stamp(s.area.map, s.spells),
      choice: c,
      notice: c
        ? 'Область ждёт решения мастера'
        : receipt
          ? 'Предложение отозвано'
          : 'Мастер отклонил область',
    };
    if (receipt) {
      const err = commit({}, receipt);
      if (err) draft = prior;
      return err;
    }
    window.ActionBook.render();
    window.TableLAN?.refresh();
    return null;
  }
  function apply(desk, who, command, s, d, receipt, commit) {
    if (who !== 2 || !s.spells || !s.area?.map) return 'areaBlocked';
    if (command.key === 'areaCancel' && R.command(command)) {
      if (!s.area.pending) return 'areaStale';
      return propose(desk, s, receipt, null, commit);
    }
    if (s.tactics.occupied || window.StrikeBook.inviting()) return 'areaBusy';
    if (S.reason(s.budget, 'area')) return 'actSpent';
    const c = receipt ? command : command.choice;
    if (
      !receipt &&
      (!fields(command, 'key', 'choice', 'confirmed', 'show') ||
        command.key !== 'areaApprove' ||
        typeof command.confirmed !== 'boolean' ||
        typeof command.show !== 'boolean' ||
        (command.show && !desk.live))
    )
      return 'invalid';
    if (!R.command(c) || c.key !== 'area') return 'invalid';
    if (c.effect?.pulse?.save && c.effect.pulse.save.dc !== s.area.dc) return 'areaStale';
    if (!s.spells.slots.some((v) => v.circle === c.circle && v.left)) return 'spent';
    if (c.rounds && c.replace !== !!s.spells.focus) return 'spellReplace';
    const aim = R.aim(s.area.map, c);
    if (aim.reason) return 'areaBlocked';
    if (receipt) return s.area.pending ? 'areaStale' : propose(desk, s, receipt, c, commit);
    if (s.area.pending && JSON.stringify(s.area.pending) !== JSON.stringify(c)) return 'areaStale';
    const targets = aim.hits.filter((h) => !s.area.out[h.i]);
    if ((!targets.length || targets.some((h) => h.i < 3)) && !command.confirmed) return 'areaCheck';
    return resolve(desk, s, c, d, command.show ? aim.mask : null);
  }
  function resolve(desk, s, c, d, zone) {
    const { f, id } = desk;
    const aim = R.aim(s.area.map, c);
    const dice = Array.from({ length: c.count }, () => roll(c.die));
    const rows = aim.hits.map((t) => save(desk, d, c.save, t));
    const dc = s.area.dc,
      damage = R.sum(dice),
      count = rows.filter((t) => !t.out).length;
    const detail = { choice: c, map: s.area.map, dc, dice, rows, shared: desk.live };
    const ref = s.spells.version + 1;
    const bill = L.edit(id, f, 2, 'area', {
      ref,
      data: d,
      detail,
      dodger: rows.filter((t) => t.dodge).map((t) => t.i),
    });
    if (bill.error) return bill.error;
    let next = { ...d, seq: d.seq + 1, powers: structuredClone(d.powers ?? P.fresh()) };
    const p = next.powers.asya,
      row = p.rows[c.circle];
    row.left--;
    const note =
      c.name +
      ' · ' +
      window.SightView.cell(c.at) +
      ' · Целей ' +
      count +
      ' · ' +
      R.stats[c.save] +
      ' СЛ ' +
      dc +
      (damage ? ' · Урон ' + damage : ' · Без урона') +
      ' · ' +
      c.circle +
      ' круг · осталось ' +
      row.left +
      '/' +
      row.max;
    p.magic = { focus: c.rounds ? { name: c.name, left: c.rounds } : s.spells.focus, note };
    P.record(p, true, note);
    if (d.charms) next.charms = structuredClone(d.charms);
    const state = window.CharmState;
    state.sync(next, 0, !!c.rounds);
    if (c.effect) {
      for (const t of rows) {
        if (t.out || R.result(t, dc, damage, c.pass).ok) continue;
        const err = state.add(
          next,
          actors(id)[t.i].id,
          { ...c.effect, name: c.name, focus: !!c.rounds },
          true,
          desk,
        );
        if (err) return err;
      }
      if (c.rounds && !state.list(next).some((t) => t.focus)) {
        p.magic.focus = null;
        p.magic.note += ' · Нет затронутых целей';
      }
    }
    const patches = [];
    for (const t of rows) {
      if (t.out) continue;
      const amount = R.result(t, dc, damage, c.pass).amount;
      if (!amount) continue;
      const actor = actors(id)[t.i],
        key = actor.id;
      if (!Object.hasOwn(trained, key)) {
        const from = H.value(id, actor);
        patches.push({ actor, from, to: Math.max(0, from - amount) });
      } else {
        const life = window.StrikeBook.life(key, next);
        const change = window.SpellBook.change(
          { ...next, life: { ...next.life, [key]: life } },
          key,
          { type: 'life', op: 'damage', amount, version: life.version },
        );
        if (change.error) return change.error;
        next = change.next;
      }
    }
    const book = window.BookInventory,
      patch = patches.length ? H.damages(id, patches) : null;
    if ((patches.length && !patch) || !book.extension.valid(next)) return 'areaBlocked';
    const entries = [bill.entry, ...(patch ? [patch.entry] : []), book.extension.entry(next)];
    const frame = window.GripBook.clean(id, { ...f }, next, patches);
    if (!desk.update(frame, 'Заклинание по области', { effect: { entries, zone } }))
      return 'actSave';
    draft = null;
    patch?.after();
    book.changed();
    window.TableLAN?.refresh();
    return null;
  }
  window.AreaBook = { apply, focus, view, valid, save, validSave };
})();
