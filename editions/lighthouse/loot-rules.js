// A published find and its settlement share one transaction with the bags,
// party purse and progression. Player intentions are scoped by the transport.
(() => {
  const growth = globalThis.GrowthRules,
    ids = growth.ids;
  const errors = {
    lootChanged: 'Добыча или заявки изменились. Сверьте список и повторите действие.',
    lootCount: 'Распределите не больше найденного количества.',
    lootNone: 'Не выбрано ни одной награды. Выберите получателя или отмените раздачу.',
    lootInput: 'Укажите источник и хотя бы одну награду. Одинаковые вещи объедините в одну строку.',
    lootRollback: 'Не удалось вернуть прежние записи. Проверьте рюкзаки, опыт и казну по копии.',
  };
  const num = (n, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n >= 0 && n <= max;
  const line = (s, n) =>
    typeof s === 'string' && s === s.trim() && s.length <= n && !/[\r\n\t]/.test(s);
  const fields = (v, ...keys) =>
    v !== null &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    Object.keys(v).length === keys.length &&
    keys.every((k) => Object.hasOwn(v, k));
  const seats = (fn) => Object.fromEntries(ids.map((k) => [k, fn(k)]));
  const searches = (rev) => seats(() => ({ rev, text: '' }));
  const fresh = () => ({ seq: 0, searches: searches(0), live: null, log: [] });
  const unique = (a) => new Set(a).size === a.length;
  const items = (a) =>
    Array.isArray(a) &&
    a.length <= 8 &&
    a.every(
      (i) =>
        fields(i, 'name', 'kind', 'count') &&
        line(i.name, 100) &&
        !!i.name &&
        ['supply', 'item'].includes(i.kind) &&
        num(i.count, 999) &&
        i.count > 0,
    ) &&
    unique(a.map((i) => i.kind + ' ' + i.name.toLowerCase()));
  const totals = (p) =>
    fields(p, 'source', 'road', 'coins', 'xp', 'items') &&
    line(p.source, 72) &&
    !!p.source &&
    num(p.road) &&
    num(p.coins, 999999) &&
    num(p.xp, 999999) &&
    items(p.items);
  const reward = (p) => !!(p.items.length || p.coins || p.xp);
  const picks = (a, n) =>
    Array.isArray(a) && a.length <= n && a.every((i) => num(i, n - 1)) && unique(a);
  const shares = (a) =>
    Array.isArray(a) &&
    a.length <= 8 &&
    a.every(
      (row) => Array.isArray(row) && row.length === ids.length && row.every((n) => num(n, 999)),
    );
  const sum = (row) => row.reduce((a, b) => a + b, 0);
  function check(offer, split) {
    if (
      !shares(split) ||
      split.length !== offer.items.length ||
      split.some((row, i) => sum(row) > offer.items[i].count)
    )
      return 'lootCount';
    if (!offer.coins && !offer.xp && !split.some(sum)) return 'lootNone';
    return null;
  }
  function valid(d) {
    if (
      !fields(d, 'seq', 'searches', 'live', 'log') ||
      !num(d.seq) ||
      !d.seq ||
      !Array.isArray(d.log) ||
      d.log.length > 12 ||
      !fields(d.searches, ...ids) ||
      !ids.every((k) => {
        const v = d.searches[k];
        return (
          fields(v, 'rev', 'text') && num(v.rev, d.seq) && line(v.text, 100) && (!d.live || !v.text)
        );
      })
    )
      return false;
    const p = d.live;
    let limit = d.seq;
    if (p !== null) {
      if (
        !fields(p, 'id', 'offer', 'answers') ||
        !num(p.id, limit) ||
        !p.id ||
        !totals(p.offer) ||
        !reward(p.offer) ||
        !fields(p.answers, ...ids) ||
        !ids.every((k) => {
          const a = p.answers[k];
          return (
            fields(a, 'rev', 'picks') &&
            num(a.rev, limit) &&
            a.rev >= p.id &&
            (a.picks === null || picks(a.picks, p.offer.items.length))
          );
        })
      )
        return false;
      limit = p.id - 1;
    }
    return d.log.every((row) => {
      if (
        !fields(row, 'id', 'offer', 'op', 'shares') ||
        !totals(row.offer) ||
        !num(row.id, limit) ||
        !row.id
      )
        return false;
      limit = row.id - 1;
      if (row.op === 'award') return !check(row.offer, row.shares);
      return (
        row.shares === null &&
        (row.op === 'empty' ? !reward(row.offer) : row.op === 'cancel' && reward(row.offer))
      );
    });
  }
  function command(c, host = false) {
    if (c?.type !== 'loot' || !num(c.rev)) return false;
    const shape = (...args) => fields(c, 'type', 'op', 'rev', ...args);
    if (c.op === 'search') return !host && shape('text') && line(c.text, 100);
    if (c.op === 'start') return host && shape('offer') && totals(c.offer) && reward(c.offer);
    if (c.op === 'empty')
      return host && shape('source', 'road') && line(c.source, 72) && !!c.source && num(c.road);
    if (!num(c.id) || c.id === 0) return false;
    if (c.op === 'wish') return !host && shape('id', 'picks') && picks(c.picks, 8);
    if (c.op === 'cancel') return host && shape('id');
    return host && c.op === 'award' && shape('id', 'shares') && shares(c.shares);
  }
  function capacity(state, offer, split) {
    if (offer.coins && state.purse.coins + offer.coins > 999999) return { error: 'rich' };
    for (const [j, id] of ids.entries()) {
      if (offer.xp && growth.row(state.growth, id).xp + offer.xp > 999999)
        return { error: 'xpCeiling', id };
      if (!offer.items.length) continue;
      const { items } = state.bags[id];
      let size = items.length;
      for (const [i, item] of offer.items.entries()) {
        const count = split[i][j];
        if (!count) continue;
        const same = items.find((v) => v.name === item.name && v.kind === item.kind);
        if (same ? same.count + count > 999 : ++size > 48)
          return { error: 'recipient', id, item: item.name };
      }
    }
    return null;
  }
  // Work on a detached transaction only. A failure discards every write.
  function pay(state, offer, split, by, local) {
    const problem = check(offer, split) ?? capacity(state, offer, split)?.error;
    if (problem) return problem;
    for (const [i, row] of split.entries()) {
      for (const [j, count] of row.entries()) {
        if (!count) continue;
        const item = offer.items[i],
          bag = state.bags[ids[j]];
        const same = bag.items.find((x) => x.name === item.name && x.kind === item.kind);
        if (same) same.count += count;
        else bag.items.push({ ...item, count });
        bag.version = state.seq;
      }
    }
    const note = 'Добыча · ' + offer.source;
    if (offer.coins) {
      const purse = state.purse;
      purse.coins += offer.coins;
      purse.log = [
        { by: local ? by : 'dm', delta: offer.coins, why: note.slice(0, 80) },
        ...purse.log.slice(0, 29),
      ];
    }
    if (offer.xp) {
      const result = growth.change(
        state,
        ids[0],
        {
          type: 'growth',
          op: 'award',
          scope: 'each',
          amount: offer.xp,
          note,
          versions: growth.versions(state, ids[0], 'each'),
        },
        true,
      );
      if (result.error) return result.error;
      state.growth = result.next.growth;
    }
    return null;
  }
  function apply(state, by, c, local = false) {
    if ((!ids.includes(by) && by !== 'dm') || !command(c, local || by === 'dm')) return 'lootInput';
    const adventure = (state.adventure ??= globalThis.QuestRules.fresh());
    const d = (adventure.loot ??= fresh()),
      p = d.live,
      seq = d.seq + 1;
    const stale = 'lootChanged';
    if (c.op === 'search') {
      if (p || c.rev !== d.searches[by].rev) return stale;
      d.searches[by] = { rev: seq, text: c.text };
    } else if (c.op === 'wish') {
      if (p?.id !== c.id || p.answers[by].rev !== c.rev || !picks(c.picks, p.offer.items.length))
        return stale;
      p.answers[by] = { rev: seq, picks: c.picks };
    } else {
      if (c.rev !== d.seq) return stale;
      if (c.op === 'start' || c.op === 'empty') {
        const offer = c.offer ?? { source: c.source, road: c.road, coins: 0, xp: 0, items: [] };
        if (
          p ||
          (offer.road &&
            (!adventure.road?.log.some((v) => v.id === offer.road) ||
              d.log.some((v) => v.offer.road === offer.road && v.op !== 'cancel')))
        )
          return stale;
        d.searches = searches(seq);
        if (c.op === 'start')
          d.live = { id: seq, offer, answers: seats(() => ({ rev: seq, picks: null })) };
        else d.log.unshift({ id: seq, offer, op: c.op, shares: null });
      } else {
        if (p?.id !== c.id) return stale;
        if (c.op === 'award') {
          const error = pay(state, p.offer, c.shares, by, local);
          if (error) return error;
        }
        d.log.unshift({ id: p.id, offer: p.offer, op: c.op, shares: c.shares ?? null });
        d.live = null;
        d.searches = searches(seq);
      }
    }
    d.log = d.log.slice(0, 12);
    d.seq = seq;
    return valid(d) ? null : 'lootInput';
  }
  globalThis.LootRules = { ids, valid, errors, fresh, command, apply, check, capacity, sum };
})();
