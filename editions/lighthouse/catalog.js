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
  // The words of a step without its internal keys.
  const said = ({ name, when, look, line, voice, text, topics, keep, bridge }) => [
    ...[name, when, look, line, voice, text, keep, bridge].filter(Boolean),
    ...(topics ?? []).flatMap((t) => [t.ask, t.say]),
  ];
  function index() {
    const rows = [];
    const add = (type, frame, title, source, section = 'materials', labels = []) => {
      const parts = [...new Set(strings(source).filter(Boolean))];
      rows.push({
        type,
        frame,
        title,
        parts,
        section,
        labels: new Map(labels),
        text: normalize([title, frame.location, ...parts].join(' ')),
      });
    };
    for (const f of pages) {
      const { page, moment, chapter } = f;
      add(
        'Сцены',
        f,
        page.title,
        [
          f.n === 0 ? chapter.readAloud : '',
          moment.line,
          moment.prompt,
          page.readAloud,
          page.text,
          f.n === 0 ? chapter.steps.map(said) : '',
          page.steps.map(said),
          page.choices,
          page.check.line,
          page.failForward,
        ],
        'guide',
        [
          [chapter.readAloud, 'Прочитайте вслух'],
          [page.readAloud, 'Вступление к сцене'],
          [moment.prompt, 'Только мастеру · ход мастера'],
          [page.text, 'Как вести сцену'],
          [page.choices[0], 'Что могут сделать герои'],
          [page.check.line, 'Проверка'],
          [page.failForward, 'Как продолжить'],
        ],
      );
      const saved = window.TableReading.decision(page);
      if (saved) add('Записи', f, page.title, saved, 'guide');
    }
    // Only index what a DM can read. Internal keys, portrait names and route IDs
    // otherwise compete with the words in the book and leak into result snippets.
    for (const f of thumbs) {
      const c = f.chapter;
      add('Главы', f, c.title, [
        c.goal,
        c.dmNote,
        c.duration,
        c.puzzle,
        c.spotlight,
        c.reward,
        c.ending,
        c.consequences,
        c.rest,
        c.guide,
        c.detour,
      ]);
      for (const p of people.filter((v) => c.people.includes(v.key)))
        add(
          'Персонажи',
          f,
          p.name,
          [
            p.look,
            p.public,
            p.voice,
            p.want,
            p.knows,
            p.boundary,
            p.secret,
            p.reveal,
            p.offer,
            p.change,
          ],
          'materials',
          [
            [p.voice, 'Голос и реплики'],
            [p.want, 'Чего хочет'],
            [p.knows[0], 'Что знает'],
            [p.secret, 'Когда раскрыть тайну'],
            [p.offer, 'Предложение'],
          ],
        );
      for (const q of clues.filter((v) => c.clues.includes(v.key)))
        add('Улики', f, q.name, [q.appearance, q.statement]);
      for (const h of handouts.filter((v) => c.handouts.includes(v.key)))
        add('Раздатки', f, h.title, [h.text, h.task]);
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
        const chances = Object.keys(window.LighthouseHeroes).map((keyId) => {
          const h = window.GrowthStats.current(keyId);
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
  function highlight(s, words) {
    return s
      .split(/(\s+)/)
      .map((part) =>
        words.some((w) => normalize(part).includes(w))
          ? '<mark>' + esc(part) + '</mark>'
          : esc(part),
      )
      .join('');
  }
  function preview(area, row, words, back, open) {
    const { title, type, frame, parts, labels } = row;
    const dialog = area.closest('dialog');
    const position = dialog.scrollTop;
    const results = [...area.children];
    results.forEach((node) => (node.hidden = true));
    const view = document.createElement('section');
    view.dataset.matchPreview = '';
    const score = (part) => words.filter((w) => normalize(part).includes(w)).length;
    const best = parts.reduce((a, b) => (score(b) > score(a) ? b : a), '');
    const story =
      type === 'Сцены' &&
      best &&
      [frame.chapter.readAloud, frame.page.readAloud, frame.moment.prompt].includes(best);
    const destination =
      row.section === 'materials' && frame.i === back.frame.i ? back.frame : frame;
    const clue =
      type === 'Улики' &&
      clues.find((q) => q.name === title && frame.chapter.clues.includes(q.key));
    view.innerHTML = `<div class="ledger-tools">
      <button data-results class="subtle">К результатам</button>
      ${clue ? window.ClueBook.button(window.ClueBook.code(clue)) : ''}
      <button data-visit-match class="paper-action">Перейти к сцене · ${esc(destination.page.title)}</button>
      </div><small>Только мастеру · ${type} · ${frame.number} · ${esc(frame.location)}</small>
      <h3>${highlight(title, words)}</h3>
      ${parts.map((part) => `${labels.has(part) ? `<h4>${esc(labels.get(part))}</h4>` : ''}<p>${highlight(part, words)}</p>`).join('')}`;
    const reveal = view.querySelector('[data-clue-ref]');
    if (reveal) reveal.onclick = () => window.ClueBook.open(reveal.dataset.clueRef);
    area.append(view);
    dialog.scrollTop = 0;
    const close = view.querySelector('[data-results]');
    close.focus({ preventScroll: true });
    const hit = view.querySelector('mark');
    if (hit && hit.getBoundingClientRect().bottom > dialog.getBoundingClientRect().bottom)
      hit.scrollIntoView({ block: 'center' });
    close.onclick = () => {
      view.remove();
      results.forEach((node) => (node.hidden = false));
      dialog.scrollTop = position;
      back.button.focus({ preventScroll: true });
    };
    view.querySelector('[data-visit-match]').onclick = () =>
      open(destination.index, story ? 'story' : row.section);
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
      const matches = rows.filter(
        (row) =>
          (!filter.value || filter.value === row.type) && words.every((w) => row.text.includes(w)),
      );
      const rank = (row) =>
        (words.some((w) => normalize(row.title).includes(w)) ? 0 : 3) +
        (row.frame.index === f.index ? 0 : row.frame.i === f.i ? 1 : 2);
      matches.sort((a, b) => rank(a) - rank(b));
      // Prefer the current island for a recurring character, after filtering by place.
      const cast = new Set();
      const results = matches.filter((row) => {
        if (row.type !== 'Персонажи') return true;
        if (cast.has(row.title)) return false;
        cast.add(row.title);
        return true;
      });
      area.querySelector('[data-search-count]').textContent = 'Найдено · ' + results.length;
      output.innerHTML =
        results
          .map(({ type, title, parts, frame }, i) => {
            const content = parts.join(' · ');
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
        preview(area, row, words, { frame: f, button: b }, open);
      };
    }
    input.oninput = filter.onchange = draw;
    draw();
    input.focus({ preventScroll: true });
  }
  window.TableCatalog = { mount, pace };
})();
