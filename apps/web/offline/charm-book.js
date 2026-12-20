// Live choices last for this field/turn only. No phone supplies a duration
// tick, public flag, debit, recipient list, or approval.
(() => {
  const R = window.CharmRules,
    S = window.CharmState;
  const actors = (id) => window.Lighthouse.fights[id].actors;
  const pending = new Map();
  let turn;
  function focus(id, f, live) {
    const next = id && live ? [id, f.round, f.turn].join('/') : null;
    if (!next || turn !== next) pending.clear();
    turn = next;
  }
  function visibility(desk, sp, d) {
    if (!sp) return [];
    const { f, id } = desk;
    return actors(id).map((_, i) => {
      const ray = window.SightRules.trace(f, 2, i, window.WeatherRules.current(d.adventure));
      return sp.targets[2].reason === 'Ослепление'
        ? 'Ослепление'
        : sp.targets[i]?.reason || (window.SightView.blocked(ray) ? 'Нет линии видимости' : '');
    });
  }
  const matches = (sp, c) => sp?.focus?.name === c.name && sp.focus.left === c.span;
  function view(desk, who, b, d, sp, seat) {
    const party = actors(desk.id);
    const visible = (t) => !seat || t.to === party[who].id || (who === 2 && t.cast);
    const mapped = (t) => ({ ...t, to: party.findIndex((a) => a.id === t.to) });
    const rows = S.list(d)
      .filter(visible)
      .map(mapped)
      .filter((t) => t.to >= 0);
    const suspended = (d.charms?.rows ?? [])
      .filter((t) => t.focus && !d.powers?.asya?.magic?.focus)
      .map((t) => ({ ...t, why: 'lost' }));
    const log = [...suspended, ...(d.charms?.log ?? [])]
      .filter(visible)
      .map((t) => ({ ...mapped(t), reason: S.why[t.why] }))
      .filter((t) => t.to >= 0)
      .slice(0, 3);
    const blocked = visibility(desk, sp, d);
    const p = pending.get(who);
    if (p?.choice) {
      const c = p.choice;
      if (
        c.key === 'charmEnd'
          ? !rows.some((t) => t.n === c.n)
          : c.focus && c.price === 'mark'
            ? !matches(sp, c) || p.version !== sp?.version
            : c.price !== 'mark' &&
              (p.version !== sp?.version || blocked[c.to] || window.SpellRules.reason(b, c.price))
      )
        pending.set(who, { message: 'Предложение снято · условия боя изменились' });
    }
    const req = pending.get(who);
    const { ac, ...adjustments } = S.mods(d, party[who].id);
    return {
      rows,
      log,
      events: window.PulseBook.view(d, desk.id, who, seat),
      blocked,
      live: desk.live,
      names: party.map((a) => a.name.split(' ')[0]),
      mods: { ...adjustments, defense: ac },
      ask: req?.choice ?? null,
      message: req?.message ?? '',
      ...(!seat ? { waiting: [...pending].filter(([, v]) => v.choice).map(([i]) => i) } : {}),
    };
  }
  function respond(who, result, receipt, commit) {
    const prior = pending.get(who);
    pending.set(who, result);
    if (receipt) {
      const err = commit({}, receipt);
      if (err) {
        if (prior) pending.set(who, prior);
        else pending.delete(who);
      }
      return err;
    }
    window.ActionBook.render();
    window.TableLAN?.refresh();
    return null;
  }
  function apply(desk, who, c, s, d, receipt, commit) {
    const v = s.charms,
      party = actors(desk.id);
    const dm = !receipt;
    if (!dm && !R.command(c)) return 'invalid';
    if (c.key === 'charmCancel') {
      if (!v.ask) return 'charmStale';
      return respond(
        who,
        { message: dm ? 'Мастер отклонил предложение' : 'Предложение отозвано' },
        receipt,
        commit,
      );
    }
    if (s.tactics.occupied || window.StrikeBook.inviting()) return 'charmBusy';
    const approving = dm && c.key === 'charmAccept';
    if (approving) {
      if (!v.ask || JSON.stringify(c.choice) !== JSON.stringify(v.ask)) return 'charmStale';
      c = v.ask;
    } else if (!dm && v.ask) return 'charmWait';
    const show = dm && c.key === 'charmShow' && desk.live;
    if (!show && !R.command(c)) return 'invalid';
    const existing = v.rows.find((t) => t.n === c.n);
    const add = c.key === 'charm',
      cast = add && c.price !== 'mark';
    if (!add && !existing) return 'charmStale';
    if (add && (!party[c.to] || (!dm && who !== 2 && who !== c.to))) return 'charmTarget';
    if (add && !cast && c.focus && !matches(s.spells, c)) return 'charmStale';
    if (cast) {
      if (who !== 2 || !s.spells || v.blocked[c.to]) return 'charmTarget';
      if (c.pulse?.save && c.pulse.save.dc !== s.area?.dc) return 'charmStale';
      if (window.SpellRules.reason(s.budget, c.price)) return 'actSpent';
      if (!s.spells.slots.some((r) => r.circle === c.circle && r.left)) return 'spent';
      if (c.focus && !!s.spells.focus !== c.replace) return 'spellReplace';
    }
    if (!dm)
      return respond(
        who,
        { choice: c, version: s.spells?.version, message: 'Предложение у мастера' },
        receipt,
        commit,
      );
    const write = (bill, next) => {
      let err;
      if (add) err = S.add(next, party[c.to].id, c, cast || c.focus, desk);
      else {
        const t = next.charms.rows.find((r) => r.n === c.n);
        if (show) t.shown = !t.shown;
        else S.clear(next, t);
      }
      if (err) return err;
      const prev = pending.get(who);
      if (approving || !v.ask)
        pending.set(who, { message: show ? '' : add ? 'Эффект наложен' : 'Эффект снят' });
      const error = commit(bill, next);
      if (error) {
        if (prev) pending.set(who, prev);
        else pending.delete(who);
      }
      return error;
    };
    if (cast) {
      const spell = {
        key: c.price,
        circle: c.circle,
        name: c.name,
        rounds: c.focus ? c.span : 0,
        replace: c.replace,
      };
      return window.SpellBook.apply(desk, who, spell, s, d, null, write, true);
    }
    return write(
      {},
      {
        ...d,
        seq: d.seq + 1,
        charms: structuredClone(d.charms),
        ...(d.powers ? { powers: structuredClone(d.powers) } : {}),
      },
    );
  }
  window.CharmBook = { focus, view, apply };
})();
