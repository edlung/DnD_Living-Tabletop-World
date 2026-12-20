// The book decides whether a tactic applies. No opponent vitals, private
// triggers or charge identifiers go into another participant's projection.
(() => {
  const T = window.TacticRules,
    L = window.ActionLedger,
    R = window.SightRules;
  const blocked = 'tacticBlocked';
  const party = (id) => window.Lighthouse.fights[id].actors;
  const hero = (a) => Object.hasOwn(window.LighthouseHeroes, a.id);
  const alive = (id, a, data) =>
    hero(a) ? window.StrikeBook.life(a.id, data).hp > 0 : window.EncounterHealth.value(id, a) > 0;
  const enemies = (id, who, index) => hero(party(id)[who]) !== hero(party(id)[index]);
  const hidden = (a, data, state) =>
    hero(a) && window.StrikeBook.life(a.id, data).states.some((k) => k.toLowerCase() === state);

  // Apply one ally's Help to the next attack, even on a miss or when a
  // disadvantage cancels it. Never spend it just by previewing a target.
  function effects(id, f, who, targets, data) {
    const actors = party(id),
      saved = L.snapshot();
    const budgets = actors.map((_, i) => L.info(id, f, i, data, saved));
    return targets.map((aim) => {
      const i = aim.index;
      const helper = actors.findIndex((a, j) => {
        if (j === who || enemies(id, who, j)) return false;
        const h = T.get(budgets[j], 'help');
        return h && !h.used && h.target === i && alive(id, a, data);
      });
      const dodge =
        budgets[i].dodging &&
        !hidden(actors[i], data, 'ослепление') &&
        !hidden(actors[who], data, 'невидимость');
      const posture = window.GripBook.effects(f, who, i, actors, data);
      if (helper < 0 && !dodge && !posture) return aim;
      return {
        ...aim,
        effects: { help: helper >= 0, dodge, ...posture },
        ...(helper >= 0 ? { helper } : {}),
      };
    });
  }

  function trigger(id, f, who, b, data) {
    const hold = T.held(b);
    if (!hold) return null;
    if (b.active) return 'Дождитесь чужого хода';
    if (!b.reaction) return b.reason || 'Реакция уже потрачена';
    if (window.StrikeBook.inviting()) return 'Дождитесь ответа на приглашение';
    if (hold.task) return '';
    const c = window.StrikeBook.scene(data, who);
    const w = c?.weapons[0],
      aim = c?.targets[0];
    if (!w) return 'Проверьте оружие и его состояние';
    if (!aim) return 'Цель недоступна';
    const p = R.plan(aim.ray, w.kind, 0, aim.effects);
    return !p.blocked ? '' : p.fog || aim.ray.level >= 3 ? 'Цель не видна' : 'Цель вне дальности';
  }
  function view(id, f, who, b, data) {
    const actors = party(id),
      a = actors[who],
      t = window.MoveLedger.allowance(id, f, who, data);
    const choices = actors.flatMap((other, i) => {
      if (!enemies(id, who, i) || !alive(id, other, data)) return [];
      const ft = R.distance(R.index(f.pieces[who]), R.index(f.pieces[i]));
      return [{ index: i, name: '№' + (i + 1) + ' · ' + other.name, ft }];
    });
    const arms = window.StrikeBook.arms(a, data).map((w) => ({ id: w.id, name: w.name }));
    const occupied = !!(
      window.ReachBook.current() ||
      window.StrikeBook.pending() ||
      window.EncounterHealth.dirty()
    );
    const dash = window.MoveRules.canDash(t) ? t.dashKey : null;
    const costs = {
      dash,
      disengage: !t.speed ? null : t.escapeKey,
      dodge:
        b.active && b.main && t.speed && !b.reason && !b.spent.includes('dodge') ? 'dodge' : null,
      help:
        b.active && b.main && !b.spent.includes('help') && choices.some((z) => z.ft <= 5)
          ? 'help'
          : null,
      ready: b.active && b.main && b.reaction && !b.spent.includes('ready') ? 'ready' : null,
    };
    const undo = b.plans
      .filter(
        (p) =>
          b.active &&
          !p.used &&
          !p.save &&
          (!p.status || p.status === 'held') &&
          (p.at === undefined || p.at >= t.spent),
      )
      .map((p) => p.key);
    const ready = T.held(b);
    const dex = hero(a)
      ? window.GrowthStats.forRecord(a.id, data).abilities.find((s) => s.key === 'dex').modifier +
        (a.id === 'tess' ? (data.growth?.tess?.level === 5 ? 3 : 2) : 0) +
        window.CharmState.mods(data, a.id).save
      : null;
    const note = ready && !ready.task ? arms.find((x) => x.id === ready.weapon)?.name : null;
    return {
      occupied,
      costs,
      choices,
      arms,
      undo,
      dex,
      speed: t.speed,
      spent: t.spent,
      left: window.MoveRules.left(t),
      note: note ?? '',
      reason: trigger(id, f, who, b, data),
      cells: f.pieces.map(R.index),
      art: f.art,
    };
  }
  function apply(desk, who, c, s, data, receipt, commit) {
    const { id, f, live } = desk;
    if (window.CharmRules.command(c) || (!receipt && ['charmAccept', 'charmShow'].includes(c?.key)))
      return window.CharmBook.apply(desk, who, c, s, data, receipt, commit);
    if (window.AreaRules.command(c) || (!receipt && c?.key === 'areaApprove'))
      return window.AreaBook.apply(desk, who, c, s, data, receipt, commit);
    if (!T.command(c)) return 'invalid';
    const t = s.tactics,
      b = s.budget;
    if (t.occupied) return 'tacticBusy';
    if (window.SpellRules.command(c))
      return window.SpellBook.apply(desk, who, c, s, data, receipt, commit);
    if (window.GripRules.command(c)) return window.GripBook.apply(desk, who, c, s, data, receipt);
    const key = c.key;
    const record = (change) => commit(change, receipt);
    if (key === 'undo') {
      if (!t.undo.includes(c.item)) return 'actLinked';
      return record(L.edit(id, f, who, c.item, { undo: true, data }));
    }
    if (key === 'dex') {
      if (!b.dodging) return blocked;
      const die = () => window.StrikeView.random(20);
      return record(
        L.amend(id, f, who, 'dodge', (p) => {
          p.save = { first: die(), second: die(), bonus: t.dex };
        }),
      );
    }
    if (key === 'drop') {
      if (!T.held(b)) return blocked;
      return record(
        L.amend(id, f, who, 'ready', (p) => {
          p.status = 'dropped';
        }),
      );
    }
    if (key === 'fire') {
      const ready = T.held(b);
      if (!ready || t.reason) return blocked;
      if (ready.task) return record(L.edit(id, f, who, 'release', { data }));
      return window.StrikeBook.fire(data, who, receipt, live);
    }
    const cost = t.costs[key];
    if (!cost) return 'actSpent';
    let detail = { used: false };
    if (key === 'dash' || key === 'disengage')
      detail = { at: t.spent, ...(key === 'dash' ? { ft: t.speed } : {}) };
    if (key === 'help') {
      if (!t.choices.some((a) => a.index === c.target && a.ft <= 5)) return blocked;
      detail = { target: c.target, used: false };
    }
    if (key === 'ready') {
      if (
        !c.task &&
        (!t.choices.some((a) => a.index === c.target) || !t.arms.some((w) => w.id === c.weapon))
      )
        return blocked;
      detail = {
        trigger: c.trigger,
        status: 'held',
        ...(c.task ? { task: c.task } : { weapon: c.weapon, target: c.target }),
      };
    }
    return record(L.edit(id, f, who, cost, { detail, data }));
  }
  window.TacticBook = { view, apply, effects };
})();
