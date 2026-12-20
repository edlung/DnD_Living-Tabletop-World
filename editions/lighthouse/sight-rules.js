// Portable one-square combatants. No attack totals or machine state cross
// this boundary. Coordinates are zero-based on the published 10 by 8 grid.
(() => {
  const blank = '0'.repeat(80);
  const point = (i) => ({ x: i % 10, y: Math.floor(i / 10) });
  const index = (p) => p.y * 10 + p.x;
  const squares = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  const distance = (a, b) => 5 * squares(point(a), point(b));
  const tile = (frame, cell) => Number(frame.sight?.cells[cell] ?? 0);
  const band = {
    melee: [5, 5],
    reach: [10, 10],
    throw: [20, 60],
    short: [15, 30],
    sling: [30, 120],
    bow: [80, 320],
  };
  const kind = (id, range) =>
    id === 'shortbow' ? 'bow' : id === 'handaxe' ? 'throw' : (range ?? 'melee');
  const bonus = (level) => (level === 2 ? 5 : level === 1 ? 2 : 0);
  // Traverse cell interiors, comparing the two next half-cell crossings using
  // integers. Touching a corner alone does not enter either side cell.
  function walk(a, b) {
    if (![a, b].every((n) => Number.isInteger(n) && n >= 0 && n < 80))
      throw new Error('Invalid square');
    const cells = [a],
      from = point(a),
      to = point(b);
    const dx = to.x - from.x,
      dy = to.y - from.y;
    const sx = Math.sign(dx),
      sy = Math.sign(dy) * 10;
    let x = 0,
      y = 0,
      i = a;
    while (i !== b) {
      const east = (1 + 2 * x) * Math.abs(dy),
        south = (1 + 2 * y) * Math.abs(dx);
      if (east <= south) {
        i += sx;
        x++;
      }
      if (south <= east) {
        i += sy;
        y++;
      }
      cells.push(i);
    }
    return cells;
  }
  function corner(frame, first, last) {
    const a = point(first),
      b = point(last);
    if (a.x === b.x || a.y === b.y) return -1;
    const left = b.y * 10 + a.x,
      right = a.y * 10 + b.x;
    return tile(frame, left) >= 3 && tile(frame, right) >= 3 ? Math.min(left, right) : -1;
  }
  function trace(frame, from, to, weather) {
    const pieces = frame.pieces.map(index),
      a = pieces[from],
      b = pieces[to];
    const line = walk(a, b);
    let level = 0,
      at = -1;
    for (let n = 1; n < line.length; n++) {
      const cell = line[n],
        gap = corner(frame, line[n - 1], cell);
      if (gap >= 0) {
        level = tile(frame, gap);
        at = gap;
        break;
      }
      const value = Math.max(tile(frame, cell), cell !== b && pieces.includes(cell) ? 1 : 0);
      if (value > level) {
        level = value;
        at = cell;
      }
      if (level >= 3) break;
    }
    return { a, b, level, at, sight: weather?.sight ?? 0, aim: weather?.aim ?? false, near: false };
  }
  function paths(frame, from, targets, weather) {
    const lines = targets.map((t) => trace(frame, from, t.index, weather));
    const near = lines.some((r) => distance(r.a, r.b) <= 5 && r.level < 3);
    return targets.map((t, i) => ({ ...t, ray: { ...lines[i], near } }));
  }
  function assess(ft, ray, k, manual, effects) {
    const [normal, maximum] = band[k];
    const ranged = !['melee', 'reach'].includes(k) && (k !== 'throw' || ft > 5);
    const far = ft > normal && ft <= maximum;
    const fog = !!ray.sight && ft > ray.sight;
    const close = ranged && ray.near,
      wind = ranged && ray.aim;
    const blocked = ft > maximum || fog || ray.level >= 3;
    const plus = manual === 1 || !!effects?.help || !!(effects?.down && ft <= 5);
    const minus =
      manual === -1 ||
      far ||
      wind ||
      close ||
      !!effects?.dodge ||
      !!effects?.crawl ||
      !!effects?.held ||
      !!(effects?.down && ft > 5);
    const adv = Number(plus) - Number(minus);
    return {
      ...(effects ? { effects, cancelled: plus && minus } : {}),
      ft,
      normal,
      maximum,
      ranged,
      far,
      close,
      wind,
      fog,
      blocked,
      adv,
      bonus: bonus(ray.level),
    };
  }
  const plan = (ray, k, manual = 0, effects) =>
    assess(distance(ray.a, ray.b), ray, k, manual, effects);
  const same = (a, b) =>
    ['a', 'b', 'level', 'at', 'sight', 'aim', 'near'].every((k) => a[k] === b[k]);
  function valid(path, roll) {
    const { shape, num } = globalThis.StrikeRules;
    if (
      !shape(
        path,
        'kind',
        'ray',
        'manual',
        ...(path && Object.hasOwn(path, 'effects') ? ['effects'] : []),
      ) ||
      (path.effects !== undefined &&
        (!shape(
          path.effects,
          'help',
          'dodge',
          ...['crawl', 'held', 'down'].filter((k) => path.effects?.[k] === true),
        ) ||
          typeof path.effects.help !== 'boolean' ||
          typeof path.effects.dodge !== 'boolean' ||
          !Object.values(path.effects).some(Boolean))) ||
      typeof path.kind !== 'string' ||
      !Object.hasOwn(band, path.kind) ||
      !num(path.manual, 1, -1)
    )
      return false;
    const r = path.ray;
    if (
      !shape(r, 'a', 'b', 'level', 'at', 'sight', 'aim', 'near') ||
      !num(r.a, 79) ||
      !num(r.b, 79) ||
      r.a === r.b ||
      !num(r.level, 2) ||
      !(r.level ? num(r.at, 79) && r.at !== r.a && walk(r.a, r.b).includes(r.at) : r.at === -1) ||
      !globalThis.WeatherRules.views.includes(r.sight) ||
      typeof r.near !== 'boolean' ||
      typeof r.aim !== 'boolean'
    )
      return false;
    const p = plan(r, path.kind, path.manual, path.effects);
    return !p.blocked && p.adv === roll.adv && roll.ac > p.bonus;
  }
  globalThis.SightRules = {
    blank,
    point,
    index,
    squares,
    distance,
    tile,
    band,
    kind,
    bonus,
    walk,
    trace,
    paths,
    plan,
    assess,
    same,
    valid,
  };
})();
