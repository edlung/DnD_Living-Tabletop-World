// Private, per-hero equipment. A tracked copy is never part of fungible bag
// stock. The sheet's printed weapons have fixed IDs and cannot enter trade.
(() => {
  const effects = globalThis.EffectRules;
  const ids = globalThis.PowerRules.keys;
  const slots = { weapon: 'Оружие', armor: 'Доспех', hand: 'Вторая рука', charm: 'Аксессуар' };
  const names = {
    longsword: 'Длинный меч',
    handaxe: 'Ручной топор',
    rapier: 'Рапира',
    shortbow: 'Короткий лук',
    quarterstaff: 'Боевой посох',
  };
  const printed = {
    finn: ['longsword', 'handaxe'],
    tess: ['rapier', 'shortbow'],
    asya: ['quarterstaff'],
  };
  const limit = 24;
  const errors = {
    gearProfile:
      'Оружие можно взять в руку. Чтобы изменить место другой вещи, сначала уберите её свойства.',
    gearItem: 'Выберите одну вещь из рюкзака. Расходники и способности надеть нельзя.',
    gearPrinted: 'Штатное оружие остаётся у героя. Его можно взять в руки или убрать в запас.',
    gearMissing: 'Вещь уже переместили. Проверьте снаряжение.',
    gearBroken: 'Сломано. Сначала восстановите хотя бы одно деление прочности.',
    gearDamaged: 'Сначала полностью почините вещь. В запасе износ сохраняется.',
    gearLimit: 'В снаряжении до 24 вещей из рюкзака. Верните одну исправную вещь в рюкзак.',
    gearShort: 'Не хватает материала. Уменьшите объём ремонта или пополните рюкзак.',
    gearRange: 'Проверьте прочность и число делений.',
    gearRollback: 'Не удалось вернуть прежние записи. Проверьте рюкзак и снаряжение по копии.',
  };
  const dataFields = (obj, ...keys) =>
    !!obj &&
    typeof obj === 'object' &&
    !Array.isArray(obj) &&
    Object.keys(obj).length === keys.length &&
    keys.every((k) => Object.hasOwn(obj, k));
  const num = (n, max = Number.MAX_SAFE_INTEGER, min = 0) =>
    Number.isSafeInteger(n) && n >= min && n <= max;
  const pos = (n, max) => num(n, max, 1);
  const text = (s) => typeof s === 'string' && s.length <= 100 && !!s.trim();
  const mat = (s) => text(s) && s.trim() === s && !/[\r\n\t]/.test(s);
  const slot = (s) => typeof s === 'string' && Object.hasOwn(slots, s);
  const version = (d) =>
    Object.values(d.people).some((a) => [...a.pieces, ...a.log].some((p) => p.effect?.range))
      ? 26
      : Object.values(d.people).some(
            (a) => a.pieces.some((p) => p.effect) || a.log.some((v) => v.op === 'effect'),
          )
        ? 24
        : 23;
  const extra = (v) => (v && Object.hasOwn(v, 'effect') ? ['effect'] : []);
  const initial = (by) => ({
    pieces: printed[by].map((base, i) => ({
      id: i + 1,
      name: names[base],
      base,
      slot: 'weapon',
      on: false,
      hp: 5,
      max: 5,
      material: 'Медь',
    })),
    log: [],
  });
  const fresh = () => ({ seq: 0, people: {} });
  const row = (d, by) => d?.people[by] ?? initial(by);
  const visible = (d, by) =>
    d?.people[by] ? { seq: d.people[by].log[0].n, people: { [by]: d.people[by] } } : undefined;
  const active = (a, s) => a.pieces.find((p) => p.on && p.slot === s);
  const find = (a, id) => a.pieces.find((p) => p.id === id);
  const unique = (a) => new Set(a).size === a.length;
  const standard = (p, by) =>
    p.id <= 2 ? printed[by][p.id - 1] === p.base && p.name === names[p.base] : p.base === '';
  const validPiece = (p, by, seq) =>
    dataFields(p, 'id', 'base', 'name', 'on', 'slot', 'hp', 'max', 'material', ...extra(p)) &&
    (!Object.hasOwn(p, 'effect') ||
      (effects.valid(p.effect) &&
        Object.keys(p.effect).length > 0 &&
        effects.accepts(p, p.effect))) &&
    pos(p.id, seq + 2) &&
    text(p.name) &&
    standard(p, by) &&
    slot(p.slot) &&
    effects.fits(p, p.slot) &&
    typeof p.on === 'boolean' &&
    pos(p.max, 99) &&
    num(p.hp, p.max) &&
    (!p.on || !!p.hp) &&
    mat(p.material);
  function receipt(v, last, by) {
    if (
      !dataFields(
        v,
        'id',
        'n',
        'op',
        'slot',
        'name',
        'from',
        'to',
        'max',
        'spent',
        'material',
        'swap',
        ...(v?.op === 'effect' ? ['effect'] : []),
      ) ||
      !pos(v.n, last) ||
      !pos(v.id, v.n + 2) ||
      !slot(v.slot) ||
      !text(v.name) ||
      !num(v.from, 99) ||
      !pos(v.max, 99) ||
      !num(v.to, v.max) ||
      !mat(v.material) ||
      !num(v.spent, 99) ||
      !num(v.swap, v.n + 2) ||
      v.swap === v.id
    )
      return false;
    if (v.id <= 2 && v.name !== names[printed[by][v.id - 1]]) return false;
    if (v.swap && v.op !== 'take' && v.op !== 'equip') return false;
    if (v.op === 'repair') return v.spent > 0 && v.spent === v.to - v.from;
    if (v.spent !== 0) return false;
    if (v.op === 'effect')
      return (
        v.from === v.to &&
        effects.valid(v.effect) &&
        effects.accepts({ base: v.id <= 2, slot: v.slot }, v.effect)
      );
    if (v.op === 'adjust') return true;
    if (v.op === 'wear') return v.from <= v.max && v.from > v.to;
    if (v.from !== v.to || !v.to) return false;
    if (v.op === 'take') return v.id === v.n + 2 && v.to === v.max;
    if (v.op === 'store') return v.id > 2 && v.to === v.max;
    return v.op === 'equip' || v.op === 'stow';
  }
  function valid(d) {
    if (
      !dataFields(d, 'seq', 'people') ||
      !pos(d.seq, Number.MAX_SAFE_INTEGER - 2) ||
      !d.people ||
      typeof d.people !== 'object' ||
      Array.isArray(d.people)
    )
      return false;
    const who = Object.keys(d.people),
      events = [];
    if (!who.length || !who.every((k) => ids.includes(k))) return false;
    for (const by of who) {
      const a = d.people[by];
      if (
        !dataFields(a, 'pieces', 'log') ||
        !Array.isArray(a.pieces) ||
        a.pieces.length > limit + printed[by].length ||
        !a.pieces.every((p) => validPiece(p, by, d.seq)) ||
        !unique(a.pieces.map((p) => p.id)) ||
        !unique(a.pieces.filter((p) => p.on).map((p) => p.slot)) ||
        !printed[by].every((key, i) => find(a, i + 1)?.base === key) ||
        !Array.isArray(a.log) ||
        !a.log.length ||
        a.log.length > 20
      )
        return false;
      let last = d.seq;
      const seen = new Set(),
        checked = new Set();
      for (const v of a.log) {
        if (!receipt(v, last, by)) return false;
        if (!seen.has(v.id)) {
          const p = find(a, v.id);
          if (
            v.op === 'store'
              ? !!p
              : !p ||
                p.name !== v.name ||
                p.hp !== v.to ||
                p.max !== v.max ||
                p.material !== v.material ||
                p.slot !== v.slot
          )
            return false;
          seen.add(v.id);
        }
        if (v.op === 'effect' && !checked.has(v.id)) {
          const piece = find(a, v.id);
          if (piece && !effects.same(piece.effect, v.effect)) return false;
          checked.add(v.id);
        }
        last = v.n - 1;
        events.push(v.n);
      }
    }
    return unique(events) && events.includes(d.seq);
  }
  function command(c, host = false) {
    if (c?.type !== 'gear' || !num(c.version)) return false;
    const form = (...keys) => dataFields(c, 'type', 'op', 'version', ...keys);
    if (c.op === 'take')
      return (
        form('index', 'slot', 'max', 'material') &&
        num(c.index, 47) &&
        slot(c.slot) &&
        pos(c.max, 99) &&
        mat(c.material)
      );
    if (!pos(c.id)) return false;
    if (c.op === 'effect') return host && form('id', 'effect') && effects.valid(c.effect);
    if (c.op === 'equip') return form('id', 'slot') && slot(c.slot);
    if (c.op === 'wear' || c.op === 'repair') return form('id', 'amount') && pos(c.amount, 99);
    if (c.op === 'adjust')
      return (
        host &&
        form('id', 'hp', 'max', 'material') &&
        pos(c.max, 99) &&
        num(c.hp, c.max) &&
        mat(c.material)
      );
    return (c.op === 'stow' || c.op === 'store') && form('id');
  }
  const norm = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ');
  const matches = (it, p) => it.kind === 'supply' && norm(it.name) === norm(p.material);
  const count = (items, p) => items.reduce((n, it) => n + (matches(it, p) ? it.count : 0), 0);
  function spend(items, p, amount) {
    for (let i = 0; i < items.length && amount; i++) {
      const it = items[i];
      if (!it.count || !matches(it, p)) continue;
      const used = Math.min(amount, it.count);
      amount -= used;
      it.count -= used;
      if (!it.count) items.splice(i--, 1);
    }
  }
  function available(items, p) {
    const pile = items.find((it) => it.kind === 'item' && it.name === p.name && it.count < 999);
    if (pile) return pile;
    return items.length < 48 && !items.some((it) => it.kind === 'item' && it.name === p.name);
  }
  // Invoked on the isolated inventory copy, under the same lock as a trade.
  function apply(state, by, c, host) {
    if (!ids.includes(by) || !command(c, host)) return 'invalid';
    const bag = state.bags[by];
    if (c.version !== bag.version) return 'conflict';
    const d = (state.gear ??= fresh()),
      a = (d.people[by] ??= initial(by)),
      n = d.seq + 1;
    const { op } = c,
      items = bag.items;
    let p = find(a, c.id),
      swap = 0;
    if (op === 'take') {
      const it = items[c.index];
      if (it?.kind !== 'item' || !it.count) return 'gearItem';
      if (a.pieces.length >= limit + printed[by].length) return 'gearLimit';
      p = {
        id: n + 2,
        name: it.name,
        base: '',
        on: false,
        slot: c.slot,
        hp: c.max,
        max: c.max,
        material: c.material,
      };
      a.pieces.push(p);
      if (!--it.count) items.splice(c.index, 1);
    }
    if (!p) return 'gearMissing';
    const from = p.hp;
    if (op === 'take' || op === 'equip') {
      if (!effects.fits(p, c.slot)) return p.base ? 'gearPrinted' : 'gearProfile';
      if (!p.hp) return 'gearBroken';
      const old = active(a, c.slot);
      if (old === p) return 'conflict';
      if (old) {
        old.on = false;
        swap = old.id;
      }
      p.on = true;
      p.slot = c.slot;
    } else if (op === 'stow') {
      if (!p.on) return 'conflict';
      p.on = false;
    } else if (op === 'store') {
      if (p.base) return 'gearPrinted';
      if (p.hp !== p.max) return 'gearDamaged';
      const pile = available(items, p);
      if (!pile) return 'full';
      if (pile === true) items.push({ kind: 'item', name: p.name, count: 1 });
      else pile.count++;
      a.pieces.splice(a.pieces.indexOf(p), 1);
    } else if (op === 'wear') {
      if (c.amount > p.hp) return 'gearRange';
      p.hp -= c.amount;
    } else if (op === 'repair') {
      if (c.amount > p.max - p.hp) return 'gearRange';
      if (c.amount > count(items, p)) return 'gearShort';
      spend(items, p, c.amount);
      p.hp += c.amount;
    } else if (op === 'effect') {
      if (!effects.accepts(p, c.effect)) return 'gearProfile';
      if (effects.same(p.effect, c.effect)) return 'conflict';
      if (Object.keys(c.effect).length) p.effect = { ...c.effect };
      else delete p.effect;
    } else if (op === 'adjust') {
      p.hp = c.hp;
      p.max = c.max;
      p.material = c.material;
    }
    if (!p.hp) p.on = false;
    d.seq = n;
    a.log.unshift({
      n,
      op,
      id: p.id,
      slot: p.slot,
      name: p.name,
      from,
      to: p.hp,
      max: p.max,
      material: p.material,
      spent: op === 'repair' ? c.amount : 0,
      swap,
      ...(op === 'effect' ? { effect: { ...c.effect } } : {}),
    });
    if (a.log.length > 20) a.log.pop();
    bag.version = state.seq;
    return valid(d) ? null : 'invalid';
  }
  globalThis.GearRules = {
    ids,
    slots,
    printed,
    names,
    limit,
    errors,
    version,
    initial,
    fresh,
    row,
    visible,
    active,
    find,
    valid,
    command,
    count,
    available,
    apply,
  };
})();
