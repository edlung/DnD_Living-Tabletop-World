// Table notes, never canonical engine state. No choices inferred from page turns.
(() => {
  const { read, write, tell, exclusive } = window.AtTable;
  const { entry, record, fields } = window.TableBackup;
  const { pages, thumbs, places } = window.Lantern;
  const { people } = window.Lighthouse;
  const heroes = window.LighthouseHeroes;
  const cast = new Set(thumbs.flatMap((f) => f.chapter.people));
  const key = 'world';
  const bonds = { neutral: 'Знакомы', trust: 'Доверяет', wary: 'Ждёт объяснения' };
  const standing = {
    neutral: 'Встречают спокойно',
    trust: 'Готовы помочь',
    wary: 'Есть нерешённый спор',
  };
  const fresh = () => ({ opened: [], route: [], contacts: {}, shores: {}, party: {}, played: {} });
  const rules = window.LighthouseEchoes;
  const exists = (obj, k) => typeof k === 'string' && Object.hasOwn(obj, k);
  const place = (k) => exists(places, k);
  const scene = (i) => Number.isInteger(i) && i >= 0 && i < pages.length;
  const text = (s, n) => typeof s === 'string' && s.length <= n;
  const each = (obj, check) => record(obj) && Object.entries(obj).every(([k, v]) => check(k, v));
  const attitude = (v) =>
    fields(v, ['tone', 'reason']) && exists(bonds, v.tone) && text(v.reason, 240);
  function valid(data) {
    return (
      (fields(data, Object.keys(fresh())) ||
        (fields(data, [...Object.keys(fresh()), 'shared']) && data.shared === true)) &&
      Array.isArray(data.opened) &&
      data.opened.every(place) &&
      new Set(data.opened).size === data.opened.length &&
      Array.isArray(data.route) &&
      data.route.length <= 120 &&
      data.route.every((i) => scene(i) && data.opened.includes(pages[i].chapter.place)) &&
      each(data.contacts, (id, v) => cast.has(id) && attitude(v)) &&
      each(data.shores, (id, v) => place(id) && attitude(v)) &&
      each(
        data.party,
        (k, v) =>
          exists(heroes, k) &&
          fields(v, ['hp', 'state', 'wish']) &&
          (v.hp === null ||
            window.TableData.health(
              v.hp,
              window.GrowthRules.cap(k, { level: 5, boost: ['con', 'con'] }),
            )) &&
          text(v.state, 80) &&
          text(v.wish, 240),
      ) &&
      each(data.played, (id, v) => {
        if (
          !fields(v, ['from', 'choice', 'at', 'actor', 'note']) ||
          !scene(v.from) ||
          !scene(v.at) ||
          !Number.isInteger(v.choice) ||
          !(v.actor === 'crew' || exists(heroes, v.actor)) ||
          !text(v.note, 240)
        )
          return false;
        const source = pages[v.from].chapter.key;
        return (
          id === source + '-' + v.choice &&
          rules[source]?.[v.choice]?.at.includes(pages[v.at].chapter.number)
        );
      })
    );
  }
  const extension = {
    key,
    version: (d) => (d?.shared ? 12 : 4),
    snapshot: () => read(key),
    valid,
    entry: (d) => entry(key, d),
    describe: (d) =>
      (d.shared ? 'Общая карта · ' : '') +
      'Остановок ' +
      d.route.length +
      ' · отношений ' +
      Object.keys(d.contacts).length +
      ' · сыграно последствий ' +
      Object.keys(d.played).length,
  };
  const current = () => {
    const data = read(key);
    return valid(data) ? data : fresh();
  };
  const routes = () => current().route.map((i) => pages[i]);
  const who = (id) => (id === 'crew' ? 'Вся команда' : heroes[id].name);
  const signal = (entry, labels) =>
    entry ? labels[entry.tone] + (entry.reason ? ' · ' + entry.reason : '') : '';
  function describeChanges(data, put) {
    if (!data) return;
    put('Карта мира', data.shared ? 'Отметки открыты команде' : 'Только в книге');
    put('Путь', data.route.map((i) => pages[i].location).join(' → '));
    put('Открытые места', data.opened.map((k) => places[k].name).join(', '));
    for (const [k, v] of Object.entries(data.contacts)) put(people[k].name, signal(v, bonds));
    for (const [k, v] of Object.entries(data.shores)) put(places[k].name, signal(v, standing));
    for (const [k, v] of Object.entries(data.party))
      put(who(k), [v.hp ?? 'не сверено', v.state, v.wish].filter((x) => x !== '').join(' · '));
    for (const v of Object.values(data.played))
      put(
        rules[pages[v.from].chapter.key][v.choice].title,
        who(v.actor) + ' · ' + pages[v.at].page.title + ' · ' + v.note,
      );
  }
  function change(expected, mutate, after) {
    void exclusive(() => {
      const value = read(key) ?? fresh();
      if (!valid(value) || JSON.stringify(expected) !== JSON.stringify(value))
        return tell('Записи мира изменились. Откройте раздел заново для сверки.');
      const next = mutate(value);
      if (!next) return;
      if (!valid(next)) return tell('Проверьте введённые значения.');
      if (!write(key, next)) return;
      window.dispatchEvent(new Event('world-change'));
      after(next);
    });
  }
  function matches(paths) {
    const decisions = new Map();
    for (const [index, choice] of Object.entries(paths)) {
      const f = pages[index];
      const hook = rules[f.chapter.key]?.[choice];
      if (hook) {
        const id = f.chapter.key + '-' + choice;
        decisions.set(id, { id, f, choice, hook });
      }
    }
    const all = [...decisions.values()];
    const clashes = ({ f, choice }, other) => {
      if (f.chapter.key === other.f.chapter.key) {
        if (choice === other.choice || f.chapter.number === 1) return false;
        // A pause may accompany either decision about Severin, never both roles at once.
        return f.chapter.number !== 12 || (choice !== 2 && other.choice !== 2);
      }
      if (f.chapter.number !== 12) return false;
      if (choice === 2) return other.f.chapter.number === 11 && other.choice !== 2;
      return other.f.chapter.number === 10 && choice !== other.choice;
    };
    return all.map((row) => ({ ...row, conflict: all.some((other) => clashes(row, other)) }));
  }
  function entries() {
    const data = window.TableTrail.extension.snapshot();
    return matches(window.TableTrail.extension.valid(data) ? data.paths : {});
  }
  function changes(frame, world = current()) {
    return entries()
      .filter((row) => row.hook.at.includes(frame.chapter.number))
      .map((row) => ({ ...row, done: world.played[row.id] }));
  }
  function promise(id, actor, note, from, choice, frame, data, after) {
    change(
      data,
      (next) => {
        const row = changes(frame, next).find(
          (r) => r.id === id && r.f.index === from && r.choice === choice,
        );
        if (!row || row.done || row.conflict)
          return tell('Исход уже изменён. Сверьте связи сюжета.');
        next.played[id] = { actor, note, from, choice, at: frame.index };
        return next;
      },
      after,
    );
  }
  window.TableWorld = {
    extension,
    describeChanges,
    who,
    change,
    current,
    changes,
    entries,
    promise,
    bonds,
    standing,
    signal,
    cast,
    routes,
  };
})();
