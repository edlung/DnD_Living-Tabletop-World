// The catalogue, stock and receipts are public at the table. A plan belongs to
// one hero. Commands reference a published card and never supply a bag or cost.
(() => {
  const ids = globalThis.PowerRules.keys,
    limit = 48;
  const errors = {
    craftInput: 'Проверьте название, вид и количество. Каждый материал нужен одной строкой.',
    craftDuplicate: 'Такая запись уже есть. Измените её или укажите другое место сбора.',
    craftLimit: 'В мастерской до 48 записей. Удалите ненужную запись.',
    craftClosed: 'Сбор или работа приостановлены. Обратитесь к мастеру.',
    craftChanged: 'Условия изменились. Сверьте запись заново.',
    craftEmpty: 'В этом месте осталось меньше материала. Сверьте остаток.',
    craftShort: 'Для работы не хватает материалов.',
    craftQty: 'Введите целое количество от 1 до 999.',
    craftPlan: 'План уже изменился. Сверьте его заново.',
    craftRollback: 'Не удалось вернуть прежние записи. Сверьте рюкзак и мастерскую по копии.',
  };
  const item = (name, count = 1, kind = 'supply') => ({ name, count, kind });
  const source = (place, name, count) => ({
    mode: 'gather',
    place,
    open: true,
    out: item(name, count),
    need: [],
  });
  const recipe = (out, need, upgrade = false) => ({
    mode: upgrade ? 'upgrade' : 'make',
    place: '',
    open: true,
    out,
    need,
  });
  const kits = [
    {
      name: 'Фонарная гавань',
      cards: [
        source('Старый причал', 'Медь', 8),
        source('Прибрежный луг', 'Лён', 8),
        source('Песчаная коса', 'Морское стекло', 4),
        recipe(item('Фонарь', 1, 'item'), [item('Медь', 2), item('Лён')]),
        recipe(
          item('Штормовой фонарь', 1, 'item'),
          [item('Фонарь', 1, 'item'), item('Лён'), item('Морское стекло')],
          true,
        ),
        recipe(item('Сигнальный огонь', 2), [item('Медь'), item('Лён')]),
      ],
    },
    {
      name: 'Походная стоянка',
      cards: [
        source('У ручья', 'Крапива', 12),
        source('Опушка', 'Сосновая смола', 6),
        source('Осыпь', 'Кремень', 4),
        recipe(item('Верёвка', 1, 'item'), [item('Крапива', 3)]),
        recipe(
          item('Просмолённая верёвка', 1, 'item'),
          [item('Верёвка', 1, 'item'), item('Сосновая смола', 2)],
          true,
        ),
        recipe(item('Огниво', 1, 'item'), [item('Кремень', 2), item('Сосновая смола')]),
      ],
    },
  ];
  const fields = (v, ...keys) =>
    !!v &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    Object.keys(v).length === keys.length &&
    keys.every((k) => Object.hasOwn(v, k));
  const num = (x, max = Number.MAX_SAFE_INTEGER, min = 0) =>
    Number.isSafeInteger(x) && x >= min && x <= max;
  const pos = (x, max) => num(x, max, 1);
  const text = (s, n) =>
    typeof s === 'string' && s.length <= n && s === s.trim() && !/[\r\n\t]/.test(s);
  const row = (v, empty = false, batches = 1) =>
    fields(v, 'kind', 'name', 'count') &&
    ['item', 'supply'].includes(v.kind) &&
    text(v.name, 100) &&
    !!v.name &&
    num(v.count, 999 * batches, empty ? 0 : 1);
  const norm = (s) => s.trim().replace(/\s+/g, ' ').toLowerCase();
  const key = (v) => v.kind + ' ' + norm(v.name),
    same = (a, b) => key(a) === key(b);
  const signature = (c) =>
    JSON.stringify([c.mode, key(c.out), c.mode === 'gather' ? norm(c.place) : '']);
  const unique = (values) => new Set(values).size === values.length;
  const gather = (c) => c.mode === 'gather',
    upgrade = (c) => c.mode === 'upgrade';
  function formula(c, qty = 1) {
    if (
      !['gather', 'make', 'upgrade'].includes(c.mode) ||
      !text(c.place, 80) ||
      !row(c.out, gather(c)) ||
      !Array.isArray(c.need)
    )
      return false;
    if (gather(c)) return !!c.place && !c.need.length;
    return (
      c.need.length >= 1 &&
      c.need.length <= 6 &&
      c.need.every((v) => row(v, false, qty) && v.count % qty === 0) &&
      c.out.count % qty === 0 &&
      unique([c.out, ...c.need].map(key)) &&
      (!upgrade(c) ||
        (c.need.length >= 2 &&
          c.need[0].count === qty &&
          c.out.count === qty &&
          c.need[0].kind === 'item' &&
          c.out.kind === 'item'))
    );
  }
  const card = (c, d) =>
    fields(c, 'mode', 'place', 'open', 'out', 'need', ...(d ? ['id', 'terms', 'rev'] : [])) &&
    typeof c.open === 'boolean' &&
    formula(c) &&
    (!d || (pos(c.id, d.serial) && pos(c.terms, c.rev) && pos(c.rev, d.seq)));
  const fresh = () => ({ seq: 0, serial: 0, cards: [], plans: [], log: [] });
  const find = (d, id) => d.cards.find((v) => v.id === id);
  const plan = (d, by) => d.plans.find((v) => v.by === by);
  const visible = (d, by) => (d ? { ...d, plans: d.plans.filter((v) => v.by === by) } : fresh());
  function valid(d) {
    if (
      !fields(d, 'seq', 'serial', 'cards', 'plans', 'log') ||
      !pos(d.seq) ||
      !pos(d.serial, d.seq * 6) ||
      !Array.isArray(d.cards) ||
      d.cards.length > limit ||
      !d.cards.every((c) => card(c, d)) ||
      !unique(d.cards.map((c) => c.id)) ||
      !unique(d.cards.map(signature)) ||
      !Array.isArray(d.plans) ||
      d.plans.length > ids.length ||
      !unique(d.plans.map((p) => p?.by))
    )
      return false;
    for (const p of d.plans) {
      if (
        !fields(p, 'by', 'id', 'qty', 'rev') ||
        !ids.includes(p.by) ||
        !pos(p.qty, 999) ||
        !pos(p.rev, d.seq)
      )
        return false;
      const c = find(d, p.id);
      if (!c || gather(c)) return false;
    }
    if (!Array.isArray(d.log) || d.log.length > 30) return false;
    let last = d.seq;
    return d.log.every((v) => {
      if (
        !fields(v, 'id', 'by', 'mode', 'place', 'qty', 'out', 'need') ||
        !pos(v.id, last) ||
        !ids.includes(v.by) ||
        !pos(v.qty, 999) ||
        !formula(v, v.qty) ||
        (gather(v) && v.qty !== v.out.count)
      )
        return false;
      last = v.id - 1;
      return true;
    });
  }
  function command(c, host = false) {
    if (c?.type !== 'craft') return false;
    const shape = (...keys) => fields(c, 'type', 'op', ...keys);
    if (c.op === 'kit') return host && shape('index') && num(c.index, kits.length - 1);
    if (c.op === 'save')
      return (
        host &&
        shape('id', 'rev', 'card') &&
        num(c.id) &&
        num(c.rev) &&
        !!c.id === !!c.rev &&
        card(c.card)
      );
    if (!pos(c.id)) return false;
    if (['remove', 'toggle'].includes(c.op)) return host && shape('id', 'rev') && pos(c.rev);
    if (!pos(c.terms)) return false;
    if (c.op === 'plan')
      return shape('id', 'terms', 'prior', 'qty') && num(c.prior) && num(c.qty, 999);
    return (
      c.op === 'use' && shape('id', 'terms', 'version', 'qty') && num(c.version) && pos(c.qty, 999)
    );
  }
  const count = (bag, v) => bag.items.reduce((n, it) => n + (same(it, v) ? it.count : 0), 0);
  // Simulate consumption on a copy first. Using the final unit may free
  // a slot in an otherwise full bag. Abilities and unrelated stacks stay put.
  function quote(c, bag, qty) {
    const collect = gather(c),
      batch = collect ? 1 : c.out.count;
    const have = count(bag, c.out),
      made = qty * batch;
    const costs = c.need.map((v) => ({ ...v, have: count(bag, v), count: v.count * qty }));
    const short = costs.some((v) => v.have < v.count);
    let max = Math.min(
      999,
      Math.floor((999 - have) / batch),
      collect ? c.out.count : 999,
      ...costs.map((v, i) => Math.floor(v.have / c.need[i].count)),
    );
    const items = bag.items.map((v) => ({ ...v }));
    const room = items.length < 48 || items.some((v) => same(c.out, v));
    if (
      !room &&
      !c.need.some((v) => {
        const pile = items.find((it) => it.count && same(it, v));
        return pile && pile.count <= v.count * max;
      })
    )
      max = 0;
    let error = !c.open
      ? 'craftClosed'
      : !pos(qty, 999)
        ? 'craftQty'
        : collect && qty > c.out.count
          ? 'craftEmpty'
          : short
            ? 'craftShort'
            : have + made > 999
              ? 'full'
              : '';
    if (!error) {
      for (const need of costs) {
        let left = need.count;
        for (let i = 0; left && i < items.length; i++) {
          const it = items[i];
          if (!it.count || !same(it, need)) continue;
          const take = Math.min(left, it.count);
          left -= take;
          it.count -= take;
          if (!it.count) items.splice(i--, 1);
        }
      }
      const held = items.find((it) => same(it, c.out));
      if (held) held.count += made;
      else if (items.length >= 48) error = 'full';
      else items.push({ ...c.out, count: made });
    }
    return { have, costs, made, max: Math.max(0, max), error, items };
  }
  function manage(d, c, seq) {
    const old = c.id ? find(d, c.id) : null;
    if (c.id && (!old || old.rev !== c.rev)) return 'craftChanged';
    if (c.op === 'toggle') {
      old.open = !old.open;
      old.terms = old.rev = seq;
      return null;
    }
    const rows = c.op === 'kit' ? kits[c.index].cards : c.op === 'save' ? [c.card] : [];
    const rest = d.cards.filter((v) => v !== old);
    if (rest.length + rows.length > limit) return 'craftLimit';
    if (!unique([...rest, ...rows].map(signature))) return 'craftDuplicate';
    if (old) d.plans = d.plans.filter((p) => p.id !== old.id);
    const generate = (v) => ({
      ...structuredClone(v),
      id: old?.id ?? ++d.serial,
      terms: seq,
      rev: seq,
    });
    if (old) d.cards.splice(d.cards.indexOf(old), 1, ...rows.map(generate));
    else d.cards.push(...rows.map(generate));
    return null;
  }
  function perform(state, d, by, c, seq) {
    const v = find(d, c.id),
      p = plan(d, by);
    if (v && !v.open && c.op === 'use') return 'craftClosed';
    if (!v || c.terms !== v.terms) return 'craftChanged';
    if (c.op === 'plan') {
      if (gather(v) || (p?.rev ?? 0) !== c.prior || (!c.qty && p?.id !== v.id)) return 'craftPlan';
      d.plans = d.plans.filter((a) => a.by !== by);
      if (c.qty) d.plans.push({ by, id: v.id, qty: c.qty, rev: seq });
      return null;
    }
    const bag = state.bags[by];
    if (bag.version !== c.version) return 'conflict';
    const q = quote(v, bag, c.qty);
    if (q.error) return q.error;
    const row = {
      id: seq,
      by,
      mode: v.mode,
      place: v.place,
      qty: c.qty,
      out: { ...v.out, count: q.made },
      need: v.need.map((it) => ({ ...it, count: it.count * c.qty })),
    };
    if (gather(v)) {
      v.out.count -= c.qty;
      v.rev = seq;
    }
    if (p?.id === v.id) {
      if (p.qty <= c.qty) d.plans = d.plans.filter((a) => a !== p);
      else {
        p.qty -= c.qty;
        p.rev = seq;
      }
    }
    bag.items = q.items;
    bag.version = state.seq;
    d.log = [row, ...d.log.slice(0, 29)];
    return null;
  }
  function apply(state, by, c, host) {
    if (!ids.includes(by) || !command(c, host)) return 'craftInput';
    const d = (state.craft ??= fresh()),
      seq = d.seq + 1;
    const error = ['use', 'plan'].includes(c.op)
      ? perform(state, d, by, c, seq)
      : manage(d, c, seq);
    if (error) return error;
    d.seq = seq;
    return valid(d) ? null : 'craftInput';
  }
  globalThis.CraftRules = {
    ids,
    limit,
    kits,
    errors,
    fresh,
    visible,
    valid,
    command,
    apply,
    find,
    plan,
    count,
    quote,
    gather,
    upgrade,
    same,
    norm,
    signature,
  };
})();
