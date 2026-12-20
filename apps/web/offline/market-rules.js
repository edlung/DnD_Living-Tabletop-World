// Published prices are always from the hero's perspective. The book
// derives both the item and the payment from a guarded, current quote.
(() => {
  const ids = globalThis.PowerRules.keys;
  const money = 999999,
    limit = 16,
    shops = 8;
  const errors = {
    marketInput:
      'Проверьте название, остатки и цены. В одной лавке не должно быть одинаковых товаров одного вида.',
    marketChanged: 'Лавка изменилась. Проверьте товар и цену заново.',
    marketClosed: 'Лавка закрыта. Дождитесь открытия или выберите другого купца.',
    marketStock: 'У купца недостаточно товара.',
    marketTill: 'У купца не хватает монет для выкупа.',
    marketOverflow: 'У купца останется больше 999 999 монет.',
    marketFull: 'Купец хранит до 999 штук каждого товара.',
    marketRefused: 'Эту вещь купец не выкупает.',
    marketQty: 'Выберите от 1 до 999 штук.',
    marketAsk: 'Сначала отзовите предыдущую просьбу об оценке.',
    marketName: 'Уже есть купец с этим названием.',
    marketRollback: 'Не удалось вернуть прежние записи. Сверьте лавку, рюкзак и казну по копии.',
  };
  const fields = (v, ...keys) =>
    !!v &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    Object.keys(v).length === keys.length &&
    keys.every((k) => Object.hasOwn(v, k));
  const number = (v, max = Number.MAX_SAFE_INTEGER) =>
    Number.isSafeInteger(v) && v >= 0 && v <= max;
  const positive = (v, max) => number(v, max) && v > 0;
  const line = (s, n) =>
    typeof s === 'string' && s.length <= n && s === s.trim() && !/[\t\r\n]/.test(s);
  const name = (s, n) => line(s, n) && s.length > 0;
  const normal = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ');
  const kind = (k) => k === 'item' || k === 'supply';
  const unique = (rows) => new Set(rows).size === rows.length;
  const key = (v) => v.kind + ' ' + normal(v.name);
  const same = (v, w) => v.kind === w.kind && normal(v.name) === normal(w.name);
  const prices = (g) => positive(g.buy, money) && number(g.sell, g.buy);
  const good = (g, saved) =>
    fields(g, 'name', 'kind', 'count', 'buy', 'sell', ...(saved ? ['was'] : [])) &&
    name(g.name, 100) &&
    kind(g.kind) &&
    number(g.count, 999) &&
    prices(g) &&
    (!saved || g.was === null || (fields(g.was, 'buy', 'sell') && prices(g.was)));
  const validShop = (s, max) =>
    fields(s, 'name', 'place', 'open', 'coins', 'goods', ...(max ? ['id', 'rev', 'terms'] : [])) &&
    name(s.name, 60) &&
    line(s.place, 60) &&
    number(s.coins, money) &&
    typeof s.open === 'boolean' &&
    Array.isArray(s.goods) &&
    s.goods.length <= limit &&
    s.goods.every((g) => good(g, !!max)) &&
    unique(s.goods.map(key)) &&
    (!max || (positive(s.id, s.terms) && positive(s.terms, s.rev) && positive(s.rev, max)));
  const fresh = () => ({ seq: 0, shops: [], log: [], asks: [] });
  const find = (d, id) => d.shops.find((v) => v.id === id);
  function valid(d) {
    if (
      !fields(d, 'seq', 'shops', 'log', 'asks') ||
      !positive(d.seq) ||
      !Array.isArray(d.shops) ||
      d.shops.length > shops ||
      !d.shops.every((s) => validShop(s, d.seq)) ||
      !unique(d.shops.map((s) => s.id)) ||
      !unique(d.shops.map((s) => normal(s.name))) ||
      !Array.isArray(d.asks) ||
      d.asks.length > ids.length ||
      !d.asks.every(
        (a) =>
          fields(a, 'id', 'by', 'shop', 'name', 'kind') &&
          positive(a.id, d.seq) &&
          ids.includes(a.by) &&
          !!find(d, a.shop) &&
          a.id > a.shop &&
          name(a.name, 100) &&
          kind(a.kind),
      ) ||
      !unique(d.asks.map((a) => a.by)) ||
      !unique(d.asks.map((a) => a.id)) ||
      !Array.isArray(d.log) ||
      d.log.length > 30
    )
      return false;
    let max = d.seq;
    return d.log.every((row) => {
      if (
        !fields(
          row,
          'id',
          'by',
          'shop',
          'merchant',
          'op',
          'name',
          'kind',
          'qty',
          'unit',
          'total',
        ) ||
        !positive(row.id, max) ||
        !ids.includes(row.by) ||
        !positive(row.shop, row.id - 1) ||
        !name(row.merchant, 60) ||
        !['buy', 'sell'].includes(row.op) ||
        !name(row.name, 100) ||
        !kind(row.kind) ||
        !positive(row.qty, 999) ||
        !positive(row.unit, money) ||
        !positive(row.total, money) ||
        row.total !== row.qty * row.unit
      )
        return false;
      max = row.id - 1;
      return true;
    });
  }
  const visible = (d, id) => (d ? { ...d, asks: d.asks.filter((a) => a.by === id) } : fresh());
  function command(c, host = false) {
    if (c?.type !== 'market') return false;
    const shape = (...rest) => fields(c, 'type', 'op', ...rest);
    if (c.op === 'save')
      return (
        host && shape('id', 'rev', 'shop') && number(c.id) && number(c.rev) && validShop(c.shop)
      );
    if (c.op === 'toggle' || c.op === 'remove')
      return host && shape('id', 'rev') && positive(c.id) && positive(c.rev);
    if (c.op === 'dismiss') return shape('id') && positive(c.id);
    if (!positive(c.shop) || !positive(c.terms) || !number(c.version)) return false;
    const terms = ['shop', 'terms', 'version'];
    if (c.op === 'ask') return !host && shape(...terms, 'slot') && number(c.slot, 47);
    return (
      ['buy', 'sell'].includes(c.op) &&
      number(c.index, limit - 1) &&
      positive(c.qty, 999) &&
      (c.op === 'buy'
        ? shape(...terms, 'index', 'qty')
        : shape(...terms, 'index', 'qty', 'slot') && number(c.slot, 47))
    );
  }
  function quote(shop, bag, purse, c) {
    const buy = c.op === 'buy',
      item = shop?.goods[c.index];
    if (!shop || !shop.open) return { error: 'marketClosed' };
    if (!item || shop.id !== c.shop || shop.terms !== c.terms) return { error: 'marketChanged' };
    if (bag.version !== c.version) return { error: 'conflict' };
    if (!positive(c.qty, 999)) return { error: 'marketQty' };
    const part = buy ? bag.items.find((v) => same(v, item)) : bag.items[c.slot];
    const unit = buy ? item.buy : item.sell,
      total = c.qty * unit;
    if (!buy && (!part || !same(part, item))) return { error: 'conflict' };
    const have = part?.count ?? 0,
      delta = buy ? -total : total;
    const after = purse.coins + delta,
      till = shop.coins - delta;
    const count = item.count + (buy ? -c.qty : c.qty),
      held = have + (buy ? c.qty : -c.qty);
    const max = buy
      ? Math.min(
          item.count,
          Math.floor(purse.coins / unit),
          Math.floor((money - shop.coins) / unit),
          !part && bag.items.length >= 48 ? 0 : 999 - have,
        )
      : unit
        ? Math.min(
            have,
            999 - item.count,
            Math.floor(shop.coins / unit),
            Math.floor((money - purse.coins) / unit),
          )
        : 0;
    let error;
    if (!unit) error = 'marketRefused';
    else if (count < 0) error = 'marketStock';
    else if (held < 0) error = 'short';
    else if (held > 999 || (!part && bag.items.length >= 48)) error = 'full';
    else if (count > 999) error = 'marketFull';
    else if (after < 0) error = 'poor';
    else if (till < 0) error = 'marketTill';
    else if (after > money) error = 'rich';
    else if (till > money) error = 'marketOverflow';
    return { error, unit, total, delta, after, till, count, held, have, part, item, max };
  }
  function deal(state, d, by, c, seq) {
    const shop = find(d, c.shop),
      bag = state.bags[by],
      purse = state.purse;
    const q = quote(shop, bag, purse, c);
    if (q.error) return q.error;
    const { name, kind } = q.item;
    if (!q.part) bag.items.push({ name, kind, count: q.held });
    else if (q.held) q.part.count = q.held;
    else bag.items.splice(c.slot, 1);
    bag.version = state.seq;
    q.item.count = q.count;
    shop.coins = q.till;
    shop.rev = seq;
    purse.coins = q.after;
    const why =
      (c.op === 'buy' ? 'Покупка' : 'Продажа') + ' × ' + c.qty + ' · ' + name + ' · ' + shop.name;
    purse.log = [{ by, delta: q.delta, why: why.slice(0, 80) }, ...purse.log.slice(0, 29)];
    d.log = [
      {
        id: seq,
        by,
        shop: c.shop,
        merchant: shop.name,
        op: c.op,
        name,
        kind,
        qty: c.qty,
        unit: q.unit,
        total: q.total,
      },
      ...d.log.slice(0, 29),
    ];
    return null;
  }
  function manage(d, c, seq) {
    const prev = find(d, c.id);
    if (c.id ? !prev || prev.rev !== c.rev : c.rev !== d.seq || d.shops.length >= shops)
      return 'marketChanged';
    if (c.op === 'remove') {
      d.shops = d.shops.filter((s) => s !== prev);
      d.asks = d.asks.filter((a) => a.shop !== c.id);
    } else if (c.op === 'toggle') {
      prev.open = !prev.open;
      prev.terms = prev.rev = seq;
    } else {
      if (d.shops.some((s) => s !== prev && normal(s.name) === normal(c.shop.name)))
        return 'marketName';
      const goods = c.shop.goods.map((g) => {
        const older = prev?.goods.find((v) => same(g, v));
        const changed = older && (older.buy !== g.buy || older.sell !== g.sell);
        return { ...g, was: changed ? { buy: older.buy, sell: older.sell } : (older?.was ?? null) };
      });
      const next = { ...c.shop, goods, id: c.id || seq, rev: seq, terms: seq };
      if (prev) d.shops[d.shops.indexOf(prev)] = next;
      else d.shops.unshift(next);
      d.asks = d.asks.filter((a) => a.shop !== next.id || !goods.some((g) => same(g, a) && g.sell));
    }
    return null;
  }
  function ask(state, d, by, c, seq, host) {
    if (c.op === 'dismiss') {
      const a = d.asks.find((v) => v.id === c.id);
      if (!a || (!host && a.by !== by)) return 'marketChanged';
      d.asks = d.asks.filter((v) => v !== a);
      return null;
    }
    const shop = find(d, c.shop),
      bag = state.bags[by],
      item = bag.items[c.slot];
    if (!shop?.open || shop.terms !== c.terms) return 'marketChanged';
    if (d.asks.some((a) => a.by === by)) return 'marketAsk';
    if (
      bag.version !== c.version ||
      !item?.count ||
      !kind(item.kind) ||
      shop.goods.some((g) => same(g, item) && g.sell)
    )
      return 'conflict';
    d.asks.push({ by, id: seq, shop: c.shop, name: item.name.trim(), kind: item.kind });
    return null;
  }
  // Only mutate an isolated transaction. The caller saves all three records together.
  function apply(state, by, c, host) {
    if (!ids.includes(by) || !command(c, host)) return 'marketInput';
    const d = (state.market ??= fresh()),
      seq = d.seq + 1;
    const error = ['buy', 'sell'].includes(c.op)
      ? deal(state, d, by, c, seq)
      : ['ask', 'dismiss'].includes(c.op)
        ? ask(state, d, by, c, seq, host)
        : manage(d, c, seq);
    if (error) return error;
    d.seq = seq;
    return valid(d) ? null : 'marketInput';
  }
  globalThis.MarketRules = {
    valid,
    fresh,
    find,
    command,
    apply,
    visible,
    quote,
    errors,
    same,
    ids,
    limit,
    shops,
  };
})();
