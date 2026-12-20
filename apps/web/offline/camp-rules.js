// A stop is a shared proposal until the book commits the whole result.
// Readiness is advisory. Only the chosen party spends supplies and recovers.
(() => {
  const calendar = globalThis.CalendarRules,
    powers = globalThis.PowerRules;
  const ids = powers.keys,
    hero = (k) => ids.includes(k);
  const names = { finn: 'Финн', tess: 'Тэс', asya: 'Ася', dm: 'Мастер' };
  const kinds = { short: 'Привал', long: 'Ночлег' };
  const replies = {
    none: 'Без ответа',
    short: 'Нужен привал',
    long: 'Нужен ночлег',
    ready: 'Готовность подтверждена',
    watch: 'На дежурстве',
  };
  const errors = {
    campWatch: 'Дежурство короче минуты. Увеличьте время или сократите число дежурных.',
    campInput: 'Сверьте участников, длительность и количество порций.',
    campChanged: 'Данные изменились. Проверьте новые значения и повторите действие.',
    campEmpty: 'Не хватает припасов. Пополните запас или измените расход.',
    campLimit: 'Запас может содержать до 9999 порций каждого вида.',
    campTime: 'Остановка выходит за пределы календаря.',
    campFatigue: 'Усталость может быть от 0 до 6.',
    campRollback: 'Не удалось вернуть прежние данные. Проверьте копию листа.',
  };
  const fields = (v, ...keys) =>
    v &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    Object.keys(v).length === keys.length &&
    keys.every((k) => Object.hasOwn(v, k));
  const num = (n, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n >= 0 && n <= max;
  const line = (s, n) =>
    typeof s === 'string' && s.length <= n && s.trim() === s && !/[\n\t\r]/.test(s);
  const party = (keys) =>
    Array.isArray(keys) &&
    keys.length > 0 &&
    keys.length <= 3 &&
    new Set(keys).size === keys.length &&
    keys.every(hero);
  const kind = (k) => k === 'short' || k === 'long';
  function plan(v) {
    return !!(
      fields(v, 'kind', 'minutes', 'members', 'place', 'food', 'water', 'ease', 'recover') &&
      kind(v.kind) &&
      line(v.place, 100) &&
      party(v.members) &&
      num(v.minutes, 1440) &&
      v.minutes > 0 &&
      num(v.food, 9) &&
      num(v.water, 9) &&
      num(v.ease, 6) &&
      typeof v.recover === 'boolean'
    );
  }
  const fresh = () => ({
    seq: 0,
    cycle: 0,
    food: 0,
    water: 0,
    plan: null,
    people: Object.fromEntries(
      ids.map((k) => [k, { fatigue: 0, answer: 'none', rev: 0, last: null }]),
    ),
    log: [],
  });
  const current = (d) => d.camp ?? fresh();
  const allowed = (p, k, a) =>
    a === 'none' || (p ? p.members.includes(k) && ['ready', 'watch'].includes(a) : kind(a));
  function valid(d) {
    if (
      !fields(d, 'seq', 'cycle', 'food', 'water', 'plan', 'people', 'log') ||
      !num(d.seq) ||
      !d.seq ||
      !num(d.cycle, d.seq) ||
      !num(d.food, 9999) ||
      !num(d.water, 9999) ||
      !fields(d.people, ...ids) ||
      (d.plan !== null && !(d.cycle && plan(d.plan))) ||
      !Array.isArray(d.log) ||
      d.log.length !== Math.min(24, d.seq)
    )
      return false;
    return (
      ids.every((k) => {
        const h = d.people[k];
        return (
          fields(h, 'fatigue', 'answer', 'rev', 'last') &&
          num(h.fatigue, 6) &&
          num(h.rev, d.seq) &&
          h.rev >= d.cycle &&
          allowed(d.plan, k, h.answer) &&
          (h.last === null ||
            (fields(h.last, 'at', 'kind') && calendar.minute(h.last.at) && kind(h.last.kind)))
        );
      }) &&
      (!d.plan ||
        d.plan.members.filter((k) => d.people[k].answer === 'watch').length <= d.plan.minutes) &&
      d.log.every(
        (v, i) =>
          fields(v, 'rev', 'at', 'by', 'text') &&
          v.rev === d.seq - i &&
          calendar.minute(v.at) &&
          (v.by === 'dm' || hero(v.by)) &&
          line(v.text, 480) &&
          v.text.length > 0,
      )
    );
  }
  function command(c, host = false) {
    if (c?.type !== 'camp' || !num(c.rev)) return false;
    const shape = (...keys) => fields(c, 'type', 'op', 'rev', ...keys);
    switch (c.op) {
      case 'answer':
        return (
          shape('hero', 'cycle', 'value') &&
          hero(c.hero) &&
          num(c.cycle) &&
          typeof c.value === 'string' &&
          Object.hasOwn(replies, c.value)
        );
      case 'fatigue':
        return shape('members', 'delta') && party(c.members) && [1, -1].includes(c.delta);
      case 'stock':
        return (
          shape('food', 'water', 'add') &&
          num(c.food, 9999) &&
          num(c.water, 9999) &&
          c.food + c.water > 0 &&
          typeof c.add === 'boolean'
        );
      case 'pack':
        return (
          shape('item', 'count', 'version', 'resource') &&
          num(c.item, 47) &&
          num(c.count, 999) &&
          c.count > 0 &&
          num(c.version) &&
          ['food', 'water'].includes(c.resource)
        );
      case 'plan':
        return host && shape('value') && plan(c.value);
      case 'cancel':
        return host && shape();
      case 'finish':
        return (
          host &&
          shape('clock', 'quests', 'weather', 'versions') &&
          num(c.clock) &&
          num(c.quests) &&
          num(c.weather) &&
          Array.isArray(c.versions) &&
          c.versions.length === ids.length &&
          c.versions.every((n) => num(n))
        );
      default:
        return false;
    }
  }
  const amount = (food, water) => 'Еда ' + food + ' · вода ' + water;
  const actors = (list) => list.map((k) => names[k]).join(', ');
  const title = (p) => kinds[p.kind] + (p.place ? ' · ' + p.place : '');
  function estimate(d, p) {
    const s = current(d),
      now = calendar.clock(d).now,
      at = now + p.minutes;
    const food = p.food * p.members.length,
      water = p.water * p.members.length;
    const error = !calendar.minute(at)
      ? 'campTime'
      : s.food < food || s.water < water
        ? 'campEmpty'
        : null;
    const watch = p.members.filter((k) => s.people[k].answer === 'watch');
    const shift = (i) => now + Math.floor((i * p.minutes) / watch.length);
    return {
      at,
      now,
      food,
      water,
      error,
      watch: watch.map((id, i) => ({ id, from: shift(i), to: shift(i + 1) })),
    };
  }
  const versions = (data) => ids.map((k) => data[k].version);
  function finish(d, s, data, c) {
    const p = s.plan;
    if (
      !p ||
      c.clock !== calendar.clock(d).seq ||
      c.quests !== d.seq ||
      c.weather !== (d.weather?.seq ?? 0) ||
      versions(data).some((n, i) => c.versions[i] !== n)
    )
      return { error: 'campChanged' };
    const { at, food, water, error, watch } = estimate(d, p);
    if (error) return { error };
    const moved = calendar.change(d, 'dm', { type: 'calendar', op: 'set', rev: c.clock, at });
    if (moved.error) return moved;
    let changed;
    for (const k of p.members) {
      const h = s.people[k];
      h.fatigue = Math.max(0, h.fatigue - p.ease);
      h.last = { at, kind: p.kind };
      if (p.recover) {
        const result = powers.change(
          changed ?? data,
          k,
          { type: 'power', op: 'rest', all: false, kind: p.kind, versions: [data[k].version] },
          true,
        );
        if (result.error && result.error !== 'nothing') return result;
        if (result.next) changed = result.next;
      }
    }
    s.food -= food;
    s.water -= water;
    const detail = watch.length ? ' · Дежурство — ' + actors(watch.map((v) => v.id)) : '';
    return {
      next: moved.next,
      powers: changed,
      text:
        title(p) +
        ' · ' +
        p.minutes +
        ' мин · ' +
        actors(p.members) +
        detail +
        ' · Расход · ' +
        amount(food, water) +
        ' · Усталость −' +
        p.ease +
        (p.recover ? ' · Отдых учтён в способностях' : ''),
    };
  }
  function reset(s, p) {
    s.cycle = s.seq;
    s.plan = p;
    for (const h of Object.values(s.people)) {
      h.answer = 'none';
      h.rev = s.seq;
    }
  }
  // by comes from the seat. bagOwner is supplied by the book, never by a guest command.
  function change(d, by, c, { bag, bagOwner, data, local = false } = {}) {
    const host = by === 'dm' || local,
      currentCamp = current(d);
    if (!(host || hero(by)) || !command(c, host)) return { error: 'campInput' };
    const stale = { error: 'campChanged' };
    if (c.op === 'fatigue') {
      if (c.rev > currentCamp.seq || c.members.some((k) => currentCamp.people[k].rev > c.rev))
        return stale;
    } else if (c.op !== 'answer' && c.rev !== currentCamp.seq) return stale;
    const s = structuredClone(currentCamp);
    s.seq++;
    let next = d,
      text,
      restored,
      items;
    if (c.op === 'answer') {
      const h = s.people[c.hero];
      if (!host && by !== c.hero) return { error: 'campInput' };
      if (
        h.rev !== c.rev ||
        c.cycle !== s.cycle ||
        !allowed(s.plan, c.hero, c.value) ||
        h.answer === c.value
      )
        return stale;
      if (
        c.value === 'watch' &&
        s.plan.members.filter((k) => s.people[k].answer === 'watch').length >= s.plan.minutes
      )
        return { error: 'campWatch' };
      h.answer = c.value;
      h.rev = s.seq;
      text = names[c.hero] + ' · ' + (c.value === 'none' ? 'Ответ отозван' : replies[c.value]);
    } else if (c.op === 'fatigue') {
      if (!host && (c.members.length !== 1 || c.members[0] !== by)) return { error: 'campInput' };
      for (const k of c.members) {
        const h = s.people[k];
        h.rev = s.seq;
        h.fatigue += c.delta;
        if (!num(h.fatigue, 6)) return { error: 'campFatigue' };
      }
      text = 'Усталость ' + (c.delta > 0 ? '+1' : '−1') + ' · ' + actors(c.members);
    } else if (c.op === 'stock') {
      const sign = c.add ? 1 : -1;
      s.food += sign * c.food;
      s.water += sign * c.water;
      if (s.food < 0 || s.water < 0) return { error: 'campEmpty' };
      text = (c.add ? 'Пополнение' : 'Расход') + ' · ' + amount(c.food, c.water);
    } else if (c.op === 'pack') {
      if (!hero(bagOwner) || (!host && by !== bagOwner) || bag?.version !== c.version) return stale;
      items = structuredClone(bag.items);
      const row = items[c.item];
      if (row?.kind !== 'supply' || row.count < c.count) return stale;
      row.count -= c.count;
      if (!row.count) items.splice(c.item, 1);
      s[c.resource] += c.count;
      text =
        'Из рюкзака · ' +
        names[bagOwner] +
        (c.resource === 'food' ? ' · Еда +' : ' · Вода +') +
        c.count;
    } else if (c.op === 'plan') {
      text =
        (s.plan ? 'План изменён · ' : 'План · ') +
        title(c.value) +
        ' · ' +
        c.value.minutes +
        ' мин · ' +
        actors(c.value.members);
      reset(s, structuredClone(c.value));
    } else if (c.op === 'cancel') {
      if (!s.plan) return stale;
      text = 'Отменено · ' + title(s.plan);
      reset(s, null);
    } else {
      if (!data || !powers.valid(data)) return { error: 'campInput' };
      const result = finish(d, s, data, c);
      if (result.error) return result;
      next = result.next;
      text = result.text;
      restored = result.powers;
      reset(s, null);
    }
    if (s.food > 9999 || s.water > 9999) return { error: 'campLimit' };
    const row = { by, at: calendar.clock(next).now, text, rev: s.seq };
    s.log = [row, ...s.log.slice(0, 23)];
    return valid(s)
      ? { next: { ...next, camp: s }, powers: restored, items }
      : { error: 'campInput' };
  }
  globalThis.CampRules = {
    ids,
    names,
    kinds,
    replies,
    errors,
    valid,
    current,
    fresh,
    plan,
    command,
    change,
    estimate,
    versions,
    amount,
    title,
    actors,
  };
})();
