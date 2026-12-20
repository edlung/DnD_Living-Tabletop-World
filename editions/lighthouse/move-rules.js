// Weighted walking on the published ten-by-eight field. Only the book can
// supply the allowance or commit a path. Players submit just an endpoint.
(() => {
  const R = globalThis.SightRules;
  const fallen = ['без сознания', 'обездвиженность', 'окаменение', 'паралич', 'схвачен'];
  function pace(base, life, fatigue = 0) {
    const states = life?.states?.map((s) => s.toLowerCase()) ?? [];
    const held = states.find((s) => fallen.includes(s));
    const noDash = states.some((s) => s === 'оглушение' || s === 'недееспособность');
    const slow = states.includes('замедление');
    const crawl = states.includes('сбит с ног');
    const speed = life?.hp === 0 || held ? 0 : Math.max(0, base - (slow ? 10 : 0) - fatigue * 5);
    const why =
      life?.hp === 0
        ? 'Нет здоровья'
        : held
          ? 'Движение заблокировано'
          : [
              noDash ? 'Рывок недоступен' : '',
              slow ? 'Замедление −10' : '',
              fatigue ? 'Усталость −' + fatigue * 5 : '',
              crawl ? 'Ползком +5 за шаг' : '',
            ]
              .filter(Boolean)
              .join(' · ');
    return { speed, crawl, noDash, why };
  }
  const canDash = (t) => !!t.speed && !t.boost && !t.noDash && t.dashKey !== null;
  function left(t, dash = false) {
    return t.speed
      ? Math.max(0, t.speed + (t.boost || (dash && canDash(t) ? t.speed : 0)) - t.spent)
      : 0;
  }
  const rough = (f, i) => f.ground?.[i] === '1';
  function search(f, actor, t) {
    const start = R.index(f.pieces[actor]);
    const occupied = new Map(f.pieces.map((p, n) => [R.index(p), n]));
    const cells = Array.from({ length: 80 }, (_, i) => {
      const n = occupied.get(i);
      const wall = R.tile(f, i) === 4;
      const foe = n !== undefined && n < 3 !== actor < 3;
      const hard = rough(f, i) || t.step === 10 || n !== undefined;
      return {
        i,
        n,
        wall,
        blocked: wall || foe || (t.drag !== undefined && n !== undefined && n !== actor),
        hard,
        price: (hard ? 10 : 5) + (t.crawl ? 5 : 0) + (t.drag !== undefined ? 5 : 0),
        cost: Infinity,
        prev: null,
      };
    });
    // Break ties by shortest path, then fewest diagonals, then square index.
    const pending = new Set([start]);
    Object.assign(cells[start], { cost: 0, rank: 0 });
    while (pending.size) {
      let current;
      for (const k of pending) {
        const c = cells[k];
        if (!current || c.rank < current.rank || (c.rank === current.rank && k < current.i))
          current = c;
      }
      pending.delete(current.i);
      for (const delta of [-11, -10, -9, -1, 1, 9, 10, 11]) {
        const j = current.i + delta,
          next = cells[j];
        if (!next || next.blocked || R.distance(current.i, j) !== 5) continue;
        const diagonal = delta % 10 !== 0 && Math.abs(delta) > 1;
        if (diagonal) {
          const shift = Math.sign(delta) * 10;
          if (cells[current.i + shift].blocked && cells[j - shift].blocked) continue;
        }
        const cost = current.cost + next.price;
        const rank = current.rank + next.price * 10000 + 100 + Number(diagonal);
        if (next.rank !== undefined && next.rank <= rank) continue;
        Object.assign(next, { cost, rank, prev: current.i });
        pending.add(j);
      }
    }
    return cells;
  }
  function route(cells, to) {
    const end = cells[to];
    if (!end || end.n !== undefined || !Number.isFinite(end.cost)) return null;
    const path = [];
    let hard = 0;
    for (let c = end; c; c = cells[c.prev]) {
      path.push(c.i);
      if (c.hard && c.prev !== null) hard++;
    }
    return { to, cost: end.cost, path: path.reverse(), hard };
  }
  const command = (c) =>
    globalThis.StrikeRules.shape(
      c,
      'type',
      'token',
      'to',
      'dash',
      ...(c?.escape === true ? ['escape'] : []),
    ) &&
    c.type === 'walk' &&
    typeof c.token === 'string' &&
    /^[0-9a-f]{32}$/.test(c.token) &&
    Number.isInteger(c.to) &&
    c.to >= 0 &&
    c.to < 80 &&
    typeof c.dash === 'boolean';
  const errors = {
    walkStale: 'Поле или ход изменились. Выберите клетку заново.',
    walkDenied: 'Путь закрыт или не хватает движения.',
    walkBusy: 'Мастер уже рассматривает маршрут.',
  };
  globalThis.MoveRules = { canDash, pace, rough, search, route, left, command, errors };
})();
