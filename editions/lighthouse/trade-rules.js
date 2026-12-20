// Shared guards for the portable table. Notes, personal records and TV frames never enter this format.
(() => {
  const calendar = globalThis.CalendarRules,
    camp = globalThis.CampRules,
    road = globalThis.RoadRules,
    loot = globalThis.LootRules,
    market = globalThis.MarketRules,
    craft = globalThis.CraftRules,
    gear = globalThis.GearRules,
    weather = globalThis.WeatherRules,
    decisions = globalThis.DecisionRules,
    clues = globalThis.ClueRules,
    contacts = globalThis.ContactRules,
    quests = globalThis.QuestRules,
    powers = globalThis.PowerRules,
    life = globalThis.LifeRules,
    growth = globalThis.GrowthRules;
  const seats = powers.keys;
  const hero = (key) => seats.includes(key);
  const whole = (n, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n >= 0 && n <= max;
  const text = (s, n) => typeof s === 'string' && s.length <= n;
  const ticket = (s) => typeof s === 'string' && /^[a-f0-9]{32}$/.test(s);
  const exactly = (v, keys) =>
    !!v &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    Object.keys(v).length === keys.length &&
    keys.every((k) => Object.hasOwn(v, k));
  const stock = (i) =>
    exactly(i, ['name', 'kind', 'count']) &&
    text(i.name, 100) &&
    !!i.name.trim() &&
    ['item', 'supply'].includes(i.kind) &&
    whole(i.count, 999);
  const items = (a) => Array.isArray(a) && a.length <= 48 && a.every(stock);
  const purse = (d) =>
    exactly(d, ['coins', 'log']) &&
    whole(d.coins, 999999) &&
    Array.isArray(d.log) &&
    d.log.length <= 30 &&
    d.log.every(
      (r) =>
        exactly(r, ['by', 'delta', 'why']) &&
        (hero(r.by) || r.by === 'dm') &&
        Number.isInteger(r.delta) &&
        Math.abs(r.delta) <= 999999 &&
        r.delta !== 0 &&
        text(r.why, 80),
    );
  function valid(d) {
    return (
      !!d &&
      exactly(d, [
        'seq',
        'bags',
        'purse',
        'moves',
        ...[
          'powers',
          'charms',
          'life',
          'growth',
          'adventure',
          'contacts',
          'clues',
          'decisions',
          'market',
          'craft',
          'gear',
        ].filter((k) => Object.hasOwn(d, k)),
      ]) &&
      (!Object.hasOwn(d, 'charms') || globalThis.CharmState?.valid(d.charms) === true) &&
      (!Object.hasOwn(d, 'gear') || (gear.valid(d.gear) && d.gear.seq <= d.seq)) &&
      (!Object.hasOwn(d, 'craft') || (craft.valid(d.craft) && d.craft.seq <= d.seq)) &&
      (!Object.hasOwn(d, 'market') || (market.valid(d.market) && d.market.seq <= d.seq)) &&
      (!Object.hasOwn(d, 'powers') || powers.valid(d.powers)) &&
      (!Object.hasOwn(d, 'life') || life.valid(d.life)) &&
      growth.linked(d.growth, d.life, d.powers) &&
      (!Object.hasOwn(d, 'adventure') ||
        (quests.valid(d.adventure) &&
          (d.adventure.loot?.seq ?? 0) <= d.seq &&
          (d.adventure.road?.seq ?? 0) <= d.seq &&
          (d.adventure.camp?.seq ?? 0) <= d.seq &&
          d.adventure.seq + (d.adventure.clock?.seq ?? 0) + (d.adventure.weather?.seq ?? 0) <=
            d.seq)) &&
      whole(d.seq) &&
      (!Object.hasOwn(d, 'decisions') ||
        (decisions.valid(d.decisions, true) && d.decisions.seq <= d.seq)) &&
      (!Object.hasOwn(d, 'clues') || (clues.valid(d.clues, true) && d.clues.seq <= d.seq)) &&
      (!Object.hasOwn(d, 'contacts') ||
        (contacts.valid(d.contacts) &&
          d.contacts.seq <= d.seq &&
          d.contacts.people.every(
            (p) => p.by === 'dm' && p.editor === 'dm' && p.past.every((a) => a.by === 'dm'),
          ))) &&
      purse(d.purse) &&
      exactly(d.bags, seats) &&
      seats.every((key) => {
        const b = d.bags[key];
        return (
          exactly(b, ['version', 'last', 'items']) &&
          whole(b.version, d.seq) &&
          items(b.items) &&
          (b.last === '' || ticket(b.last))
        );
      }) &&
      Array.isArray(d.moves) &&
      d.moves.length <= 30 &&
      d.moves.every(
        (m) =>
          exactly(m, ['from', 'to', 'name', 'count', 'seq']) &&
          hero(m.from) &&
          hero(m.to) &&
          m.from !== m.to &&
          text(m.name, 100) &&
          !!m.name.trim() &&
          whole(m.count, 999) &&
          m.count > 0 &&
          whole(m.seq, d.seq),
      )
    );
  }
  function command(c, host = false) {
    if (c?.type === 'act') return !host && globalThis.ActionRules.command(c);
    if (c?.type === 'walk') return !host && globalThis.MoveRules.command(c);
    if (c?.type === 'strike') return !host && globalThis.StrikeRules.command(c);
    if (c?.type === 'decision') return decisions.command(c, host);
    if (c?.type === 'clue') return clues.command(c, host);
    if (c?.type === 'contact') return contacts.command(c, host);
    if (c?.type === 'gear') return gear.command(c, host);
    if (c?.type === 'craft') return craft.command(c, host);
    if (c?.type === 'market') return market.command(c, host);
    if (c?.type === 'loot') return loot.command(c, host);
    if (c?.type === 'road') return road.command(c, host);
    if (c?.type === 'camp') return camp.command(c, host);
    if (c?.type === 'weather') return host && weather.command(c);
    if (c?.type === 'calendar') return calendar.command(c, host);
    if (c?.type === 'quest') return quests.command(c);
    if (c?.type === 'growth') return growth.command(c, host);
    if (c?.type === 'life') return life.command(c);
    if (c?.type === 'power') return powers.command(c, host);
    if (!c) return false;
    if (c.type === 'opening')
      return exactly(c, ['type', 'delta']) && whole(c.delta, 999999) && c.delta > 0;
    if (c.type === 'coins')
      return (
        exactly(c, ['type', 'delta', 'why']) &&
        Number.isInteger(c.delta) &&
        c.delta !== 0 &&
        Math.abs(c.delta) <= 999999 &&
        text(c.why, 80)
      );
    if (!whole(c.version)) return false;
    if (c.type === 'import') return exactly(c, ['type', 'version', 'items']) && items(c.items);
    if (c.type === 'add') return exactly(c, ['type', 'version', 'item']) && stock(c.item);
    if (!whole(c.index, 47)) return false;
    if (c.type === 'give')
      return (
        exactly(c, ['type', 'version', 'index', 'to', 'count']) &&
        hero(c.to) &&
        whole(c.count, 999) &&
        c.count > 0
      );
    if (c.type === 'set')
      return exactly(c, ['type', 'version', 'index', 'count']) && whole(c.count, 999);
    return c.type === 'drop' && exactly(c, ['type', 'version', 'index']);
  }
  function fresh(heroes) {
    return {
      seq: 0,
      purse: { coins: 0, log: [] },
      moves: [],
      bags: Object.fromEntries(
        seats.map((id) => [
          id,
          {
            version: 0,
            last: '',
            items: [{ kind: 'item', name: heroes[id].keepsake, count: 1 }],
          },
        ]),
      ),
    };
  }
  function merge(list, item) {
    const found = list.find((v) => v.kind === item.kind && v.name === item.name);
    if (found) found.count += item.count;
    else list.push({ ...item });
    return items(list);
  }
  function change(previous, by, c, id = '') {
    // Only the live book has a battle and private targets.
    if (c?.type === 'strike' || c?.type === 'walk' || c?.type === 'act')
      return { error: 'invalid' };
    if (!valid(previous) || !hero(by) || !command(c, !id) || (id && !ticket(id)))
      return { error: 'invalid' };
    if (id && previous.bags[by].last === id) return { next: previous };
    const next = JSON.parse(JSON.stringify(previous));
    const bag = next.bags[by],
      part = bag.items[c.index];
    next.seq++;
    if (id) bag.last = id;
    if (c.type === 'decision') {
      const result = decisions.change(previous.decisions, id ? by : 'dm', c);
      if (result.error) return result;
      next.decisions = result.next;
    } else if (c.type === 'clue') {
      const result = clues.change(previous.clues, id ? by : 'dm', c);
      if (result.error) return result;
      next.clues = result.next;
    } else if (c.type === 'contact') {
      const result = contacts.change(previous.contacts, id ? by : 'dm', c);
      if (result.error) return result;
      next.contacts = result.next;
    } else if (c.type === 'gear') {
      const error = gear.apply(next, by, c, !id);
      if (error) return { error };
    } else if (c.type === 'craft') {
      const error = craft.apply(next, by, c, !id);
      if (error) return { error };
    } else if (c.type === 'market') {
      const error = market.apply(next, by, c, !id);
      if (error) return { error };
    } else if (c.type === 'loot') {
      const error = loot.apply(next, id ? by : 'dm', c);
      if (error) return { error };
    } else if (c.type === 'road') {
      const result = road.change(
        previous.adventure ?? quests.fresh(),
        id ? by : 'dm',
        c,
        globalThis.RoadPanel?.roll,
      );
      if (result.error) return result;
      next.adventure = result.next;
    } else if (c.type === 'camp') {
      const result = camp.change(previous.adventure ?? quests.fresh(), id ? by : 'dm', c, {
        data: previous.powers ?? powers.fresh(),
        bag,
        bagOwner: by,
      });
      if (result.error) return result;
      next.adventure = result.next;
      if (result.powers) next.powers = result.powers;
      if (result.items) {
        bag.items = result.items;
        bag.version = next.seq;
      }
    } else if (c.type === 'weather') {
      const result = weather.change(previous.adventure ?? quests.fresh(), c);
      if (result.error) return result;
      next.adventure = result.next;
    } else if (c.type === 'calendar') {
      const result = calendar.change(previous.adventure ?? quests.fresh(), id ? by : 'dm', c);
      if (result.error) return result;
      next.adventure = result.next;
    } else if (c.type === 'quest') {
      const result = quests.change(previous.adventure, id ? by : 'dm', c);
      if (result.error) return result;
      next.adventure = result.next;
    } else if (c.type === 'growth') {
      const result = growth.change(previous, by, c, !id);
      if (result.error) return result;
      Object.assign(next, result.next);
    } else if (c.type === 'life') {
      const result = life.change(previous.life?.[by] ?? life.initial(by), by, c, !id);
      if (result.error) return result;
      next.life = { ...next.life, [by]: result.next };
    } else if (c.type === 'power') {
      const result = powers.change(previous.powers ?? powers.fresh(), by, c, !id);
      if (result.error) return result;
      next.powers = result.next;
    } else if (c.type === 'coins' || c.type === 'opening') {
      const d = next.purse;
      if (c.type === 'opening' && (d.coins || d.log.length)) return { error: 'started' };
      d.coins += c.delta;
      if (d.coins < 0) return { error: 'poor' };
      if (d.coins > 999999) return { error: 'rich' };
      d.log = [
        {
          by: id ? by : 'dm',
          delta: c.delta,
          why: c.type === 'opening' ? 'Остаток с листа' : c.why.trim(),
        },
        ...d.log,
      ].slice(0, 30);
    } else {
      if (bag.version !== c.version) return { error: 'conflict' };
      bag.version = next.seq;
      if (c.type === 'import') {
        if (c.version !== 0) return { error: 'conflict' };
        bag.items = c.items;
      } else if (c.type === 'add') {
        if (!merge(bag.items, c.item)) return { error: 'full' };
      } else if (!part) return { error: 'conflict' };
      else if (c.type === 'give') {
        if (by === c.to || c.count > part.count) return { error: 'short' };
        const target = next.bags[c.to];
        if (!merge(target.items, { ...part, count: c.count })) return { error: 'recipient' };
        target.version = next.seq;
        part.count -= c.count;
        if (!part.count) bag.items.splice(c.index, 1);
        next.moves = [
          { seq: next.seq, from: by, to: c.to, name: part.name, count: c.count },
          ...next.moves,
        ].slice(0, 30);
      } else if (c.type === 'drop') bag.items.splice(c.index, 1);
      else part.count = c.count;
    }
    return valid(next) ? { next } : { error: 'invalid' };
  }
  function view(state, key) {
    const { items, version } = state.bags[key];
    return {
      seq: state.seq,
      powers: state.powers?.[key] ?? powers.initial(key),
      life: state.life?.[key] ?? life.initial(key),
      growth: growth.row(state.growth, key),
      clues: clues.visible(state.clues),
      decisions: decisions.visible(state.decisions),
      contacts: state.contacts ?? contacts.fresh(),
      ...(state.gear?.people[key] ? { gear: gear.visible(state.gear, key) } : {}),
      ...(state.craft ? { craft: craft.visible(state.craft, key) } : {}),
      ...(state.market ? { market: market.visible(state.market, key) } : {}),
      adventure: calendar.visible(state.adventure ?? quests.fresh()),
      items,
      version,
      purse: state.purse,
      moves: state.moves.filter((m) => m.from === key || m.to === key),
    };
  }
  const errors = {
    ...globalThis.ActionRules.errors,
    ...globalThis.MoveRules.errors,
    ...globalThis.StrikeRules.errors,
    ...decisions.errors,
    ...clues.errors,
    ...contacts.errors,
    ...growth.errors,
    ...quests.errors,
    ...calendar.errors,
    ...camp.errors,
    ...road.errors,
    ...loot.errors,
    ...market.errors,
    ...craft.errors,
    ...gear.errors,
    ...weather.errors,
    ...powers.errors,
    ...life.errors,
    invalid: 'Проверьте название и количество.',
    conflict: 'Рюкзак изменился. Сверьте остаток и повторите действие.',
    short: 'Не хватает вещей для передачи.',
    started: 'В казне уже есть операции. Остаток повторно не перенесён.',
    poor: 'Не хватает монет. Сверьте остаток.',
    rich: 'В казне может быть до 999 999 монет.',
    full: 'В рюкзаке до 48 позиций и до 999 единиц каждой.',
    recipient: 'У получателя нет места. Лимит — 48 позиций и 999 единиц каждой.',
    save: 'Книга не сохранила изменение. Проверьте хранилище мастера.',
    offline: 'Нет подтверждения от книги. Сверьте остаток после подключения.',
    busy: 'Дождитесь подтверждения предыдущего действия.',
  };
  Object.assign(globalThis, {
    TradeRules: { seats, hero, valid, command, fresh, change, view, errors, ticket },
  });
})();
