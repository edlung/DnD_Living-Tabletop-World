// Only validated, role-specific snapshots reach this view.
(() => {
  const { esc } = window.AtTable;
  const hero = (id) => window.LighthouseHeroes[id]?.name ?? id;
  const name = (i) => window.Lantern.pages?.[i]?.page.title;
  function player(data, put) {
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
        put(key + ' · состояние', queue?.states[i]);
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
      const put = (k, v) => map.set(k, v === undefined || v === '' ? '—' : String(v));
      describe(data, put);
      window.HeroPaths.describeChanges(data.extras, put);
      return map;
    };
    const a = values(now),
      b = values(after);
    const changes = [];
    for (const key of new Set([...a.keys(), ...b.keys()])) {
      const from = a.get(key) ?? '—',
        to = b.get(key) ?? '—';
      if (from !== to)
        changes.push(`<li><strong>${esc(key)}</strong><div>${esc(from)} → ${esc(to)}</div></li>`);
    }
    host.innerHTML = changes.length
      ? `<details ${changes.length <= 6 ? 'open' : ''}><summary>Что изменится · ${changes.length}</summary><ol>${changes.join('')}</ol></details>`
      : '<p>Игровые значения совпадают.</p>';
  };
})();
