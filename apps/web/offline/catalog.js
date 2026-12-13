// Search published text and the DM's saved records locally. No query is persisted.
(() => {
  const { esc } = window.AtTable;
  const { pages, thumbs } = window.Lantern;
  const { people, clues, handouts } = window.DMBook;
  const normalize = (s) => s.toLowerCase().replaceAll('ё', 'е').trim();
  function strings(v) {
    if (typeof v === 'string') return [v];
    if (!v || typeof v !== 'object') return [];
    return Object.values(v).flatMap(strings);
  }
  function index() {
    const rows = [];
    const add = (type, frame, title, source, section = 'materials') => {
      const content = [...new Set(strings(source))].join(' · ');
      rows.push({
        type,
        frame,
        title,
        content,
        section,
        text: normalize([title, frame.location, content].join(' ')),
      });
    };
    for (const f of pages) {
      add('Сцены', f, f.page.title, [f.page, f.moment], 'guide');
      const saved = window.TableReading.decision(f.page);
      if (saved) add('Записи', f, f.page.title, saved, 'guide');
    }
    for (const f of thumbs) {
      const chapter = Object.fromEntries(Object.entries(f.chapter).filter(([k]) => k !== 'pages'));
      add('Главы', f, chapter.title, chapter);
      for (const who of people.filter((p) => chapter.people.includes(p.key)))
        add('Персонажи', f, who.name, who);
      for (const clue of clues.filter((c) => chapter.clues.includes(c.key)))
        add('Улики', f, clue.name, clue);
      for (const card of handouts.filter((h) => chapter.handouts.includes(h.key)))
        add('Раздатки', f, card.title, card);
    }
    const saved = window.TableTrail.extension.snapshot();
    if (window.TableTrail.extension.valid(saved)) {
      for (const n of saved.nights)
        add('Записи', pages[n.scene], 'Итог вечера', n.summary, 'guide');
      for (const t of saved.tasks)
        add('Записи', pages[t.scene], t.done ? 'Выполнено' : 'Дело команды', t.text, 'guide');
    }
    for (const { f, hook, choice } of window.TableWorld.entries())
      add('Записи', f, hook.title, [f.chapter.consequences[choice], hook.offer], 'guide');
    return rows;
  }
  function pace(f) {
    const left = f.chapter.pages.slice(f.n).reduce((sum, p) => sum + p.minutes, 0);
    const dice = window.TableRolls;
    const tests = f.page.check.options
      .map(({ dc, check }) => {
        const key = check.skill ?? check.ability;
        const chances = Object.values(window.LighthouseHeroes).map((h) => {
          const bonus = dice.bonus(h, key);
          const pct = Number.isInteger(bonus)
            ? Math.max(0, Math.min(20, 21 + bonus - dc)) * 5
            : null;
          return h.name.split(' ')[0] + ' ' + (pct === null ? '—' : pct + '%');
        });
        return `<p><b>${esc(dice.checks[key])} · Сл ${dc}</b><br>${chances.join(' · ')}</p>`;
      })
      .join('');
    return `<details><summary>Темп и проверки · ${f.page.minutes} мин на сцену</summary>
    <p>До конца главы по тексту осталось около ${left} мин без пауз. Вся глава · ${esc(f.chapter.duration)}.</p>
    ${tests ? 'Шанс при одном d20 с бонусом листа и без дополнительных условий.' + tests : 'Проверка зависит от действий команды. Не назначайте бросок без причины.'}
    <p>${esc(f.page.failForward)}</p></details>`;
  }
  function mount(area, f, open) {
    const rows = index();
    area.innerHTML = `<div class="ledger-tools"><label class="book-search">Поиск в книге и записях<input type="search" data-query maxlength="90" placeholder="Место, имя, фраза, улика"></label>
    <label>Раздел<select data-filter><option value="">Все разделы</option>${[...new Set(rows.map((r) => r.type))].map((t) => `<option>${t}</option>`).join('')}</select></label></div>
    <p>Только мастеру · результаты могут содержать тайны кампании.</p>
    <p data-search-count role="status"></p><div class="book-matches"></div>`;
    const input = area.querySelector('[data-query]'),
      filter = area.querySelector('[data-filter]');
    const output = area.querySelector('.book-matches');
    function draw() {
      const words = normalize(input.value).split(/\s+/).filter(Boolean);
      const results = rows.filter(
        (row) =>
          (!filter.value || filter.value === row.type) && words.every((w) => row.text.includes(w)),
      );
      const rank = (row) =>
        words.some((w) => normalize(row.title).includes(w)) ? 0 : row.frame.i === f.i ? 1 : 2;
      results.sort((a, b) => rank(a) - rank(b));
      area.querySelector('[data-search-count]').textContent = 'Найдено · ' + results.length;
      output.innerHTML =
        results
          .map(({ type, title, content, frame }, i) => {
            const pos = normalize(content).indexOf(words[0] ?? '');
            const start = Math.max(0, pos - 50);
            const snippet = content.slice(start, start + 160);
            return `<button data-found="${i}"><small>${type} · ${frame.number} · ${esc(frame.location)}</small>
        <strong>${esc(title)}</strong><span>${start ? '…' : ''}${esc(snippet)}${start + 160 < content.length ? '…' : ''}</span></button>`;
          })
          .join('') || '<p>Измените запрос или выберите все разделы.</p>';
      output.onclick = (e) => {
        const b = e.target.closest('[data-found]');
        if (!b) return;
        const row = results[Number(b.dataset.found)];
        open(row.frame.index, row.section);
      };
    }
    input.oninput = filter.onchange = draw;
    draw();
    input.focus({ preventScroll: true });
  }
  window.TableCatalog = { mount, pace };
})();
