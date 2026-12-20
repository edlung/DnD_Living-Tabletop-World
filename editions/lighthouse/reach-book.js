// Interrupt a confirmed walk at the last square in reach. The unwalked
// suffix stays local to the open desk, never in a public frame or backup.
(() => {
  const R = window.SightRules,
    H = window.ReachRules,
    M = window.MoveRules,
    L = window.MoveLedger;
  const B = window.StrikeBook,
    J = window.StrikeJournal;
  const cell = window.SightView.cell;
  let waiting;
  const current = () => waiting;
  function focus(id, f, live) {
    if (waiting && (waiting.id !== id || waiting.f !== f || waiting.live !== live)) waiting = null;
  }
  function at(f, actor, spot) {
    return { ...f, pieces: f.pieces.map((p, i) => (i === actor ? { ...p, ...R.point(spot) } : p)) };
  }
  const has = (life, label) => life?.states?.some((s) => s.toLowerCase() === label);
  function seen(id, f, who, data, ray) {
    const actors = window.Lighthouse.fights[id].actors;
    const state = (i) => (J.hero(actors[i]) ? B.life(actors[i].id, data) : null);
    return (
      !has(state(who), 'ослепление') &&
      !has(state(f.turn), 'невидимость') &&
      ray.level < 3 &&
      (!ray.sight || R.distance(ray.a, ray.b) <= ray.sight)
    );
  }
  function risks(id, f, path, data = window.BookInventory.state()) {
    if (!data || !path?.length) return [];
    const actors = window.Lighthouse.fights[id].actors;
    const order = window.Initiative.group(id).order;
    const actions = window.ActionLedger.snapshot();
    const ranges = actors.map((a, i) => {
      if (J.hero(a) === J.hero(actors[f.turn]) || window.GripRules.holder(f, i) === f.turn)
        return 0;
      const b = window.ActionLedger.info(id, f, i, data, actions);
      return b.reaction ? H.range(B.arms(a, data)) : 0;
    });
    const weather = window.WeatherRules.current(data.adventure);
    return H.exits(f, f.turn, path, (i) => ranges[i])
      .filter((e) => {
        const here = at(f, f.turn, e.from);
        return seen(id, f, e.who, data, R.trace(here, e.who, f.turn, weather));
      })
      .sort((a, b) => a.step - b.step || order.indexOf(a.who) - order.indexOf(b.who));
  }
  const key = (e) => [e.who, e.from, e.to].join('/');
  const finish = () => {
    waiting = null;
    B.withdraw();
  };
  const stale = 'Условия движения изменились. Остановитесь и сверьте путь.';
  function proceed(ctx) {
    const { id, f, commit, path, dash, escape, passed, valid } = ctx;
    if (
      !valid(f) ||
      B.pending() ||
      window.EncounterHealth.dirty() ||
      R.index(f.pieces[f.turn]) !== path[0]
    )
      return stale;
    const data = window.BookInventory.state();
    if (!data || !J.read()) return stale;
    const t = L.allowance(id, f, f.turn, data);
    const grid = M.search(f, f.turn, t);
    const costs = path.slice(1).map((i) => grid[i].price);
    const total = (n) => costs.slice(0, n).reduce((a, b) => a + b, 0);
    if (!t.speed || !H.cost(t, dash, escape) || total(costs.length) > M.left(t, dash)) return stale;
    const event =
      t.safe || escape ? null : risks(id, f, path, data).find((e) => !passed.has(key(e)));
    let stop = event ? event.step - 1 : path.length - 1;
    // Passing through an ally is legal, stacking two tokens is not. Evaluate
    // the blow at the actual crossing but publish only a legal resting square.
    while (stop > 0 && grid[path[stop]].n !== undefined) stop--;
    const previous = waiting;
    waiting = null;
    let next = f;
    if (stop) {
      next = at(f, f.turn, path[stop]);
      if (t.drag !== undefined) next = at(next, t.drag, path[stop - 1]);
      const move = { path: path.slice(0, stop + 1), bill: L.change(t, total(stop), dash, escape) };
      if (!commit(next, move, f)) {
        waiting = previous;
        return 'Не удалось сохранить движение. Проверьте поле и повторите.';
      }
    }
    if (event)
      waiting = {
        ...ctx,
        f: next,
        path: path.slice(stop),
        dash: dash && !stop,
        event,
        declined: false,
      };
    B.withdraw();
    return null;
  }
  function travel(ctx) {
    if (waiting) return stale;
    return proceed({ ...ctx, passed: new Set() });
  }
  function resume(ctx) {
    if (!ctx || ctx !== waiting) return stale;
    return proceed({ ...ctx, passed: new Set([...ctx.passed, key(ctx.event)]) });
  }
  function decline() {
    if (!waiting) return;
    waiting.declined = true;
    B.withdraw();
  }
  function label(ctx) {
    const { f, event, path } = ctx;
    return (
      f.pieces[f.turn].name +
      ' · ' +
      cell(event.from) +
      ' → ' +
      cell(event.to) +
      ' · Цель пути ' +
      cell(path.at(-1))
    );
  }
  function status(ctx) {
    const t = L.allowance(ctx.id, ctx.f, ctx.f.turn);
    return !t.speed ? 'Движение недоступно. Фигура останется на месте.' : '';
  }
  window.ReachBook = {
    at,
    seen,
    risks,
    current,
    focus,
    travel,
    finish,
    resume,
    decline,
    label,
    status,
  };
})();
