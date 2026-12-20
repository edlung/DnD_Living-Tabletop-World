// Only geometry is shared. Readiness, weapons and sight of opponents stay in the book.
(() => {
  const R = globalThis.SightRules;
  const length = (kind) => (kind === 'reach' ? 10 : kind === 'throw' || kind === 'melee' ? 5 : 0);
  const weapons = (arms, ft) => arms.filter((w) => length(w.kind) >= ft);
  const range = (arms) => Math.max(0, ...arms.map((w) => length(w.kind)));
  const leaves = (a, b, c, ft) =>
    R.distance(a, b) <= ft && R.distance(a, c) > ft && R.distance(b, c) === 5;
  function exits(f, actor, path, radius = () => 5) {
    const list = [];
    for (let step = 1; step < path.length; step++) {
      const from = path[step - 1],
        to = path[step];
      for (const [who, p] of f.pieces.entries()) {
        if (who < 3 === actor < 3) continue;
        const ft = radius(who),
          a = R.index(p);
        if (ft && leaves(a, from, to, ft)) list.push({ who, step, from, to, ft });
      }
    }
    return list;
  }
  function valid(row) {
    const { path, exit } = row,
      S = globalThis.StrikeRules;
    if (!path || !S.shape(exit, 'to', 'at') || !S.num(exit.to, 79) || !S.num(exit.at, 79))
      return false;
    const { a, b } = path.ray,
      ft = length(path.kind);
    return ft > 0 && a !== exit.at && leaves(a, b, exit.to, ft);
  }
  // Each command states intent. The book chooses the cost independently.
  function cost(t, dash, escape) {
    if (dash && !globalThis.MoveRules.canDash(t)) return null;
    if (escape && (!t.escapeKey || t.safe)) return null;
    const dashKey = dash ? (escape ? 'dash' : t.dashKey) : null;
    const escapeKey = escape ? t.escapeKey : null;
    if (dash && escape && t.mains < (escapeKey === 'slip' ? 1 : 2)) return null;
    return { dashKey, escapeKey };
  }
  globalThis.ReachRules = { exits, weapons, range, valid, cost };
})();
