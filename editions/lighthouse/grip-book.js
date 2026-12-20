// ADR 0047 `3. The printed heroes and the one-cell brass automatons use
// scripts/lighthouse/sheets.ts. Only the book supplies modifiers and rolls.
(() => {
  const H = window.GripRules,
    R = window.SightRules,
    A = window.ActionLedger;
  const actors = (id) => window.Lighthouse.fights[id].actors;
  const hero = (a) => Object.hasOwn(window.LighthouseHeroes, a.id);
  const life = (id, a, data) =>
    hero(a) ? window.StrikeBook.life(a.id, data) : { hp: window.EncounterHealth.value(id, a) };
  const states = (a, data) =>
    hero(a) ? window.StrikeBook.life(a.id, data).states.map((s) => s.toLowerCase()) : [];
  function ability(a, data) {
    if (!hero(a)) return { dc: 11, str: 1, dex: 0, athletics: 1, acrobatics: 0 };
    const h = window.GrowthStats.forRecord(a.id, data),
      prof = data.growth?.[a.id]?.level === 5 ? 3 : 2;
    const mod = (k) => h.abilities.find((v) => v.key === k).modifier;
    return {
      dc: 8 + mod('str') + prof,
      str: mod('str') + (a.id === 'finn' ? prof : 0),
      dex: mod('dex') + (a.id === 'tess' ? prof : 0),
      athletics: h.skills.athletics,
      acrobatics: h.skills.acrobatics,
    };
  }
  function clean(id, f, data = window.BookInventory.state(), changes = []) {
    if (!f.grip || !data) return f;
    const party = actors(id);
    const current = (a) => {
      const hit = changes.find((v) => v.actor === a);
      return hit ? { hp: hit.to } : life(id, a, data);
    };
    return H.change(f, (by) =>
      by.forEach((owner, i) => {
        if (owner < 0) return;
        const v = current(party[owner]);
        if (
          !current(party[i]).hp ||
          window.ActionRules.budget([], party[owner].id, 3, true, v).reason
        )
          by[i] = -1;
      }),
    );
  }
  const prone = (f, i, party, data) =>
    H.prone(f, i) || states(party[i], data).includes('сбит с ног');
  function effects(f, who, target, party, data) {
    const source = H.holder(f, who),
      b = {};
    if (source >= 0 && target !== source) b.held = true;
    if (prone(f, who, party, data)) b.crawl = true;
    if (prone(f, target, party, data)) b.down = true;
    return Object.keys(b).length ? b : null;
  }
  function view(id, f, who, b, data) {
    const party = actors(id),
      a = party[who],
      v = ability(a, data);
    const by = H.holder(f, who),
      down = prone(f, who, party, data);
    const name = (i) => '№' + (i + 1) + ' · ' + party[i].name;
    const choices = party.flatMap((other, i) => {
      if (hero(a) === hero(other) || !life(id, other, data).hp) return [];
      const ray = R.trace(f, who, i, window.WeatherRules.current(data.adventure));
      if (R.distance(ray.a, ray.b) !== 5 || ray.level >= 3) return [];
      const at = H.landing(f, who, i);
      return [
        { i, name: name(i), grab: H.holder(f, i) < 0, trip: !prone(f, i, party, data), ...at },
      ];
    });
    const holds = party.flatMap((_, i) => (H.holder(f, i) === who ? [{ i, name: name(i) }] : []));
    const t = window.MoveLedger.allowance(id, f, who, data);
    const feet = Math.ceil(t.speed / 10) * 5;
    const rows = A.snapshot()?.[id]?.contests ?? [];
    const last = rows.find((r) => r.who === who || r.target === who);
    return {
      choices,
      holds,
      by,
      down,
      label: window.PublicFrames.stance(f, who),
      dc: v.dc,
      ...(by >= 0
        ? {
            source: name(by),
            escape: ability(party[by], data).dc,
            athletics: v.athletics,
            acrobatics: v.acrobatics,
          }
        : {}),
      feet,
      canRise: !!(down && b.active && !b.reason && feet && window.MoveRules.left(t) >= feet),
      ...(last ? { last } : {}),
    };
  }
  function roll(id, f, data, base, skill) {
    const escape = base.key === 'breakFree',
      party = actors(id),
      defender = escape ? base.who : base.target;
    const a = party[defender],
      v = ability(a, data),
      conditions = states(a, data);
    const dc = ability(party[escape ? base.target : base.who], data).dc;
    const auto =
      !escape &&
      conditions.some((s) => ['оглушение', 'окаменение', 'паралич', 'без сознания'].includes(s));
    const use = escape ? skill : v.dex > v.str ? 'dex' : 'str';
    const plus = !escape && use === 'dex' && A.info(id, f, defender, data).dodging;
    const minus = escape
      ? conditions.some((s) => ['испуг', 'отравление'].includes(s))
      : use === 'dex' && conditions.includes('обездвиженность');
    const adv = auto ? 0 : Number(plus) - Number(minus);
    const dice = Array.from({ length: auto ? 0 : 1 + Number(!!adv) }, () =>
      window.StrikeView.random(20),
    );
    return {
      ...base,
      dc,
      skill: use,
      bonus: v[use] + (escape ? 0 : window.CharmState.mods(data, a.id).save),
      adv,
      dice,
      auto,
    };
  }
  function apply(desk, who, c, s, data, receipt) {
    const { f, id } = desk,
      g = s.grip,
      b = s.budget,
      key = c.key;
    const blocked = 'gripBlocked';
    if (window.StrikeBook.inviting() && !H.attacks.includes(key)) return 'tacticBusy';
    let contest = { key, who, round: f.round, target: c.target ?? who },
      charge = [],
      next = { ...f },
      bill;
    if (key === 'rise') {
      if (!g.canRise) return blocked;
      const t = window.MoveLedger.allowance(id, f, who, data);
      bill = window.MoveLedger.change(t, g.feet, false);
      contest.feet = g.feet;
      const a = actors(id)[who],
        v = life(id, a, data),
        label = v.states?.find((x) => x.toLowerCase() === 'сбит с ног');
      if (label) {
        const out = window.SpellBook.change(
          data,
          a.id,
          { type: 'life', op: 'remove', label, version: v.version },
          receipt?.bags[a.id].last ?? '',
        );
        if (out.error) return out.error;
        receipt = out.next;
      }
      next = H.change(next, (_, down) => {
        down[who] = false;
      });
    } else if (key === 'letGo') {
      if (!g.holds.some((o) => o.i === c.target)) return blocked;
      next = H.change(next, (by) => {
        by[c.target] = -1;
      });
    } else if (key === 'breakFree') {
      if (g.by < 0 || !b.active || !b.main || b.reason) return blocked;
      charge = key;
      contest = roll(id, f, data, { ...contest, target: g.by }, c.skill);
      if (H.success(contest))
        next = H.change(next, (by) => {
          by[who] = -1;
        });
    } else {
      const o = g.choices.find((v) => v.i === c.target);
      if (!b.canAttack || !o || !(key === 'push' ? o.to !== undefined : o[key])) return blocked;
      charge = key;
      if (key === 'push') Object.assign(contest, { from: R.index(f.pieces[c.target]), to: o.to });
      contest = roll(id, f, data, contest);
      if (H.success(contest)) {
        if (key === 'push')
          next.pieces = f.pieces.map((p, i) => (i === c.target ? { ...p, ...R.point(o.to) } : p));
        next = H.change(next, (by, down) => {
          if (key === 'trip') down[c.target] = true;
          if (key === 'grab') by[c.target] = who;
        });
      }
    }
    const change = A.edit(id, f, who, charge, { data, contest });
    if (change.error) return change.error;
    const book = window.BookInventory;
    if (receipt && !book.extension.valid(receipt)) return 'invalid';
    const entries = [change.entry];
    if (receipt) entries.push(book.extension.entry(receipt));
    if (!desk.update(next, H.names[key], { effect: { entries, bill } })) return 'actSave';
    if (window.StrikeBook.inviting()) window.StrikeBook.withdraw();
    if (receipt) book.changed();
    window.TableLAN?.refresh();
    return null;
  }
  window.GripBook = { view, apply, clean, effects };
})();
