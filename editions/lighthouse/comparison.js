// Only validated, role-specific snapshots reach this view.
(() => {
  const { esc } = window.AtTable;
  const hero = (id) => window.LighthouseHeroes[id]?.name ?? id;
  const name = (i) => window.Lantern.pages?.[i]?.page.title;
  function powers(data, put) {
    for (const [id, d] of Object.entries(data ?? window.PowerRules.fresh())) {
      d.rows.forEach((row, i) =>
        put(
          hero(id) + ' · способность ' + (i + 1),
          row.name +
            ' · ' +
            (row.max ? row.left + '/' + row.max + ' · ' : '') +
            window.PowerRules.durations[row.rest],
        ),
      );
      d.log.forEach((r, i) => put(hero(id) + ' · запись применения ' + (i + 1), r.text));
    }
  }
  function growth(data, put) {
    for (const [id, d] of Object.entries(data ?? {})) {
      const who = hero(id);
      put(who + ' · уровень', d.level);
      put(who + ' · опыт', d.xp);
      put(who + ' · улучшения', window.GrowthStats.labels(d.boost));
      d.log.forEach((item, i) =>
        put(who + ' · запись опыта ' + (i + 1), window.GrowthStats.history(item, d)),
      );
    }
  }
  function life(data, put, book = false) {
    for (const [id, d] of Object.entries(data ?? {})) {
      const who = hero(id);
      if (book) put(who + ' · здоровье', d.hp);
      put(who + ' · временные', d.temp);
      put(who + ' · состояния', d.states.join(', '));
      d.log.forEach((r, i) =>
        put(who + ' · запись здоровья ' + (i + 1), window.LifeRules.describe(r)),
      );
    }
  }
  function adventure(d, put) {
    if (!d) return;
    window.CalendarTime.compare(d, put);
    if (d.loot) window.LootView.compare(d.loot, put);
    if (d.road) window.RoadView.compare(d.road, put);
    if (d.camp) window.CampView.compare(d.camp, put);
    d.weather?.rows.forEach(({ at, value: v }, i) => {
      const r = window.WeatherRules;
      put(
        i ? 'Погода · запись ' + (i + 1) : 'Погода сейчас',
        [
          window.CalendarTime.stamp(at),
          r.title(v),
          r.travel(v),
          r.combat(v),
          v.note,
          v.screen ? 'Сводка на ТВ' : '',
        ]
          .filter(Boolean)
          .join(' · '),
      );
    });
    for (const t of d.tasks) {
      const name = 'Задание №' + t.id;
      put(name, t.title + ' · ' + window.QuestForm.actor(t.owner));
      t.steps.forEach((s, i) =>
        put(
          name + ' · цель ' + (i + 1),
          (s.done ? 'Готово' : 'В работе') +
            ' · ' +
            (s.text || t.title) +
            ' · ' +
            window.QuestForm.actor(s.by),
        ),
      );
    }
    for (const n of d.notes)
      put(
        'Журнал №' + n.id,
        [window.QuestForm.actor(n.by), n.kind, window.QuestRules.find(d, n.task)?.title, n.text]
          .filter(Boolean)
          .join(' · '),
      );
  }
  function player(data, put) {
    const map = data.extras?.sheetChart;
    if (map) {
      put('Карта с диска', map.sites.map((s) => s.name).join(', '));
      put('Путь', map.route.map((i) => map.sites[i].name).join(' → '));
    }
    adventure(data.extras?.sheetAdventure, put);
    window.GearView.compare(data.extras?.sheetGear, put);
    window.CraftView.compare(data.extras?.sheetCraft, put);
    window.MarketView.compare(data.extras?.sheetMarket, put);
    window.ContactView.compare(data.extras?.sheetContacts, put);
    window.DecisionView.compare(data.extras?.sheetDecisions, put);
    window.ClueView.compare(data.extras?.sheetClues, put);
    growth(data.extras?.sheetGrowth, put);
    life(data.extras?.sheetLife, put);
    powers(data.extras?.sheetPowers, put);
    put('Выбран', hero(data.selected));
    for (const { hero: id, hp } of data.party) {
      const who = hero(id);
      put(who + ' · здоровье', hp);
      const kit = data.extras?.[id] ?? window.Satchel.initial(id);
      put(who + ' · заметки', kit.notes);
      kit.items.forEach(({ name, count }, i) => put(who + ' · ' + (i + 1), name + ' × ' + count));
    }
    put('Казна', data.extras?.purse?.coins ?? 0);
    data.extras?.purse?.log.forEach((v, i) =>
      put('Операция ' + (i + 1), hero(v.by) + ' · ' + v.delta + ' ' + v.why),
    );
  }
  function master(data, put) {
    const extra = data.extras ?? {};
    const goods = extra.inventory;
    for (const row of extra.strikes ?? []) put('Атака №' + row.n, window.StrikeJournal.line(row));
    adventure(goods?.adventure, put);
    window.GearView.compare(goods?.gear, put);
    window.CraftView.compare(goods?.craft, put);
    window.MarketView.compare(goods?.market, put);
    window.ContactView.compare(goods?.contacts, put);
    window.DecisionView.compare(goods?.decisions, put);
    window.ClueView.compare(goods?.clues, put);
    growth(goods?.growth, put);
    powers(goods?.powers, put);
    life(goods?.life, put, true);
    put('Общая казна', goods?.purse.coins ?? 0);
    goods?.purse.log.forEach((row, i) =>
      put(
        'Монеты · ' + (i + 1),
        (row.by === 'dm' ? 'Мастер' : hero(row.by)) + ' · ' + row.delta + ' ' + row.why,
      ),
    );
    const bags = goods?.bags ?? window.TradeRules.fresh(window.LighthouseHeroes).bags;
    for (const [id, bag] of Object.entries(bags))
      bag.items.forEach((v, i) => put(hero(id) + ' · вещь ' + (i + 1), v.name + ' × ' + v.count));
    const pages = window.Lantern.pages;
    put('Чтение', name(data.last));
    put('Закладка', name(data.bookmark));
    pages.forEach(({ page, index, chapter }) => {
      put(page.title, data.decisions[page.key]);
      put(page.title + ' · последствие', chapter.consequences[extra.trail?.paths[index]]?.if);
    });
    extra.trail?.nights.forEach((n, i) =>
      put('Вечер · ' + (i + 1), n.summary + ' → ' + name(n.scene)),
    );
    extra.trail?.tasks.forEach((t, i) =>
      put('Дело · ' + (i + 1), name(t.scene) + ' · ' + t.text + (t.done ? ' ✓' : '')),
    );
    for (const [id, { title, actors }] of Object.entries(window.Lighthouse.fights)) {
      const frame = data.battles[id],
        queue = extra.initiative?.[id];
      put(title + ' · раунд', frame?.round ?? 1);
      put(title + ' · ход', actors[frame?.turn ?? 0].name);
      put(
        title + ' · очередь',
        (queue?.order ?? actors.map((_, i) => i)).map((i) => actors[i].name).join(', '),
      );
      actors.forEach((a, i) => {
        const key = title + ' · ' + a.name;
        const p = frame?.pieces[i] ?? a;
        put(key + ' · клетка', 'АБВГДЕЖЗИК'[p.x] + (p.y + 1));
        put(key + ' · здоровье', data.encounterHealth?.[id]?.[a.id] ?? a.hp);
        put(key + ' · пометка мастера', queue?.states[i]);
      });
    }
    window.TableWorld?.describeChanges(extra.world, put);
    window.TableCouncil?.describeChanges(extra.council, put);
    window.RoundNotes?.describeChanges(extra.timers, put);
  }
  window.TableComparison = (host, role, now, after) => {
    const describe = role === 'player' ? player : master;
    const values = (data) => {
      const map = new Map();
      const put = (k, v) => map.set(k, v === undefined || v === '' ? undefined : String(v));
      describe(data, put);
      window.HeroPaths.describeChanges(data.extras, put);
      return map;
    };
    const a = values(now),
      b = values(after);
    const changes = [];
    for (const key of new Set([...a.keys(), ...b.keys()])) {
      const from = a.get(key),
        to = b.get(key);
      if (from !== to)
        changes.push(
          `<li><strong>${esc(key)}</strong><div>${esc(from ?? 'Нет записи')} → ${esc(to ?? 'Нет записи')}</div></li>`,
        );
    }
    host.innerHTML = changes.length
      ? `<details ${changes.length <= 6 ? 'open' : ''}><summary>Что изменится · ${changes.length}</summary><ol>${changes.join('')}</ol></details>`
      : '<p>Игровые значения совпадают.</p>';
  };
})();
