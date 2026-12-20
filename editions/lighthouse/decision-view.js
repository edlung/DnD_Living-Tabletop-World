(() => {
  const { esc } = window.AtTable,
    { actor } = window.QuestForm;
  const r = window.DecisionRules,
    form = window.DecisionForm;
  const time = (t) =>
    new Date(t).toLocaleString('ru-RU', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  const button = (attrs, label, solid = false) =>
    `<button type="button" class="${solid ? 'solid' : 'paper-action'}" ${attrs}>${esc(label)}</button>`;
  const state = (v) => (v.closed ? 'Завершено' : !v.confirmed ? 'На сверке' : r.kinds[v.kind]);
  const badge = (v) =>
    `<span class="i-badge" data-d-kind="${v.confirmed ? v.kind : 'pending'}">${v.confirmed ? state(v) : 'На сверке · ' + r.kinds[v.kind]}</span>`;
  const meta = (v) => `<small>${esc([actor(v.who), v.place].filter(Boolean).join(' · '))}</small>`;
  const describe = (d) => {
    const n = d.rows.filter((v) => !v.confirmed).length;
    return (
      'Решений · ' +
      d.rows.filter((v) => !v.parent && v.confirmed).length +
      (n ? ' · На сверке · ' + n : ' · Изменений · ' + d.rows.filter((v) => v.parent).length)
    );
  };
  function compare(d, put) {
    if (!d) return;
    for (const v of d.rows)
      put(
        'Выбор команды · ' + v.id,
        [
          v.parent ? 'К решению №' + v.parent : '',
          r.kinds[v.kind],
          state(v),
          actor(v.who),
          v.place,
          v.text,
          'Автор · ' + actor(v.by),
          v.ref ? '№ сцены · ' + v.ref.slice(1) : '',
        ]
          .filter(Boolean)
          .join(' · '),
      );
  }
  function groups(d) {
    return r
      .children(d, 0)
      .map((v) => {
        const rows = r.children(d, v.id);
        const facts = rows.filter((n) => n.confirmed);
        const pending = rows.length - facts.length + Number(!v.confirmed);
        return { v, rows, facts, pending, rev: Math.max(v.rev, ...rows.map((n) => n.rev)) };
      })
      .sort((a, b) => b.rev - a.rev);
  }
  const filters = {
    all: 'Все решения',
    active: 'В работе',
    pending: 'На сверке',
    waiting: 'Без последствий',
    effect: 'С последствиями',
    impact: 'Повлияли на сюжет',
    closed: 'Завершены',
  };
  function match({ v, facts, pending }, kind) {
    if (kind === 'pending') return !!pending;
    if (kind === 'active') return v.confirmed && !v.closed;
    if (kind === 'closed') return v.closed;
    if (kind === 'waiting') return v.confirmed && !v.closed && !facts.length;
    return kind === 'all' || facts.some((f) => f.kind === kind);
  }
  function card({ v, facts, pending }) {
    const last = facts.at(-1);
    const flag =
      pending && v.confirmed ? `<span class="d-pending">На сверке · ${pending}</span>` : '';
    return `<button class="i-card" type="button" data-d-id="${v.id}">
      <span class="i-line">${badge(v)}${flag}<small>${time(v.created)}</small></span>
      <strong class="d-wrap">${esc(v.text)}</strong>${meta(v)}${facts.length ? `<small>Изменений · ${facts.length}</small>` : ''}
      ${
        last
          ? `<span class="d-preview"><b>${r.kinds[last.kind]}</b><span class="i-excerpt">${esc(last.text)}</span></span>`
          : v.confirmed && !v.closed
            ? '<small class="d-quiet">Ждём последствий</small>'
            : ''
      }
      </button>`;
  }
  function list(data, io, filter, query, ref) {
    const rows = groups(data);
    const count = (key) => rows.filter((v) => match(v, key)).length;
    const pending = data.rows.filter((v) => !v.confirmed).length;
    return `<p class="i-info">${esc(io.explain)}</p>
      <div class="i-tools">${button('data-d-new="decision"', io.manage ? '+ Решение' : '+ Предложить решение', true)}
      ${pending ? button(`data-d-filter-by="pending" aria-pressed="${filter === 'pending'}"`, 'Предложений · ' + pending, filter === 'pending') : ''}</div>
      ${io.options ? `<div class="d-source"><label>Из книги · только мастеру<select data-d-picker>${io.options(data, ref)}</select></label>${button('data-d-from', data.rows.some((v) => v.ref === ref) ? 'К решению команды' : 'Подготовить решение…')}</div>` : ''}
      <div class="i-filter"><input type="search" aria-label="Поиск по решениям и последствиям" data-d-search value="${esc(query)}" placeholder="Решение, герой, событие…">
        <select aria-label="Какие решения показать" data-d-filter>${Object.entries(filters)
          .map(
            ([k, label]) =>
              `<option value="${k}" ${k === filter ? 'selected' : ''}>${label} · ${count(k)}</option>`,
          )
          .join('')}</select></div>
      <div class="i-list" data-d-results></div>`;
  }
  function entry(v, root, io) {
    const editable = !root.closed && r.canEdit(v, io.by, io.local);
    const label = !v.confirmed && io.manage ? 'Проверить' : 'Изменить';
    return `<article class="i-detail" data-d-entry="${v.id}">
      <div class="i-line">${badge(v)}${editable ? button(`data-d-edit="${v.id}"`, label, !v.confirmed && io.manage) : ''}</div>
      <p class="d-text">${esc(v.text)}</p>${meta(v)}
      <small>${esc('Автор · ' + actor(v.by) + ' · ' + time(v.created))}${v.at !== v.created ? ' · Обновление · ' + esc(actor(v.editor)) + ' · ' + time(v.at) : ''}</small>
      </article>`;
  }
  function detail(data, v, io) {
    const rows = r.children(data, v.id);
    const pending = rows.filter((n) => !n.confirmed);
    const facts = rows.filter((n) => n.confirmed);
    const src = io.source?.(v.ref);
    const actions =
      v.confirmed && !v.closed
        ? `<div class="i-tools">${button('data-d-new="effect"', '+ Последствие', true)}${button('data-d-new="impact"', '+ Влияние на сюжет')}</div>`
        : '';
    return `<div class="i-line">${button('data-d-back', '‹ Все решения')}<small>${facts.length ? 'Изменений · ' + facts.length : ''}</small></div>
      ${entry(v, v, io)}
      ${src ? `<details class="i-private"><summary>${esc(src.title)} · только мастеру</summary><p>${esc(src.guidance)}</p><p>${esc(src.decision[1][1] || '')}</p><p>Сверьте со сыгранным. Правки в книге не меняют общие записи.</p></details>` : ''}
      ${!v.confirmed ? '<p>Это предложение. Связать с ним последствия можно после подтверждения мастером.</p>' : ''}
      ${actions}
      ${pending.length ? `<section class="d-check"><h4>На сверке · ${pending.length}</h4>${pending.map((n) => entry(n, v, io)).join('')}</section>` : ''}
      ${
        facts.length
          ? `<h4>Как развивалась история</h4><div class="d-flow">${facts.map((n) => entry(n, v, io)).join('')}</div>`
          : v.confirmed && !v.closed && !pending.length
            ? '<p class="i-info">Запишите ближайшее последствие. Когда решение снова повлияет на события, добавьте «Влияние на сюжет».</p>'
            : ''
      }
      ${v.confirmed && io.manage && !pending.length ? button('data-d-close', v.closed ? 'Возобновить' : 'Завершить историю') : ''}`;
  }
  function mount(area, io, initial) {
    const dialog = area.closest('dialog');
    area.innerHTML =
      '<div class="notebook decisions"><div role="status" data-d-status></div><div data-d-main></div></div>';
    const box = area.firstChild,
      main = box.lastChild,
      $ = (s) => box.querySelector(s);
    let data = io.read(),
      id = 0,
      editor,
      busy = false,
      filter = 'all',
      query = '',
      message = '',
      ref = typeof initial === 'string' ? initial : io.scene;
    function reveal() {
      if (box.isConnected)
        dialog.scrollTop +=
          box.getBoundingClientRect().top -
          dialog.getBoundingClientRect().top -
          dialog.querySelector('.panel-head').offsetHeight -
          10;
    }
    const selected = () => data && r.find(data, id);
    function status() {
      $('[data-d-status]').textContent = !data
        ? io.unavailable
        : busy
          ? 'Сохраняем…'
          : !io.ready()
            ? 'Ждём связь с книгой. Сверьте записи после подключения.'
            : message;
      if ($('[data-d-close]')) $('[data-d-close]').disabled = busy || !io.ready();
    }
    function results() {
      const q = r.normalize(query);
      const rows = groups(data).filter(
        (g) =>
          match(g, filter) &&
          (!q ||
            [g.v, ...g.rows].some((v) =>
              r
                .normalize([v.text, v.place, actor(v.by), actor(v.who), r.kinds[v.kind]].join(' '))
                .includes(q),
            )),
      );
      $('[data-d-results]').innerHTML =
        rows.map(card).join('') ||
        `<p class="i-empty">${data.rows.length ? 'Решений не найдено. Измените запрос или фильтр.' : io.manage ? 'Пока решений нет. Запишите первый выбор команды.' : 'Пока решений нет. Предложите запись или дождитесь решения мастера.'}</p>`;
    }
    function draw(reset = true) {
      const search = $('[data-d-search]');
      const focus =
        search && document.activeElement === search
          ? [search.selectionStart, search.selectionEnd]
          : null;
      const top = dialog.scrollTop;
      if (id && data && !selected()) {
        id = 0;
        message = r.errors.decisionGone;
      }
      main.innerHTML = !data
        ? ''
        : id
          ? detail(data, selected(), io)
          : list(data, io, filter, query, ref);
      if (data && !id) {
        const input = $('[data-d-search]');
        input.oninput = () => {
          query = input.value;
          results();
        };
        $('[data-d-filter]').onchange = (e) => {
          filter = e.target.value;
          draw(false);
        };
        if (io.options)
          $('[data-d-picker]').onchange = (e) => {
            ref = e.target.value;
            $('[data-d-from]').textContent = data.rows.some((v) => v.ref === ref)
              ? 'К решению команды'
              : 'Подготовить решение…';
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
    function begin(d) {
      message = '';
      editor = form.edit(main, io, d, {
        cancel: () => {
          io.drafts.delete(io.by);
          editor = null;
          draw();
        },
        replace: (next) => {
          io.drafts.set(io.by, next);
          begin(next);
        },
        submit,
      });
      editor(busy);
      status();
      reveal();
    }
    function fromBook() {
      id = data.rows.find((v) => v.ref === ref)?.id ?? 0;
      if (id) draw();
      else begin(form.draft({ ref }));
    }
    async function submit(c) {
      if (busy || !io.ready()) return;
      const sent = io.drafts.get(io.by);
      busy = true;
      editor?.(true);
      status();
      const error = await io.send(c);
      data = io.read();
      busy = false;
      if (error) {
        message =
          error === 'offline'
            ? 'Нет подтверждения. Проверьте список после подключения.'
            : (window.TradeRules.errors[error] ?? r.errors.decisionInput);
        editor?.(false);
        status();
        reveal();
        return;
      }
      if (io.drafts.get(io.by) === sent) io.drafts.delete(io.by);
      editor = null;
      if (!box.isConnected) return;
      if (c.op === 'remove') {
        if (c.id === id) id = 0;
        message = 'Запись удалена.';
      } else {
        if (!c.id && !c.parent)
          id =
            data?.rows.find(
              (v) => !v.parent && v.who === c.who && v.place === c.place && v.text === c.text,
            )?.id ?? 0;
        message = io.local
          ? 'Сохранено на устройстве.'
          : io.manage
            ? 'Сохранено для команды.'
            : 'На сверке у мастера. Команда видит предложение.';
      }
      draw();
    }
    main.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b || editor || busy || !data) return;
      const k = b.dataset,
        v = selected();
      message = '';
      if (k.dId) {
        id = Number(k.dId);
        draw();
      }
      if ('dBack' in k) {
        id = 0;
        draw();
      }
      if (k.dFilterBy) {
        filter = filter === k.dFilterBy ? 'all' : k.dFilterBy;
        query = '';
        draw(false);
      }
      if ('dFrom' in k) fromBook();
      if (k.dNew) begin(form.draft({ kind: k.dNew }, v));
      if (k.dEdit) {
        const row = r.find(data, Number(k.dEdit));
        begin(form.draft(row, row.parent ? v : null));
      }
      if ('dClose' in k)
        void submit({ type: 'decision', op: 'close', id, rev: v.rev, closed: !v.closed });
    };
    function refresh() {
      if (!box.isConnected) return window.removeEventListener('inventory-change', refresh);
      const next = io.read(),
        change = next?.seq !== data?.seq;
      data = next;
      if (change && !busy) message = '';
      if (editor) {
        editor(busy);
        status();
      } else if (change) draw(false);
      else status();
    }
    window.addEventListener('inventory-change', refresh);
    dialog.addEventListener(
      'close',
      () => window.removeEventListener('inventory-change', refresh),
      { once: true },
    );
    const saved = io.drafts.get(io.by);
    if (saved && data) {
      id = saved.parent || saved.id;
      begin(saved);
      message = 'Открыт незавершённый черновик. Проверьте его перед сохранением.';
      status();
    } else if (initial?.text && data) {
      id =
        data.rows.find((v) => !v.parent && r.normalize(v.text) === r.normalize(initial.text))?.id ??
        0;
      if (id) draw();
      else begin(form.draft({ text: initial.text }));
    } else if (initial && data) fromBook();
    else draw();
  }
  window.DecisionView = { mount, compare, describe };
})();
