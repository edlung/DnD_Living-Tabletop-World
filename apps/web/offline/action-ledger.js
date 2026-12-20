// Private to the book. Keep the last personal turn of each actor separately:
// changing the order or crossing the round boundary cannot restore a reaction.
(() => {
  const A = window.ActionRules;
  const { fields, record } = window.TableBackup,
    store = window.EncounterHealth.store;
  const storage = window.TableSlots.scope('ltw:offline:actions:1');
  const actors = (id) => window.Lighthouse.fights[id].actors;
  const snapshot = () => JSON.parse(store.getItem(storage));
  const entry = (value) => [store, storage, value ?? null];
  const number = (x) => Number.isSafeInteger(x) && x >= 0;
  const same = (a, f) => a.round === f.round && a.turn === f.turn;
  const actor = (id, who) => actors(id)[who].id;
  function legal(id, row, extras, refs) {
    if (
      !fields(row, ['who', 'round', 'uses']) ||
      !number(row.who) ||
      row.who >= actors(id).length ||
      !number(row.round) ||
      !Array.isArray(row.uses) ||
      !row.uses.length ||
      row.uses.length > 7
    )
      return false;
    const by = actor(id, row.who),
      spent = [];
    for (const use of row.uses) {
      if (
        !fields(use, ['key', 'ref', ...(use && Object.hasOwn(use, 'detail') ? ['detail'] : [])]) ||
        !number(use.ref) ||
        typeof use.key !== 'string' ||
        !Object.hasOwn(A.keys, use.key)
      )
        return false;
      const { key, ref } = use;
      if (key === 'area') {
        if (!window.AreaBook.valid(use.detail, actors(id).length, extras?.inventory?.powers?.asya))
          return false;
      } else if (!window.TacticRules.valid(key, use.detail, row.who)) return false;
      if ((A.limit[key] && A.limit[key] !== by) || (!row.round && A.slot(key) !== 'reaction'))
        return false;
      if (ref > 0 !== !!(A.limit[key] && !['cunningDash', 'slip'].includes(key))) return false;
      if (
        key !== 'attack' &&
        key !== 'ordinary' &&
        key !== 'breakFree' &&
        !window.GripRules.attacks.includes(key) &&
        spent.includes(key)
      )
        return false;
      if (ref) {
        const link = by + '/' + ref;
        if (refs.has(link) || (extras && ref > (extras.inventory?.powers?.[by]?.version ?? 0)))
          return false;
        refs.add(link);
      }
      if (extras && key === 'evade' && extras.inventory?.powers?.[by]?.rank !== 5) return false;
      spent.push(key);
    }
    // v28–31 could record both legacy spells in one turn. Preserve those rows.
    if (
      spent.some((k) => window.SpellRules.casts.includes(k)) &&
      (spent.filter(window.SpellRules.usesSlot).length > 1 ||
        (extras && !extras.inventory?.powers?.asya?.magic))
    )
      return false;
    const ready = row.uses.find((u) => u.key === 'ready');
    if ((ready?.detail.status === 'done') !== spent.includes('release')) return false;
    if (spent.includes('cunningDash') && spent.includes('dash')) return false;
    if (spent.includes('slip') && spent.includes('disengage')) return false;
    const rank = extras ? (extras.inventory?.powers?.[by]?.rank ?? 3) : 5;
    const b = A.budget(spent, by, rank, true);
    return b.main >= 0 && b.bonus >= 0 && b.reaction >= 0;
  }
  function valid(data, base, extras) {
    const refs = new Set();
    if (!record(data) || !Object.keys(data).length) return false;
    return Object.entries(data).every(([id, d]) => {
      if (
        !Object.hasOwn(window.Lighthouse.fights, id) ||
        (base && !Object.hasOwn(base.battles, id)) ||
        !fields(d, [
          'usage',
          'starts',
          ...(d?.contests ? ['contests'] : []),
          ...(d?.spellRound ? ['spellRound'] : []),
        ]) ||
        (d.spellRound &&
          (!number(d.spellRound) ||
            d.spellRound < 2 ||
            (extras && !extras.inventory?.powers?.asya?.magic && !extras.inventory?.charms)))
      )
        return false;
      const { usage, starts } = d,
        n = actors(id).length;
      if (
        d.contests &&
        (!Array.isArray(d.contests) ||
          !d.contests.length ||
          d.contests.length > 20 ||
          !Array.from(d.contests).every((r) => window.GripRules.valid(r, n)))
      )
        return false;
      if (
        !Array.isArray(usage) ||
        usage.some(
          (u) =>
            Array.isArray(u?.uses) &&
            u.uses.some(
              (v) =>
                (window.GripRules.attacks.includes(v?.key) || v?.key === 'breakFree') &&
                !d.contests,
            ),
        )
      )
        return false;
      const stamp = (s) =>
        fields(s, ['turn', 'round', 'since']) &&
        number(s.turn) &&
        s.turn < n &&
        number(s.round) &&
        s.round > 0 &&
        Array.isArray(s.since) &&
        s.since.length === n &&
        s.since[s.turn] === s.round &&
        Array.from(s.since).every((v) => number(v) && v <= s.round);
      return (
        Array.isArray(usage) &&
        (usage.length > 0 || !!d.contests || !!d.spellRound) &&
        usage.length <= 500 &&
        Array.from(usage).every((u) => legal(id, u, extras, refs)) &&
        window.GripRules.history(d, base?.battles?.[id]) &&
        new Set(usage.map((u) => u.who + '/' + u.round)).size === usage.length &&
        Array.isArray(starts) &&
        starts.length > 0 &&
        starts.length <= 128 &&
        Array.from(starts).every(stamp) &&
        new Set(starts.map((s) => s.turn + '/' + s.round)).size === starts.length
      );
    });
  }
  function since(id, f, d) {
    const known = d?.starts.find((s) => same(s, f));
    if (known) return known.since;
    const { order } = window.Initiative.group(id);
    return actors(id).map((_, i) => f.round - Number(order.indexOf(i) > order.indexOf(f.turn)));
  }
  function mark(d, f, cycles) {
    d.starts = [
      { round: f.round, turn: f.turn, since: cycles },
      ...d.starts.filter((s) => !same(s, f)),
    ].slice(0, 128);
  }
  function step(id, previous, next, by, tick) {
    const data = snapshot() ?? {};
    if (tick) {
      data[id] ??= { usage: [], starts: [] };
      data[id].spellRound = next.round;
    }
    const d = data[id];
    if (!d) return null;
    const cycles = by > 0 ? since(id, previous, d).slice() : since(id, next, d).slice();
    cycles[next.turn] = next.round;
    mark(d, next, cycles);
    return entry(data);
  }
  const row = (d, who, round) => d?.usage.find((u) => u.who === who && u.round === round);
  function info(id, f, who, data = window.BookInventory.state(), saved = snapshot()) {
    const by = actor(id, who);
    const hero = Object.hasOwn(window.LighthouseHeroes, by);
    const life = hero
      ? (data?.life?.[by] ?? window.BookLife.seed(by))
      : { hp: window.EncounterHealth.value(id, actors(id)[who]) };
    const rank = data?.growth?.[by]?.level ?? data?.powers?.[by]?.rank ?? 3;
    const d = saved?.[id],
      round = since(id, f, d)[who];
    const uses = row(d, who, round)?.uses ?? [];
    const b = A.budget(
      uses.map((v) => v.key),
      by,
      rank,
      who === f.turn,
      life,
    );
    b.plans = uses
      .filter((v) => v.detail && v.key !== 'area')
      .map((v) => ({ key: v.key, ...v.detail }));
    b.dodging = !!(
      b.spent.includes('dodge') &&
      window.GripRules.holder(f, who) < 0 &&
      !b.reason &&
      window.MoveRules.pace(
        hero ? window.GrowthStats.forRecord(by, data).speed : 20,
        window.CharmState.pace(data, by, life),
        data?.adventure?.camp?.people?.[by]?.fatigue ?? 0,
      ).speed
    );
    return b;
  }
  function result(saved, id, d) {
    if (d.usage.length || d.contests || d.spellRound) saved[id] = d;
    else Reflect.deleteProperty(saved, id);
    const value = Object.keys(saved).length ? saved : null;
    if (value && !valid(value)) return { error: 'actLinked' };
    return { entry: entry(value) };
  }
  function amend(id, f, who, key, update) {
    const saved = snapshot(),
      d = saved?.[id];
    const item = row(d, who, since(id, f, d)[who])?.uses.find((u) => u.key === key);
    if (!item?.detail) return { error: 'actStale' };
    update(item.detail);
    return result(saved, id, d);
  }
  function edit(
    id,
    f,
    who,
    key,
    { undo = false, ref = 0, round, data, detail, helper, dodger, contest } = {},
  ) {
    const saved = snapshot() ?? {};
    const d = saved[id] ?? { usage: [], starts: [] };
    const cycles = since(id, f, d);
    const period = round ?? cycles[who];
    const target = row(d, who, period) ?? { who, round: period, uses: [] };
    for (const mode of Array.isArray(key) ? key : [key]) {
      if (undo) {
        const index = target.uses.findLastIndex((u) => u.key === mode && u.ref === ref);
        if (index < 0) return { error: 'actStale' };
        target.uses.splice(index, 1);
      } else {
        if (!A.available(info(id, f, who, data, saved), mode)) return { error: 'actSpent' };
        if (mode === 'release') {
          const ready = target.uses.find((u) => u.key === 'ready')?.detail;
          if (ready?.status !== 'held' || who === f.turn) return { error: 'actStale' };
          ready.status = 'done';
        }
        target.uses.push({ key: mode, ref, ...(detail ? { detail } : {}) });
      }
    }
    if (contest) d.contests = [contest, ...(d.contests ?? [])].slice(0, 20);
    for (const evader of Array.isArray(dodger) ? dodger : dodger === undefined ? [] : [dodger]) {
      const stance = row(d, evader, cycles[evader])?.uses.find((u) => u.key === 'dodge')?.detail;
      if (!stance) return { error: 'actStale' };
      stance.used = true;
    }
    if (helper !== undefined) {
      const aid = row(d, helper, cycles[helper])?.uses.find((u) => u.key === 'help')?.detail;
      if (!aid || aid.used) return { error: 'actStale' };
      aid.used = true;
    }
    d.usage = d.usage.filter((u) => u !== target);
    if (target.uses.length) d.usage.unshift(target);
    d.usage = d.usage.slice(0, 500);
    mark(d, f, cycles);
    return result(saved, id, d);
  }
  // Undo follows the counter's exact revision even after closing the fight.
  function undoPower(by, ref, rank) {
    const saved = snapshot();
    for (const [id, d] of Object.entries(saved ?? {})) {
      const u = d.usage.find((r) => actor(id, r.who) === by && r.uses.some((v) => v.ref === ref));
      if (!u) continue;
      u.uses = u.uses.filter((v) => v.ref !== ref);
      if (
        A.budget(
          u.uses.map((v) => v.key),
          by,
          rank,
          true,
        ).main < 0
      )
        return { error: 'actLinked' };
      if (!u.uses.length) d.usage = d.usage.filter((r) => r !== u);
      return result(saved, id, d);
    }
    return {};
  }
  window.ActionLedger = {
    info,
    edit,
    step,
    undoPower,
    amend,
    snapshot,
    extension: {
      key: 'actions',
      version: (data) =>
        Object.values(data ?? {}).some((d) =>
          d?.usage?.some?.((u) =>
            u?.uses?.some?.((v) => v?.key === 'area' && v.detail?.choice?.effect?.pulse),
          ),
        )
          ? 35
          : Object.values(data ?? {}).some((d) =>
                d?.usage?.some?.((u) =>
                  u?.uses?.some?.(
                    (v) =>
                      v?.key === 'area' &&
                      (v.detail?.choice?.effect || v.detail?.rows?.some?.((t) => t?.charm)),
                  ),
                ),
              )
            ? 34
            : Object.values(data ?? {}).some((d) =>
                  d?.usage?.some?.((u) => u?.uses?.some?.((v) => v?.key === 'area')),
                )
              ? 33
              : Object.values(data ?? {}).some(
                    (d) =>
                      d?.spellRound ||
                      d?.usage?.some?.((u) =>
                        u?.uses?.some?.((v) => window.SpellRules.casts.includes(v?.key)),
                      ),
                  )
                ? 32
                : Object.values(data ?? {}).some((d) => d?.contests)
                  ? 31
                  : Object.values(data ?? {}).some((d) =>
                        d?.usage?.some?.((u) => u?.uses?.some?.((v) => v?.detail)),
                      )
                    ? 30
                    : Object.values(data ?? {}).some((d) =>
                          d?.usage?.some?.((u) =>
                            u?.uses?.some?.((v) =>
                              ['opportunity', 'slip', 'disengage'].includes(v?.key),
                            ),
                          ),
                        )
                      ? 29
                      : 28,
      entry,
      snapshot,
      valid,
      describe: () => 'Действия, бонусные действия и реакции',
    },
  };
})();
