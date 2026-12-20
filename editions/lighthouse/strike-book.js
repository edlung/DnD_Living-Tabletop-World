// Only the active book may roll for the table or settle a pending hit.
(() => {
  const J = window.StrikeJournal,
    S = window.StrikeRules,
    book = window.BookInventory,
    health = window.EncounterHealth;
  const { result, absorb } = S;
  let active, invitation;
  const here = () =>
    !!active && active.panel.open && !!active.panel.querySelector('[data-strike-open]');
  const notify = () => {
    window.dispatchEvent(new Event('strike-change'));
    window.TableLAN?.refresh();
  };
  function focus(panel, fight, frame, live) {
    const next = fight
      ? {
          panel,
          frame,
          fight,
          turn: frame.turn,
          round: frame.round,
          live,
          positions: JSON.stringify([frame.pieces, frame.sight?.cells]),
        }
      : null;
    if (
      !next ||
      !active ||
      active.panel !== panel ||
      ['fight', 'round', 'turn', 'positions', 'live'].some((k) => active[k] !== next[k])
    )
      invitation = null;
    active = next;
  }
  function dismiss(panel) {
    if (active?.panel !== panel) return;
    window.ReachBook.focus(null);
    active = invitation = null;
    notify();
  }
  const life = (id, d) => d.life?.[id] ?? window.BookLife.seed(id);
  function vitals(a, d) {
    if (!J.hero(a))
      return {
        hp: health.value(active.fight, a),
        temp: 0,
        version: 0,
        ac: a.ac + window.CharmState.mods(d, a.id).ac,
      };
    const { hp, temp, version } = life(a.id, d);
    return { hp, temp, version, ac: window.GrowthStats.forRecord(a.id, d).ac };
  }
  function arms(source, d) {
    if (J.hero(source))
      return window.StrikeView.weapons(window.GrowthStats.forRecord(source.id, d));
    const { action, damage } = source;
    const hit = Number(action?.match(/([+-]\d+) к попаданию/u)?.[1]);
    if (!damage) return [];
    const { count, sides, bonus } = damage;
    const m = window.CharmState.mods(d, source.id);
    const profile = { hit: hit + m.hit, count, sides, bonus: bonus + m.damage };
    return S.weapon(profile)
      ? [{ id: 0, kind: 'melee', name: action.split(' · ')[0], profile }]
      : [];
  }
  const Rindex = (f, i) => window.SightRules.index(f.pieces[i]);
  function scene(d = book.state(), responder) {
    if (!d || !here() || health.dirty()) return null;
    try {
      health.snapshot();
    } catch {
      return null;
    }
    const { fight, round, frame, positions, live } = active;
    const queue = window.ReachBook.current();
    const held = pending();
    const saved = held?.exit && held.fight === fight ? held : null;
    const edge = saved
      ? { who: saved.turn, from: saved.path.ray.b, to: saved.exit.to }
      : queue?.event;
    const armed = held?.prepared && held.fight === fight ? held : null;
    const prepared = armed?.turn ?? responder;
    if (prepared !== undefined && (edge || prepared === frame.turn)) return null;
    const turn = edge?.who ?? prepared ?? frame.turn;
    const at = Rindex(frame, frame.turn);
    if (saved && (saved.target !== frame.turn || saved.exit.at !== at || saved.round !== round))
      return null;
    const position = edge ? window.ReachBook.at(frame, frame.turn, edge.from) : frame;
    const { actors } = window.Lighthouse.fights[fight];
    const source = actors[turn];
    const living = actors.flatMap((a, index) => {
      if (J.hero(a) === J.hero(source) || (edge && index !== frame.turn)) return [];
      const stats = vitals(a, d);
      return stats.hp ? [{ index, name: a.name, ...stats }] : [];
    });
    let targets = window.SightRules.paths(
      position,
      turn,
      living,
      window.WeatherRules.current(d.adventure),
    );
    targets = window.TacticBook.effects(fight, frame, turn, targets, d);
    let weapons = arms(source, d);
    const from = vitals(source, d);
    const actions = window.ActionLedger.info(fight, frame, turn, d);
    const exit = edge ? { at, to: edge.to } : null;
    if (prepared !== undefined) {
      const hold = armed ?? window.TacticRules.held(actions);
      if (!hold || hold.task) return null;
      actions.canAttack = !!(!held && actions.reaction);
      targets = targets.filter((t) => t.index === hold.target);
      weapons = weapons.filter((w) => w.id === hold.weapon);
    }
    if (edge) {
      const ray = targets[0]?.ray;
      const H = window.ReachRules;
      const distance = ray ? window.SightRules.distance(ray.a, ray.b) : 0;
      const reach = H.range(weapons);
      weapons = ray ? H.weapons(weapons, distance) : [];
      actions.canAttack = !!(
        queue &&
        !saved &&
        !queue.declined &&
        actions.reaction &&
        weapons.length &&
        reach === edge.ft &&
        distance <= reach &&
        window.SightRules.distance(ray.a, edge.to) > reach &&
        window.ReachBook.seen(fight, frame, turn, d, ray)
      );
    }
    const stamp = JSON.stringify([
      fight,
      round,
      turn,
      positions,
      prepared,
      exit,
      live,
      targets,
      from,
      weapons,
      actions.canAttack,
      actions.extra,
      actions.main,
    ]);
    return {
      fight,
      round,
      turn,
      source,
      from,
      targets,
      weapons,
      live,
      stamp,
      actions,
      exit,
      prepared: prepared !== undefined,
    };
  }
  const possible = (c) => !!(c?.from.hp && c.weapons.length && c.targets.length);
  const serial = (log) => log[0]?.n ?? 0;
  function pending(log = J.read()) {
    return log?.[0]?.status === 'waiting' ? log[0] : null;
  }
  function matches(row, c) {
    if (!possible(c) || c.fight !== row.fight || row.round !== c.round || row.turn !== c.turn)
      return false;
    const aim = c.targets.find((t) => t.index === row.target);
    const arm = c.weapons.find((w) => w.id === row.weapon);
    return !!(
      aim &&
      arm &&
      (row.exit ? c.exit?.to === row.exit.to && c.exit.at === row.exit.at : !c.exit) &&
      (row.path
        ? row.path.kind === arm.kind &&
          window.SightRules.same(row.path.ray, aim.ray) &&
          aim.ac + window.SightRules.bonus(aim.ray.level) === row.roll.ac
        : aim.ac === row.roll.ac) &&
      aim.hp === row.hp &&
      aim.temp === row.temp &&
      aim.version === row.version &&
      arm.name === row.name &&
      ['count', 'sides', 'bonus', 'hit'].every((k) => arm.profile[k] === row.roll.profile[k])
    );
  }
  function offered(c, log) {
    if (!invitation) return null;
    if (
      !log ||
      !possible(c) ||
      !c.actions.canAttack ||
      c.stamp !== invitation.stamp ||
      serial(log) !== invitation.n ||
      pending(log)
    )
      invitation = null;
    return invitation;
  }
  function invite(stamp, n, adv, extra) {
    const c = scene(),
      log = J.read();
    if (
      !log ||
      !possible(c) ||
      !c.actions.canAttack ||
      !J.hero(c.source) ||
      (c.exit && !c.live) ||
      !window.TableLAN?.active() ||
      stamp !== c.stamp ||
      serial(log) !== n ||
      pending(log) ||
      !S.num(adv, 1, -1) ||
      !S.num(extra, 20, -20)
    )
      return 'strikeExpired';
    const token = Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
      x.toString(16).padStart(2, '0'),
    ).join('');
    invitation = { stamp, n, token, adv, extra };
    notify();
    return null;
  }
  function withdraw() {
    invitation = null;
    notify();
  }
  function packet() {
    const log = J.read();
    if (!log) return null;
    const out = {};
    if (invitation) {
      const c = scene(),
        offer = offered(c, log);
      if (offer) {
        const { token, adv, extra } = offer;
        out[c.source.id] = {
          offer: {
            token,
            round: c.round,
            ...(c.exit ? { exit: c.exit.to } : {}),
            adv,
            extra,
            targets: c.targets.map(({ index, name, ray, effects }) => ({
              index,
              name,
              ray,
              ...(effects ? { effects } : {}),
            })),
          },
        };
      }
    }
    // A receipt is personal. Only a hero's own defense may accompany their receipt.
    for (const row of log) {
      if (!row.shared) continue;
      const { source, target } = J.names(row);
      const id = J.hero(source) ? source.id : target.id;
      const item = (out[id] ??= {});
      if (item.receipt) continue;
      const { n, round, status, roll } = row;
      item.receipt = {
        n,
        round,
        status,
        actor: source.name,
        ...(row.exit ? { exit: row.exit.to } : {}),
        ...(row.prepared ? { prepared: true } : {}),
        ...(row.path?.effects ? { effects: row.path.effects } : {}),
        target: target.name,
        index: row.target,
        ...(row.path
          ? {
              distance: window.SightRules.distance(row.path.ray.a, row.path.ray.b),
              cover: window.SightRules.bonus(row.path.ray.level),
              mode: row.roll.adv,
            }
          : {}),
        dice: roll.dice,
        hits: roll.hits,
        bonus: roll.hits.length ? roll.profile.bonus : 0,
        ...(J.hero(target) ? { ownDefense: roll.ac } : {}),
        absorbed: status === 'done' && J.hero(target) ? Math.min(row.temp, result(roll).damage) : 0,
        ...result(roll),
      };
    }
    return Object.keys(out).length ? out : null;
  }
  function save(log, inventory, patch, charge) {
    if (!J.extension.valid(log) || (inventory && !book.extension.valid(inventory)))
      return 'strikeSave';
    const plan = [J.extension.entry(log)];
    if (inventory) plan.push(book.extension.entry(inventory));
    if (patch) plan.push(patch.entry);
    if (charge) plan.push(charge);
    try {
      const done = window.TableVault.before(
        log[0].prepared ? 'Подготовленная атака' : log[0].exit ? 'Провоцированная атака' : 'Атака',
      );
      window.TableBackup.apply(plan);
      done?.();
    } catch (err) {
      return err.message === 'rollback' ? 'strikeRollback' : 'strikeSave';
    }
    invitation = null;
    patch?.after();
    if (inventory) book.changed();
    notify();
    return null;
  }
  function create(c, log, draft, inventory) {
    if (pending(log)) return 'strikePending';
    if (!possible(c) || draft.stamp !== c.stamp || draft.n !== serial(log)) return 'strikeExpired';
    if (!c.actions.canAttack) return 'actSpent';
    const w = c.weapons.find((w) => w.id === draft.weapon),
      aim = c.targets.find((a) => a.index === draft.target);
    if (!w || !aim) return 'strikeMissing';
    const { hp, temp, version, ac, ray } = aim;
    const path = {
      kind: w.kind,
      ray,
      manual: draft.adv,
      ...(aim.effects ? { effects: aim.effects } : {}),
    };
    const p = window.SightRules.plan(ray, w.kind, draft.adv, aim.effects);
    if (p.blocked) return 'strikeBlocked';
    const charge = window.ActionLedger.edit(
      c.fight,
      active.frame,
      c.turn,
      c.prepared ? 'release' : c.exit ? 'opportunity' : 'attack',
      { helper: aim.helper, dodger: aim.effects?.dodge ? aim.index : undefined },
    );
    if (charge.error) return charge.error;
    let roll;
    try {
      roll = S.roll(
        w.profile,
        ac + p.bonus,
        draft.extra,
        p.adv,
        window.StrikeView.random,
        draft.manual,
      );
    } catch {
      return 'strikeMissing';
    }
    const row = {
      n: serial(log) + 1,
      fight: c.fight,
      round: c.round,
      turn: c.turn,
      ...(c.exit ? { exit: c.exit } : {}),
      ...(c.prepared ? { prepared: true } : {}),
      target: aim.index,
      weapon: w.id,
      name: w.name,
      path,
      roll,
      hp,
      temp,
      version,
      ...window.CharmState.armor(c.fight, aim.index, ac),
      player: !!inventory,
      shared: !!inventory || !!draft.shared,
      status: result(roll).damage ? 'waiting' : 'done',
    };
    return save([row, ...log.slice(0, 19)], inventory, null, charge.entry);
  }
  // The trigger is judged by the seat or DM. Recompute every other input here.
  function fire(data, who, inventory, shared) {
    const log = J.read(),
      c = scene(data, who);
    if (!log || !possible(c) || !c.prepared || invitation || !c.actions.canAttack)
      return 'strikeExpired';
    return create(
      c,
      log,
      {
        target: c.targets[0].index,
        weapon: c.weapons[0].id,
        stamp: c.stamp,
        n: serial(log),
        adv: 0,
        extra: 0,
        shared,
      },
      inventory,
    );
  }
  // Called within BookInventory's exclusive section, using the authenticated seat.
  function receive(d, by, cmd, ticket) {
    if (
      !S.command(cmd) ||
      !window.TradeRules.seats.includes(by) ||
      !ticket ||
      !/^[a-f0-9]{32}$/.test(ticket)
    )
      return 'invalid';
    if (d.bags[by].last === ticket) return null;
    const c = scene(d),
      log = J.read();
    const offer = offered(c, log);
    if (!offer || offer.token !== cmd.token || by !== c.source.id) return 'strikeExpired';
    const updated = {
      ...d,
      seq: d.seq + 1,
      bags: { ...d.bags, [by]: { ...d.bags[by], last: ticket } },
    };
    if (cmd.pass) {
      if (!c.exit || !window.ReachBook.current()) return 'strikeExpired';
      if (!book.extension.valid(updated)) return 'strikeSave';
      try {
        window.TableBackup.apply([book.extension.entry(updated)]);
      } catch {
        return 'strikeSave';
      }
      window.ReachBook.decline();
      book.changed();
      return null;
    }
    return create(c, log, { ...offer, target: cmd.target, weapon: cmd.weapon }, updated);
  }
  async function locked(action) {
    let error = 'strikeSave';
    await window.AtTable.exclusive(() => {
      const d = book.state(),
        log = J.read();
      if (d && log) error = action(d, log);
    });
    return error;
  }
  const attack = (draft) => locked((d, log) => create(scene(d), log, draft));
  function resolve(n, yes) {
    return locked((d, log) => {
      const row = pending(log);
      if (!row || row.n !== n) return 'strikeExpired';
      const next = [{ ...row, status: yes ? 'done' : 'cancel' }, ...log.slice(1)];
      if (!yes) return save(next);
      if (!matches(row, scene(d))) return 'strikeExpired';
      const { target } = J.names(row),
        amount = result(row.roll).damage;
      if (J.hero(target)) {
        const id = target.id;
        const move = window.SpellBook.change({ ...d, life: { ...d.life, [id]: life(id, d) } }, id, {
          type: 'life',
          op: 'damage',
          amount,
          version: row.version,
        });
        return move.error ?? save(next, move.next);
      }
      const patch = health.damage(row.fight, target, row.hp, absorb(row.hp, row.temp, amount).hp);
      return patch ? save(next, null, patch) : 'strikeExpired';
    });
  }
  window.StrikeBook = {
    focus,
    arms,
    life,
    dismiss,
    scene,
    possible,
    pending,
    offered,
    invite,
    withdraw,
    fire,
    inviting: () => !!invitation,
    packet,
    receive,
    attack,
    resolve,
    matches,
  };
})();
