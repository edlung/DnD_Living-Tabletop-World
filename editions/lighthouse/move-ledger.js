// Private per-turn expenditure. A turn can be revisited without a second
// allowance. The public frame contains no speed, medical data or proposal.
(() => {
  const { fields, record } = window.TableBackup;
  const store = window.EncounterHealth.store;
  const key = window.TableSlots.scope('ltw:offline:movement:1');
  const snapshot = () => JSON.parse(store.getItem(key));
  const entry = (data) => [store, key, data ?? null];
  const feet = (n, max) => Number.isInteger(n) && n >= 0 && n <= max && n % 5 === 0;
  // All printed Lighthouse opponents have a walking speed of 20 ft.
  const baseSpeed = (id, who) => {
    const by = window.Lighthouse.fights[id].actors[who].id;
    return window.LighthouseHeroes[by]?.speed ?? 20;
  };
  const matches = (a, b) => a.round === b.round && a.who === b.who;
  function valid(data, base) {
    return (
      record(data) &&
      Object.keys(data).length > 0 &&
      Object.entries(data).every(([id, rows]) => {
        if (
          !Object.hasOwn(window.Lighthouse.fights, id) ||
          (base && !Object.hasOwn(base.battles, id))
        )
          return false;
        const size = window.Lighthouse.fights[id].actors.length;
        return (
          Array.isArray(rows) &&
          rows.length > 0 &&
          rows.length <= 500 &&
          Array.from(rows).every(
            (r) =>
              record(r) &&
              fields(r, ['round', 'who', 'spent', 'boost']) &&
              Number.isSafeInteger(r.round) &&
              r.round > 0 &&
              Number.isInteger(r.who) &&
              r.who >= 0 &&
              r.who < size &&
              feet(r.boost, baseSpeed(id, r.who)) &&
              feet(r.spent, baseSpeed(id, r.who) + r.boost) &&
              r.spent > 0,
          ) &&
          new Set(rows.map((r) => r.round + '/' + r.who)).size === rows.length
        );
      })
    );
  }
  function row(data, id, round, who) {
    return (
      data?.[id]?.find((r) => matches(r, { round, who })) ?? { round, who, spent: 0, boost: 0 }
    );
  }
  function allowance(id, f, who, data = window.BookInventory.state()) {
    const actor = window.Lighthouse.fights[id].actors[who];
    const hero = Object.hasOwn(window.LighthouseHeroes, actor.id);
    const stats = hero ? window.GrowthStats.forRecord(actor.id, data) : null;
    const life = hero
      ? (data.life?.[actor.id] ?? window.BookLife.seed(actor.id))
      : { hp: window.EncounterHealth.value(id, actor) };
    const fatigue = data.adventure?.camp?.people?.[actor.id]?.fatigue ?? 0;
    const actions = window.ActionLedger.info(id, f, who, data);
    const rate = window.MoveRules.pace(
      stats?.speed ?? baseSpeed(id, who),
      window.CharmState.pace(data, actor.id, life),
      fatigue,
    );
    const movement = row(snapshot(), id, f.round, who);
    const g = f.grip;
    if (g?.down[who] && !rate.crawl) {
      rate.crawl = true;
      rate.why = [rate.why, 'Ползком +5 за шаг'].filter(Boolean).join(' · ');
    }
    if (g?.by[who] >= 0) {
      rate.speed = 0;
      rate.why = 'В захвате у №' + (g.by[who] + 1) + ' · Освободитесь в действиях';
    }
    const drag = g?.by.indexOf(who) ?? -1;
    if (drag >= 0)
      rate.why = [rate.why, 'Тащите №' + (drag + 1) + ' · +5 фт за шаг']
        .filter(Boolean)
        .join(' · ');
    const direct = window.TacticRules.dash(actions);
    return {
      ...movement,
      ...(direct ? { stored: movement.boost, boost: direct.ft } : {}),
      ...rate,
      ...(drag >= 0 ? { drag } : {}),
      dashKey: actions.dash,
      escapeKey: actions.escapeKey,
      safe: actions.safe,
      mains: actions.main,
      step: window.WeatherRules.current(data.adventure)?.step ?? 5,
    };
  }
  function change(t, cost, dash, escape = false) {
    const { round, who, spent, boost } = t;
    return {
      ...window.ReachRules.cost(t, dash, escape),
      before: { round, who, spent, boost: t.stored ?? boost },
      after: { round, who, spent: spent + cost, boost: boost || (dash ? t.speed : 0) },
    };
  }
  function apply(id, next, live, movement, step, effect) {
    const bill = movement ?? effect?.bill;
    let notify;
    try {
      const plan = [
        [sessionStorage, window.TableSlots.battle(id), next],
        ...(effect?.entries ?? []),
      ];
      if (live) plan.push([sessionStorage, window.TableSlots.scope('ltw:offline:projected'), next]);
      if (step) {
        const data = window.BookInventory.state();
        if (!data) throw new Error('turn');
        const pulse = window.PulseBook.advance(id, step, next, data, live);
        const turn = window.ActionLedger.step(id, step.previous, next, step.by, !!pulse.clock);
        if (turn) plan.push(turn);
        if (pulse.entries) plan.push(...pulse.entries);
        notify = pulse.after;
      }
      if (bill) {
        const data = snapshot() ?? {};
        const { before, after } = bill;
        if (Object.keys(data).length && !valid(data)) return false;
        const prior = row(data, id, before.round, before.who);
        if (prior.spent !== before.spent || prior.boost !== before.boost) return false;
        const rest = (data[id] ?? []).filter((r) => !matches(r, before));
        if (after.spent) rest.unshift(after);
        if (rest.length) data[id] = rest.slice(0, 500);
        else Reflect.deleteProperty(data, id);
        if (Object.keys(data).length && !valid(data)) return false;
        plan.push(entry(Object.keys(data).length ? data : null));
        const keys = [bill.dashKey, bill.escapeKey].filter(Boolean);
        if (keys.length) {
          const undo = before.spent > after.spent;
          const action = window.ActionLedger.edit(id, next, before.who, keys, {
            undo,
            round: before.round,
          });
          if (action.error) return false;
          plan.push(action.entry);
        }
      }
      window.TableBackup.apply(plan);
      if (notify) queueMicrotask(notify);
      return true;
    } catch (e) {
      if (e.message === 'rollback')
        window.AtTable.tell('Не удалось вернуть запись. Проверьте сохранение перед продолжением.');
      return false;
    }
  }
  window.MoveLedger = {
    snapshot,
    allowance,
    change,
    apply,
    extension: {
      key: 'movement',
      version: 27,
      valid,
      snapshot,
      entry,
      describe: () => 'Расход движения в бою',
    },
  };
})();
