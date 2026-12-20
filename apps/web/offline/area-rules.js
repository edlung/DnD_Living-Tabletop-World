// Geometry and save arithmetic for the portable 10 × 8 field. The client
// can ask for a template and a square, never for a target list or a roll.
(() => {
  const R = globalThis.SightRules;
  const shapes = { burst: 'Сфера', line: 'Линия', cone: 'Конус', cube: 'Квадрат' };
  const stats = {
    str: 'Сила',
    dex: 'Ловкость',
    con: 'Телосложение',
    int: 'Интеллект',
    wis: 'Мудрость',
    cha: 'Харизма',
  };
  const sizes = [5, 10, 15, 20, 25, 30, 40, 60],
    ranges = [0, 30, 60, 90, 120, 150],
    dice = [4, 6, 8, 10, 12];
  const fire = {
    name: 'Огненный шар',
    shape: 'burst',
    size: 20,
    range: 150,
    save: 'dex',
    count: 8,
    die: 6,
    pass: 'half',
    circle: 3,
    rounds: 0,
    replace: false,
  };
  const defaults = {
    ...fire,
    name: 'Заклинание по области',
    size: 10,
    range: 60,
    count: 2,
    circle: 1,
  };
  const keys = Object.keys(fire);
  const num = (n, max, min = 0) => globalThis.StrikeRules.num(n, max, min);
  const fields = (value, ...keys) => globalThis.StrikeRules.shape(value, ...keys);
  const directed = (c) => c.shape === 'cone' || c.shape === 'line';
  const isFire = (c) => keys.every((k) => fire[k] === c[k]);
  function command(c) {
    if (c?.key === 'areaCancel') return fields(c, 'key');
    return (
      c?.key === 'area' &&
      fields(c, 'key', 'at', ...keys, ...(Object.hasOwn(c, 'effect') ? ['effect'] : [])) &&
      (!Object.hasOwn(c, 'effect') ||
        (globalThis.CharmRules.impact(c.effect) &&
          globalThis.CharmRules.validName(c.name) &&
          (!c.rounds || c.rounds === c.effect.span))) &&
      num(c.at, 79) &&
      globalThis.SpellRules.custom(c.name) &&
      (c.name.toLowerCase() !== fire.name.toLowerCase() || isFire(c)) &&
      typeof c.shape === 'string' &&
      Object.hasOwn(shapes, c.shape) &&
      sizes.includes(c.size) &&
      ranges.includes(c.range) &&
      (!directed(c) || c.range === 0) &&
      typeof c.save === 'string' &&
      Object.hasOwn(stats, c.save) &&
      num(c.count, 12) &&
      dice.includes(c.die) &&
      ['half', 'none'].includes(c.pass) &&
      num(c.circle, 3, 1) &&
      [0, 10, 100, 600].includes(c.rounds) &&
      typeof c.replace === 'boolean' &&
      (!c.replace || !!c.rounds)
    );
  }
  const delta = (a, b) => [(b % 10) - (a % 10), Math.floor(b / 10) - Math.floor(a / 10)];
  function inside(c, from, i) {
    const [x, y] = delta(from, i),
      n = c.size / 5;
    const distance = Math.max(Math.abs(x), Math.abs(y));
    if (c.shape === 'cube') return x >= 0 && y >= 0 && x < n && y < n;
    if (c.shape === 'burst') return distance <= n;
    if (!distance || distance > n) return false;
    const [dx, dy] = delta(from, c.at);
    if (c.shape === 'line') {
      // One cell per five feet, with the clicked point setting the slope.
      const scale = distance / Math.max(Math.abs(dx), Math.abs(dy));
      const step = (v) => Math.sign(v) * Math.round(Math.abs(v) * scale);
      return x === step(dx) && y === step(dy);
    }
    const forward = x * dx + y * dy;
    return forward > 0 && 2 * Math.abs(y * dx - x * dy) <= forward;
  }
  function aim(map, c) {
    const source = map.pos[2],
      from = directed(c) ? source : c.at;
    const pieces = map.pos.map(R.point),
      n = pieces.length;
    const trace = (a, b) =>
      R.trace(
        { pieces: [...pieces, R.point(a), R.point(b)], sight: { cells: map.cells } },
        n,
        n + 1,
      ).level;
    const ft = R.distance(source, from);
    let reason = '';
    if (!num(c.at, 79)) reason = 'Выберите клетку';
    else if (directed(c) && source === c.at) reason = 'Укажите направление от Аси';
    else if (ft > c.range)
      reason = c.range
        ? 'Вне дальности · ' + ft + ' фт из ' + c.range
        : 'Начало области должно быть у Аси';
    else if (source !== from && trace(source, from) >= 3) reason = 'Нет линии до выбранной клетки';
    let mask = '';
    const hits = [],
      shielded = [];
    for (let i = 0; i < 80; i++) {
      if (reason || !inside(c, from, i)) {
        mask += '0';
        continue;
      }
      const level = trace(from, i);
      mask += level < 3 ? '1' : '0';
      const actor = map.pos.indexOf(i);
      if (actor >= 0) {
        if (level < 3) hits.push({ i: actor, level });
        else shielded.push(actor);
      }
    }
    hits.sort((a, b) => a.i - b.i);
    return { mask, hits, shielded, ft, reason };
  }
  const harm = (damage, ok, pass) => (!ok ? damage : pass === 'half' ? Math.floor(damage / 2) : 0);
  const sum = (a) => a.reduce((n, v) => n + v, 0);
  const mode = (t) => Number(t.dodge) - Number(t.bound);
  function result(t, dc, damage, pass) {
    const roll = t.auto ? null : mode(t) > 0 ? Math.max(...t.rolls) : Math.min(...t.rolls);
    const total = t.auto ? null : roll + t.mod + (t.charm ?? 0) + t.cover - 2 * t.fatigue;
    const ok = total !== null && total >= dc;
    const amount = Math.floor(harm(damage, ok, pass) / (t.stone ? 2 : 1));
    return { roll, total, ok, amount };
  }
  const errors = {
    areaBlocked: 'Сменились условия. Сверьте область, ячейку и ход.',
    areaBusy: 'Сначала завершите атаку или перемещение.',
    areaCheck: 'Проверьте, кто попал в область, и подтвердите применение.',
    areaStale: 'Предложение уже изменилось. Проверьте область заново.',
  };
  globalThis.AreaRules = {
    shapes,
    stats,
    sizes,
    ranges,
    dice,
    fire,
    defaults,
    command,
    directed,
    isFire,
    aim,
    harm,
    sum,
    mode,
    result,
    errors,
  };
})();
