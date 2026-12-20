(() => {
  const { esc } = window.AtTable,
    { actor } = window.QuestForm;
  const r = window.ClueRules,
    form = window.ClueForm;
  const time = (t) =>
    new Date(t).toLocaleString('ru-RU', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  const mysteries = (d) => d.rows.filter((v) => v.kind === 'mystery');
  const describe = (d) =>
    'Записей · ' +
    d.rows.length +
    ' · Тайн раскрыто · ' +
    mysteries(d).filter((v) => v.answer).length +
    '/' +
    mysteries(d).length;
  const badge = (v) =>
    v.kind === 'mystery' ? (v.answer ? 'Тайна раскрыта' : 'Открытый вопрос') : r.kinds[v.kind];
  const tag = (v) =>
    `<span class="i-badge" data-kind="${v.answer ? 'solved' : v.kind}">${badge(v)}</span>`;
  const notice = (d) => {
    const item =
      d.rows.find((v) => v.rev === d.seq && v.id === d.seq) ?? d.rows.find((v) => v.rev === d.seq);
    return item ? badge(item) + ' · ' + item.title : 'Улики и тайны · запись удалена';
  };
  function compare(d, put) {
    if (!d) return;
    for (const v of d.rows)
      put(
        'Расследование · ' + v.id,
        [badge(v), v.title, v.place, v.text, v.answer, ...v.links.map((id) => r.find(d, id)?.title)]
          .filter(Boolean)
          .join(' · '),
      );
  }
  const button = (attr, title, solid = false) =>
    `<button class="${solid ? 'solid' : 'paper-action'}" type="button" ${attr}>${esc(title)}</button>`;
  const create = (k, label, solid = false) => button(`data-i-new="${k}"`, label, solid);
  function card(d, v) {
    const count = r.related(d, v).length;
    return `<button type="button" class="i-card" data-i-id="${v.id}">
      <span class="i-line">${tag(v)}${count ? `<small>Связей · ${count}</small>` : ''}</span>
      <strong>${esc(v.title)}</strong>
      ${v.place && !v.title.includes(v.place) ? `<small>${esc(v.place)}</small>` : ''}
      ${v.answer || v.text ? `<span class="i-excerpt">${esc(v.answer || v.text)}</span>` : ''}
      <small>${esc(actor(v.by))} · ${time(v.created)}</small></button>`;
  }
  function detail(d, v, io) {
    const mystery = v.kind === 'mystery',
      related = r.related(d, v);
    const tools = [];
    if (io.manage && mystery) {
      tools.push(
        button('data-i-solve', v.answer ? 'Исправить ответ' : 'Раскрыть тайну…', !v.answer),
      );
      if (v.answer) tools.push(button('data-i-reopen', 'Вернуть в вопросы'));
    }
    if (io.manage && r.playerKind(v.kind))
      tools.push(button('data-i-confirm', 'Подтвердить как улику…'));
    return `<div class="i-line">${button('data-i-back', '‹ Назад')}
    ${r.canEdit(v, io.by, io.local) ? button('data-i-edit', 'Изменить') : ''}</div>
    <article class="i-detail" data-i-detail="${v.id}">${tag(v)}<h3>${esc(v.title)}</h3>
    ${v.place && !v.title.includes(v.place) ? `<b>${esc(v.place)}</b>` : ''}${v.text ? `<p>${esc(v.text)}</p>` : ''}
    ${r.playerKind(v.kind) ? '<small>Пока не подтверждено</small>' : ''}
    ${v.answer ? `<section class="i-answer"><strong>Что выяснили</strong><p>${esc(v.answer)}</p></section>` : ''}
    <small>${esc(actor(v.by))} · ${time(v.created)}${v.at !== v.created ? ' · Обновление · ' + esc(actor(v.editor)) + ' · ' + time(v.at) : ''}</small>
    <div class="i-tools">${tools.join('')}</div></article>
    <div class="i-line"><h4>Связанные записи · ${related.length}</h4><div class="i-tools">${create('theory', '+ Версия')}${create(io.manage ? 'clue' : 'note', io.manage ? '+ Улика' : '+ Наблюдение')}</div></div>
    <div class="i-list">${related.map((n) => card(d, n)).join('') || '<p>Создайте связанную запись здесь или выберите связь при редактировании.</p>'}</div>`;
  }
  const filters = {
    all: 'Все',
    clue: 'Улики',
    hint: 'Подсказки',
    open: 'Вопросы',
    solved: 'Раскрытые тайны',
    theory: 'Версии',
    note: 'Наблюдения',
  };
  function matches(v, k) {
    if (k === 'all') return true;
    if (k === 'open' || k === 'solved')
      return v.kind === 'mystery' && !!v.answer === (k === 'solved');
    return v.kind === k;
  }
  function mount(area, io, ref) {
    const dialog = area.closest('dialog');
    area.innerHTML = `<div class="investigation notebook"><div data-i-status role="status"></div><div data-i-main></div></div>`;
    const box = area.firstChild,
      main = box.lastChild,
      $ = (s) => box.querySelector(s);
    let d = io.read(),
      id = 0,
      editor,
      busy = false,
      filter = 'all',
      query = '',
      message = '',
      chapter = io.chapter,
      libraryOpen = false;
    const chain = [];
    const reveal = () => {
      if (!box.isConnected) return;
      dialog.scrollTop +=
        box.getBoundingClientRect().top -
        dialog.getBoundingClientRect().top -
        dialog.querySelector('.panel-head').offsetHeight -
        10;
    };
    const selected = () => d && r.find(d, id);
    function status() {
      $('[data-i-status]').textContent = !d
        ? io.unavailable
        : busy
          ? 'Сохраняем…'
          : !io.ready()
            ? 'Ждём связь с книгой. Проверьте записи после подключения.'
            : message;
      if ($('[data-i-reopen]')) $('[data-i-reopen]').disabled = busy || !io.ready();
    }
    function results() {
      const q = r.normalize(query);
      const list = d.rows
        .filter(
          (v) =>
            matches(v, filter) &&
            (!q ||
              r
                .normalize([v.title, v.text, v.answer, v.place, actor(v.by), badge(v)].join(' '))
                .includes(q)),
        )
        .sort((a, b) => b.rev - a.rev || b.id - a.id);
      $('[data-i-results]').innerHTML =
        list.map((v) => card(d, v)).join('') ||
        `<p class="i-empty">${
          !d.rows.length
            ? io.manage
              ? io.library
                ? 'Раскройте «Из книги» или добавьте свою первую улику.'
                : 'Добавьте первую улику или вопрос.'
              : 'Пока записей нет. Опишите, что заметили, или дождитесь подсказки мастера.'
            : 'Записей не найдено. Измените запрос или выберите «Все».'
        }</p>`;
    }
    function draw(reset = true) {
      const search = $('[data-i-search]'),
        focus =
          search && document.activeElement === search
            ? [search.selectionStart, search.selectionEnd]
            : null;
      const top = dialog.scrollTop;
      if (!d) {
        main.innerHTML = '';
        status();
        return;
      }
      if (id && !selected()) {
        id = 0;
        chain.length = 0;
        message = r.errors.clueGone;
      }
      if (id) main.innerHTML = detail(d, selected(), io);
      else {
        const count = (k) => d.rows.filter((v) => matches(v, k)).length;
        const own = io.manage
          ? create('clue', '+ Улика', true) +
            create('mystery', '+ Тайна') +
            create('hint', '+ Подсказка')
          : create('note', '+ Наблюдение', true) + create('theory', '+ Версия');
        main.innerHTML = `<p class="i-info">${esc(io.explain)}</p>
        ${
          io.library
            ? `<details data-i-library ${libraryOpen ? 'open' : ''}><summary>Из книги · Улики и подсказки</summary>
        <div data-i-sources>${io.library(chapter, d)}</div></details>`
            : ''
        }
        <div class="i-tools">${own}</div>
        <div class="i-filter"><input type="search" data-i-search placeholder="Текст, место, автор…" value="${esc(query)}" aria-label="Поиск по записям">
        <select data-i-filter aria-label="Какие записи показать">${Object.entries(filters)
          .map(
            ([k, label]) =>
              `<option value="${k}" ${filter === k ? 'selected' : ''}>${label} · ${count(k)}</option>`,
          )
          .join('')}</select></div>
        <div class="i-tally">${button('data-i-tab="open"', 'Вопросы · ' + count('open'), filter === 'open')}${button('data-i-tab="solved"', 'Раскрыто · ' + count('solved'), filter === 'solved')}</div>
        <div class="i-list" data-i-results></div>`;
        main
          .querySelectorAll('[data-i-tab]')
          .forEach((b) => b.setAttribute('aria-pressed', String(filter === b.dataset.iTab)));
        if (io.library) {
          const library = $('[data-i-library]');
          library.ontoggle = () => {
            if (library.isConnected) libraryOpen = library.open;
          };
          $('[data-i-sources]').onchange = (e) => {
            chapter = Number(e.target.value);
            $('[data-i-sources]').innerHTML = io.library(chapter, d);
          };
        }
        const input = $('[data-i-search]');
        input.oninput = () => {
          query = input.value;
          message = '';
          status();
          results();
        };
        $('[data-i-filter]').onchange = (e) => {
          filter = e.target.value;
          message = '';
          draw(false);
        };
        results();
        if (focus) {
          input.focus({ preventScroll: true });
          input.setSelectionRange(...focus);
        }
      }
      status();
      if (reset) reveal();
      else dialog.scrollTop = top;
    }
    function begin(row) {
      message = '';
      editor = form.edit(main, io, row, {
        submit,
        cancel() {
          io.drafts.delete(io.by);
          editor = null;
          draw();
        },
        replace(next) {
          io.drafts.set(io.by, next);
          begin(next);
        },
      });
      editor(busy);
      status();
      reveal();
    }
    function goto(next) {
      if (id) chain.push(id);
      id = next;
      draw();
    }
    function fromBook(key) {
      const known = d.rows.find((v) => v.ref === key);
      if (known) return goto(known.id);
      const seed = io.seed(key, d);
      if (seed) begin(form.draft(seed));
      else draw();
    }
    async function submit(c) {
      if (busy || !io.ready()) return;
      const sent = io.drafts.get(io.by);
      busy = true;
      status();
      editor?.(true);
      const error = await io.send(c);
      d = io.read();
      busy = false;
      if (error) {
        message =
          error === 'offline'
            ? 'Нет подтверждения. Сверьте записи после подключения.'
            : (window.TradeRules.errors[error] ?? r.errors.clueInput);
        editor?.(false);
        status();
        reveal();
        return;
      }
      if (io.drafts.get(io.by) === sent) io.drafts.delete(io.by);
      editor = null;
      if (!box.isConnected) return;
      message =
        c.op === 'remove'
          ? 'Запись удалена.'
          : io.local
            ? 'Сохранено на устройстве.'
            : 'Сохранено для команды.';
      if (c.op === 'remove') id = chain.pop() ?? 0;
      else if (!c.id) {
        if (id) chain.push(id);
        id =
          d?.rows.find(
            (v) =>
              v.kind === c.kind && v.title === c.title && v.place === c.place && v.text === c.text,
          )?.id ?? 0;
      } else id = c.id;
      draw();
    }
    main.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b || editor || busy || !d) return;
      const k = b.dataset,
        v = selected();
      message = '';
      if (k.iTab) {
        filter = filter === k.iTab ? 'all' : k.iTab;
        draw(false);
      }
      if (k.iId) goto(Number(k.iId));
      if ('iBack' in k) {
        id = chain.pop() ?? 0;
        draw();
      }
      if (k.iRef) fromBook(k.iRef);
      if (k.iNew)
        begin(
          form.draft({ kind: k.iNew, place: v?.place ?? io.place ?? '', links: id ? [id] : [] }),
        );
      if ('iEdit' in k) begin(form.draft(v));
      if ('iConfirm' in k) begin(form.draft({ ...v, kind: 'clue' }));
      if ('iSolve' in k) begin(form.draft(v, true));
      if (
        'iReopen' in k &&
        window.confirm('Убрать ответ у всей команды? Другие записи и связи останутся.')
      )
        void submit({ type: 'clue', op: 'solve', id, rev: v.rev, answer: '' });
    };
    function refresh() {
      if (!box.isConnected) return window.removeEventListener('inventory-change', refresh);
      const next = io.read(),
        update = next?.seq !== d?.seq;
      d = next;
      if (update && !busy) message = '';
      if (editor) {
        editor(busy);
        status();
      } else if (update) draw(false);
      else status();
    }
    window.addEventListener('inventory-change', refresh);
    dialog.addEventListener(
      'close',
      () => window.removeEventListener('inventory-change', refresh),
      { once: true },
    );
    const saved = io.drafts.get(io.by);
    if (saved && d) {
      id = saved.id || saved.links[0] || 0;
      begin(saved);
    } else if (ref && d) fromBook(ref);
    else draw();
  }
  window.ClueView = { mount, describe, notice, compare };
})();
