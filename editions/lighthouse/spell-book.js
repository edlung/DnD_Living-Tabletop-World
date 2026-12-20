// The book resolves the printed Lighthouse cleric's spells (ADR 0011).
// Only the caster receives the offer. No health, hidden states or objects
// of another character are copied into it or the public battle frame.
(() => {
  const S = window.SpellRules,
    P = window.PowerRules,
    R = window.SightRules;
  const caster = 'asya';
  const actors = (id) => window.Lighthouse.fights[id].actors;
  const power = (d) => d?.powers?.asya;
  const focus = (d) => power(d)?.magic?.focus;
  const timed = (d) => focus(d) ?? power(d)?.magic?.rewind?.before;
  const active = () => {
    const d = window.BookInventory.state();
    return !!(timed(d) || d?.charms?.rows.length);
  };
  const blocked = (life) => window.ActionRules.budget([], caster, 3, true, life).reason;
  const ability = (d, key) =>
    window.GrowthStats.forRecord(caster, d).abilities.find((a) => a.key === key).modifier;
  const con = (d) =>
    ability(d, 'con') +
    window.CharmState.mods(d, caster).save -
    2 * (d.adventure?.camp?.people?.asya?.fatigue ?? 0);
  const roll = (n) => window.StrikeView.random(n);
  function linked(d) {
    const magic = power(d)?.magic;
    if (!magic) return true;
    const v = d.life?.asya;
    if (magic.focus && blocked(v)) return false;
    const r = magic.rewind;
    return (
      !r ||
      (r.version === v?.version &&
        (!magic.focus ||
          (magic.focus.name === r.before.name && magic.focus.left === r.before.left)) &&
        ['damage', 'add', 'set', 'bring', 'undo'].includes(v.log[0]?.kind))
    );
  }
  function view(id, f, who, d) {
    const party = actors(id);
    if (party[who].id !== caster) return null;
    const p = power(d) ?? P.initial(caster);
    const blind = window.StrikeBook.life(caster, d).states.some(
      (v) => v.toLowerCase() === 'ослепление',
    );
    const targets = party.flatMap((a, i) => {
      if (!P.keys.includes(a.id)) return [];
      const ray = R.trace(f, who, i, window.WeatherRules.current(d.adventure));
      const ft = R.distance(ray.a, ray.b);
      const unseen = window.StrikeBook.life(a.id, d).states.some(
        (v) => v.toLowerCase() === 'невидимость',
      );
      const reason = blind
        ? 'Ослепление'
        : unseen
          ? 'Не видна'
          : ft > 60
            ? 'Дальше 60 фт'
            : ray.level >= 3
              ? 'Нет линии видимости'
              : ray.sight && ft > ray.sight
                ? 'Плохая видимость'
                : '';
      return [
        {
          i,
          name: '№' + (i + 1) + ' · ' + (i === who ? 'Себя' : a.name.split(' ')[0]),
          ft,
          reason,
        },
      ];
    });
    const slots = p.rows.flatMap((v, i) =>
      P.spellSlot(caster, i, p.rank) ? [{ circle: i, left: v.left, max: v.max }] : [],
    );
    return {
      slots,
      targets,
      nearby: f.pieces.flatMap((piece, i) =>
        i !== who && R.distance(R.index(f.pieces[who]), R.index(piece)) <= 30 ? [i + 1] : [],
      ),
      version: p.version,
      wis: ability(d, 'wis'),
      con: con(d),
      focus: p.magic?.focus ?? null,
      note: p.magic?.note ?? '',
    };
  }
  function heal(id, c, data, next, mod) {
    const a = actors(id)[c.target];
    const current = window.StrikeBook.life(a.id, data);
    if (current.hp >= window.LifeRules.limit(a.id, current)) return { error: 'spellFull' };
    const { dice, total } = S.healing(c.circle, mod, roll);
    if (total) {
      const result = window.LifeRules.change(
        current,
        a.id,
        { type: 'life', op: 'heal', version: current.version, amount: total },
        true,
      );
      if (result.error) return result;
      result.next.log[0].label = P.spells[0];
      next.life = { ...next.life, [a.id]: result.next };
    }
    return {
      text:
        P.spells[0] +
        ' → ' +
        a.name.split(' ')[0] +
        ' · ' +
        dice.length +
        'd4 ' +
        S.signed(mod) +
        ' · ' +
        dice.join(' + ') +
        ' ' +
        S.signed(mod) +
        ' = ' +
        total +
        ' · восстановлено +' +
        ((next.life?.[a.id]?.hp ?? current.hp) - current.hp),
    };
  }
  function apply(desk, who, c, s, d, receipt, commit, enchanted = false) {
    const offer = s.spells;
    if (!offer || actors(desk.id)[who].id !== caster || !S.command(c)) return 'spellBlocked';
    if (window.StrikeBook.inviting()) return 'tacticBusy';
    const dm = !receipt;
    const next = receipt ?? { ...d, seq: d.seq + 1 };
    if (d.charms) next.charms = structuredClone(d.charms);
    next.powers = structuredClone(d.powers ?? P.fresh());
    const p = power(next);
    if (c.key === 'endFocus') {
      const result = P.change(
        next.powers,
        caster,
        { type: 'power', op: 'endFocus', version: offer.version },
        dm,
      );
      if (result.error) return result.error;
      next.powers = result.next;
      window.CharmState.sync(next);
      return commit({}, next);
    }
    if (S.reason(s.budget, c.key)) return 'actSpent';
    if (!P.spellSlot(caster, c.circle, p.rank) || !p.rows[c.circle].left) return 'spent';
    const rounds = c.key === 'sense' ? 100 : c.rounds;
    if (rounds && c.replace !== !!offer.focus) return 'spellReplace';
    if (c.key === 'word' && !offer.targets.some((t) => t.i === c.target && !t.reason))
      return 'spellBlocked';
    const bill = window.ActionLedger.edit(desk.id, desk.f, who, c.key, {
      data: d,
      ref: p.version + 1,
    });
    if (bill.error) return bill.error;
    const name = c.name ?? P.spells[1];
    let note =
      name +
      (rounds
        ? ' · Концентрация' + (offer.focus ? ' вместо «' + offer.focus.name + '»' : '')
        : enchanted
          ? ' · Эффект учтён'
          : ' · Эффект вручную');
    if (c.key === 'word') {
      const result = heal(desk.id, c, d, next, offer.wis);
      if (result.error) return result.error;
      note = result.text;
    }
    const row = p.rows[c.circle];
    row.left--;
    note += ' · ' + c.circle + ' круг · осталось ' + row.left + '/' + row.max;
    p.magic = { focus: rounds ? { name, left: rounds } : offer.focus, note };
    // No counter-only undo after healing someone or replacing an effect.
    window.CharmState.sync(next, 0, !!rounds);
    P.record(p, dm, note);
    return commit(bill, next);
  }
  function log(p, note, held = null, rewind) {
    p.magic = { focus: held, note, ...(rewind ? { rewind } : {}) };
    P.record(p, true, note);
  }
  function injury(next, c) {
    const p = power(next);
    const { focus: held, rewind } = p.magic;
    const v = next.life.asya;
    delete p.magic.rewind;
    if (c.op === 'undo' && rewind?.version === c.version && !blocked(v)) {
      log(
        p,
        'Отмена изменения здоровья · Концентрация ' + (held ? 'сохранена' : 'восстановлена'),
        rewind.before,
      );
      return;
    }
    if (!held) return;
    const reason = blocked(v);
    const previous = c.op === 'undo' ? undefined : { version: v.version, before: held };
    if (reason) {
      log(p, 'Концентрация потеряна · ' + reason, null, previous);
    } else if (c.op === 'damage') {
      const dc = S.dc(c.amount),
        die = roll(20),
        modifier = con(next),
        score = die + modifier,
        ok = score >= dc;
      log(
        p,
        'Концентрация ' +
          (ok ? 'сохранена' : 'потеряна') +
          ' · Урон ' +
          c.amount +
          ' · Телосложение ' +
          die +
          ' ' +
          S.signed(modifier) +
          ' = ' +
          score +
          ' · СЛ ' +
          dc,
        ok ? held : null,
        previous,
      );
    }
  }
  function elapse(p, rounds) {
    const { focus: held, rewind } = p.magic;
    // A correction can restore only the time still available on the effect.
    // The inventory revision advances on each tick. Keep the power revision
    // linked to the last actual expense until an effect ends or changes.
    if (rewind) {
      const left = rewind.before.left - rounds;
      if (left <= 0) delete p.magic.rewind;
      else rewind.before = { ...rewind.before, left };
    }
    if (!held) return;
    if (held.left <= rounds) log(p, 'Концентрация завершена · ' + held.name + ' · Время вышло');
    else p.magic.focus = { ...held, left: held.left - rounds };
  }
  // Both confirmed weapon damage and edits in the health dialog enter here.
  // Resolve before writing, never during a preview or on a repeated receipt.
  function change(before, by, c, ticket) {
    const result = window.TradeRules.change(before, by, c, ticket);
    const d = result.next;
    if (!d || d === before) return result;
    const p = power(d);
    if (by === caster && c.type === 'power' && c.op === 'use' && c.spell === P.spells[1]) {
      if (focus(before)) return { error: 'spellReplace' };
      if (blocked(window.StrikeBook.life(caster, d))) return { error: 'actSpent' };
      const note = p.log[0].text + ' · Концентрация';
      p.magic = { focus: { name: P.spells[1], left: 100 }, note };
      p.log[0] = { ...p.log[0], text: note, undo: null };
    }
    if (!p?.magic && !d.charms) return result;
    if (p?.magic && by === caster && c.type === 'life') injury(d, c);
    if (p?.magic && by === caster && c.type === 'growth' && c.op === 'take') delete p.magic.rewind;
    const time = window.CalendarRules.clock;
    const minutes = time(d.adventure).now - time(before.adventure).now;
    if (minutes > 0 && p?.magic) elapse(p, minutes * 10);
    if (c.type === 'power' && c.op === 'rest')
      for (const t of [...(d.charms?.rows ?? [])])
        if (c.all || t.to === by || (t.cast && by === caster))
          window.CharmState.clear(d, t, 'rest');
    window.CharmState.sync(d, Math.max(0, minutes * 10));
    return linked(d) && window.TradeRules.valid(d) ? result : { error: 'invalid' };
  }
  // Count a new turn of the caster once. Reviewing the previous turn neither
  // refunds time nor spends it a second time on returning to the same turn.
  function tick(id, next, step) {
    if (step.by < 0 || actors(id)[next.turn].id !== caster) return;
    const data = window.BookInventory.state();
    if (!timed(data) && !data?.charms?.rows.length) return;
    const ledger = window.ActionLedger.snapshot()?.[id];
    const seen = ledger?.starts;
    if (
      next.round <= (ledger?.spellRound ?? 1) ||
      seen?.some((v) => v.round === next.round && v.turn === next.turn)
    )
      return;
    if (timed(data)) elapse(power(data), 1);
    window.CharmState.sync(data, 1);
    data.seq++;
    if (!window.BookInventory.extension.valid(data)) throw new Error('duration');
    return window.BookInventory.extension.entry(data);
  }
  window.SpellBook = { linked, view, apply, change, active, tick };
})();
