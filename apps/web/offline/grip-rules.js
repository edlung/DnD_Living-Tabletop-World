// Only the book rolls. Choices carry a figure number or a skill, never a result.
(() => {
  const attacks = ['grab', 'push', 'trip'];
  const names = {
    grab: 'Захват',
    push: 'Толчок',
    trip: 'Сбить с ног',
    breakFree: 'Освобождение',
    letGo: 'Отпустить',
    rise: 'Встать',
  };
  const skills = { athletics: 'Атлетика', acrobatics: 'Акробатика', str: 'Сила', dex: 'Ловкость' };
  const shape = (v, ...k) => globalThis.StrikeRules.shape(v, ...k);
  const num = (v, hi, lo = 0) => globalThis.StrikeRules.num(v, hi, lo);
  const escape = ['athletics', 'acrobatics'];
  function command(c) {
    if (!c || typeof c.key !== 'string') return false;
    if (c.key === 'rise') return shape(c, 'key');
    if (c.key === 'breakFree') return shape(c, 'key', 'skill') && escape.includes(c.skill);
    return (
      (attacks.includes(c.key) || c.key === 'letGo') &&
      shape(c, 'key', 'target') &&
      num(c.target, 4)
    );
  }
  const holder = (f, i) => f.grip?.by[i] ?? -1;
  const prone = (f, i) => !!f.grip?.down[i];
  const index = (p) => p.y * 10 + p.x;
  const close = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) === 1;
  function landing(f, who, target) {
    const a = f.pieces[who],
      b = f.pieces[target];
    const x = 2 * b.x - a.x,
      y = 2 * b.y - a.y;
    if (!close(a, b)) return { why: 'Нужно подойти на 5 фт' };
    if (x < 0 || y < 0 || x >= 10 || y >= 8) return { why: 'Край поля' };
    const to = y * 10 + x;
    const wall = (i) => f.sight?.cells[i] === '4';
    if (wall(to) || (wall(y * 10 + b.x) && wall(b.y * 10 + x))) return { why: 'Мешает стена' };
    if (f.pieces.some((p) => index(p) === to)) return { why: 'Клетка занята' };
    return { to };
  }
  function change(f, mutate) {
    const by = f.pieces.map((_, i) => holder(f, i)),
      down = f.pieces.map((_, i) => prone(f, i));
    mutate(by, down);
    by.forEach((v, i) => {
      if (v !== -1 && !close(f.pieces[v], f.pieces[i])) by[i] = -1;
    });
    if (by.every((v, i) => v === holder(f, i) && down[i] === prone(f, i))) return f;
    const next = { ...f };
    if (by.some((v) => v >= 0) || down.some(Boolean)) next.grip = { by, down };
    else delete next.grip;
    return next;
  }
  const kept = (r) =>
    r.adv === 1 ? Math.max(...r.dice) : r.adv === -1 ? Math.min(...r.dice) : r.dice[0];
  function success(r) {
    if (r.auto) return true;
    const passed = kept(r) + r.bonus >= r.dc;
    return r.key === 'breakFree' ? passed : !passed;
  }
  function valid(r, n) {
    if (
      !r ||
      !num(r.who, n - 1) ||
      !num(r.target, n - 1) ||
      !Number.isSafeInteger(r.round) ||
      r.round < 1
    )
      return false;
    const base = ['key', 'who', 'target', 'round'];
    if (r.key === 'rise')
      return (
        shape(r, ...base, 'feet') && r.target === r.who && num(r.feet, 30, 5) && r.feet % 5 === 0
      );
    if (r.who < 3 === r.target < 3) return false;
    if (r.key === 'letGo') return shape(r, ...base);
    const out = r.key === 'breakFree',
      push = r.key === 'push';
    if (
      !shape(
        r,
        ...base,
        'skill',
        'dc',
        'bonus',
        'adv',
        'dice',
        'auto',
        ...(push ? ['from', 'to'] : []),
      ) ||
      !(out
        ? escape.includes(r.skill)
        : attacks.includes(r.key) && ['str', 'dex'].includes(r.skill)) ||
      !num(r.dc, 30, 1) ||
      !num(r.bonus, 30, -10) ||
      !num(r.adv, 1, -1) ||
      typeof r.auto !== 'boolean' ||
      !Array.isArray(r.dice) ||
      r.dice.length !== (r.auto ? 0 : 1 + Number(!!r.adv)) ||
      !Array.from(r.dice).every((v) => num(v, 20, 1)) ||
      (r.auto && (out || r.adv !== 0))
    )
      return false;
    const point = (i) => ({ x: i % 10, y: Math.floor(i / 10) });
    return !push || (num(r.to, 79) && num(r.from, 79) && close(point(r.from), point(r.to)));
  }
  // Saved public conditions must have a corresponding private result.
  // A hold can also end on separation or incapacity without another roll.
  function history(d, f) {
    const rows = d.contests;
    if (!rows) return !f?.grip;
    const cost = (r) => attacks.includes(r.key) || r.key === 'breakFree';
    const paid = d.usage.flatMap((u) => u.uses.map((x) => [u.who, u.round, x.key].join('/')));
    for (const r of rows.filter(cost)) {
      const ix = paid.indexOf([r.who, r.round, r.key].join('/'));
      if (ix < 0 && d.usage.length < 500) return false;
      if (ix >= 0) paid.splice(ix, 1);
    }
    if (rows.length < 20 && paid.some((k) => cost({ key: k.split('/')[2] }))) return false;
    if (!f) return true;
    return f.pieces.every((_, i) => {
      const down = rows.find(
        (r) =>
          (r.key === 'rise' && r.who === i) || (r.key === 'trip' && r.target === i && success(r)),
      );
      if (down ? prone(f, i) !== (down.key === 'trip') : prone(f, i) && rows.length < 20)
        return false;
      if (holder(f, i) < 0) return true;
      const hold = rows.find(
        (r) =>
          (r.key === 'letGo' && r.target === i) ||
          (r.key === 'breakFree' && r.who === i && success(r)) ||
          (r.key === 'grab' && r.target === i && success(r)),
      );
      return hold ? hold.key === 'grab' && hold.who === holder(f, i) : rows.length === 20;
    });
  }
  globalThis.GripRules = {
    history,
    attacks,
    names,
    skills,
    command,
    landing,
    holder,
    prone,
    change,
    kept,
    success,
    valid,
  };
})();
