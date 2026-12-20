// The team sees only the shared board. Private sources enter an editor first.
(() => {
  const { esc, tell } = window.AtTable;
  const r = window.QuestRules,
    form = window.QuestForm,
    { actor } = form;
  const time = (at) =>
    new Date(at).toLocaleString('ru-RU', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  const actions = {
    start: 'Новое задание',
    edit: 'Изменено задание',
    tick: 'Цель достигнута',
    untick: 'Отметка снята',
    finish: 'Задание выполнено',
    reopen: 'Снова в работе',
    write: 'Новая запись',
    revise: 'Запись изменена',
    remove: 'Удалено',
  };
  const describe = (d) =>
    'Задания · ' +
    r.tally(d) +
    ' в работе из ' +
    d.tasks.length +
    ' · записей ' +
    d.notes.length +
    (d.loot ? ' · Добыча · ' + d.loot.log.length + (d.loot.live ? ' · Идёт раздел' : '') : '') +
    (d.road
      ? ' · Встречи в пути · ' + d.road.log.length + (d.road.live ? ' · Идёт встреча' : '')
      : '') +
    (d.camp
      ? ' · ' +
        window.CampRules.amount(d.camp.food, d.camp.water) +
        (d.camp.plan ? ' · ' + window.CampRules.kinds[d.camp.plan.kind] : '')
      : '') +
    (d.weather ? ' · ' + window.WeatherRules.title(window.WeatherRules.current(d)) : '') +
    (d.clock ? ' · ' + window.CalendarTime.describe(d.clock.now) : '');
  const meta = (row) => esc(actor(row.by)) + ' · ' + time(row.at);
  const editButton = (row, by) =>
    r.canEdit(row, by)
      ? `<button type="button" data-q-edit="${row.id}" class="paper-action">Изменить</button>`
      : '';
  const button = (text, extra) =>
    `<button type="button" class="paper-action" ${extra}>${esc(text)}</button>`;
  function taskCard(t, by, notes, clock, manage) {
    const due = clock?.due.find((v) => v.task === t.id);
    const done = r.done(t);
    const linked = notes.filter((n) => n.task === t.id).length;
    const steps = t.steps
      .map(
        (
          s,
          i,
        ) => `<button type="button" data-q-step="${i}" data-revision="${s.rev}" aria-pressed="${s.done}">
      <span aria-hidden="true">${s.done ? '✓' : ''}</span><span>${esc(s.text || (s.done ? 'Вернуть в работу' : 'Выполнить задание'))}
      ${s.done ? `<small>Отметка · ${esc(actor(s.by))}</small>` : ''}</span></button>`,
      )
      .join('');
    return `<article data-q-task="${t.id}" class="quest-card ${done ? 'is-done' : ''}">
      <div class="quest-eyebrow"><b>${esc(actor(t.owner))}</b><strong>${done ? 'Готово' : 'В работе'} · ${r.count(t)}/${t.steps.length}</strong></div>
      <h3>${esc(t.title)}</h3>
      ${due ? window.CalendarTime.timing(due.at, clock.now, done) : ''}
      <progress aria-label="Выполнено целей" value="${r.count(t)}" max="${t.steps.length}"></progress>
      <div class="quest-steps">${steps}</div>
      <div class="quest-buttons">${button('Записать', `data-q-add="${t.id}"`)}${editButton(t, by)}
      ${manage || due ? button(manage ? (due ? 'Изменить срок' : 'Задать срок') : 'К расписанию', `data-q-due="${t.id}"`) : ''}
      ${linked ? button('Записи · ' + linked, `data-q-related="${t.id}"`) : ''}</div>
      <small>Автор · ${meta(t)}</small></article>`;
  }
  function noteCard(n, by, tasks) {
    const parent = tasks.find((t) => t.id === n.task);
    return `<article data-q-note="${n.id}" class="quest-card">
      <div class="quest-eyebrow"><b>${esc(n.kind)}</b><small>${meta(n)}</small></div>
      <p class="quest-text">${esc(n.text)}</p>
      <div class="quest-buttons">${parent ? button('К заданию · ' + parent.title, `data-q-link="${parent.id}"`) : ''}${editButton(n, by)}${by === 'dm' && n.kind === 'Решение' ? button('Решения и последствия…', `data-q-decision="${n.id}"`) : ''}</div>
    </article>`;
  }
  const matches = (s, v) => r.normalize(s).includes(v);
  function list(d, by, tab, query, status, who, related, manage) {
    let html;
    if (tab === 'tasks') {
      const tasks = d.tasks.filter(
        (t) =>
          (!who || (t.owner || 'team') === who) &&
          (!status || r.done(t) === (status === 'done')) &&
          matches([t.title, actor(t.owner), ...r.targets(t)].join(' '), query),
      );
      html = tasks.map((t) => taskCard(t, by, d.notes, d.clock, manage)).join('');
      if (!d.tasks.length)
        return '<p class="quest-empty">Пока нет заданий. Договоритесь о цели и нажмите «+ Задание».</p>';
    } else if (tab === 'notes') {
      html = d.notes
        .filter(
          (n) =>
            (!related || n.task === related) &&
            matches([n.kind, n.text, actor(n.by), r.find(d, n.task)?.title].join(' '), query),
        )
        .map((n) => noteCard(n, by, d.tasks))
        .join('');
      if (!d.notes.length)
        return '<p class="quest-empty">Запишите первое событие, находку или итог вечера.</p>';
    } else {
      html = d.history
        .filter((h) => matches([actions[h.op], actor(h.by), h.label].join(' '), query))
        .map(
          (h) =>
            `<article class="quest-event"><small>${meta(h)}</small><b>${actions[h.op]}</b>${esc(h.label)}</article>`,
        )
        .join('');
      if (!d.history.length)
        return '<p class="quest-empty">Здесь появятся последние 50 изменений.</p>';
    }
    return (
      html ||
      '<p class="quest-empty">Ничего не найдено. <button class="paper-action" data-q-reset>Сбросить фильтры</button></p>'
    );
  }
  function mount(area, io, seed) {
    const dialog = area.closest('dialog');
    area.innerHTML = `<section class="quests" aria-label="Задания и журнал">
      <p data-q-status role="status"></p>
      <div data-q-main>
        <button class="cal-strip" type="button" data-q-clock aria-haspopup="dialog"></button>
        <div class="quest-tabs">${button('Задания', 'data-q-tab="tasks"')}${button('Журнал', 'data-q-tab="notes"')}${button('История', 'data-q-tab="history"')}</div>
        <div class="quest-head"><span data-q-summary></span><button type="button" class="paper-action" data-q-options aria-expanded="false">Поиск</button><button type="button" class="solid" data-q-new></button></div>
        <div class="quest-tools" hidden>
          <input type="search" placeholder="Поиск" aria-label="Поиск в журнале и заданиях" data-q-search maxlength="200">
          <select data-q-status-filter aria-label="Состояние задания"><option value="">Все задания</option><option value="open">В работе</option><option value="done">Готово</option></select>
          <select data-q-who aria-label="Кто ведёт"><option value="">Все герои</option>${form.owners.replace('value=""', 'value="team"')}</select>
        </div>
        <button type="button" data-q-filter class="paper-action" hidden></button>
        <p class="quest-hint" data-q-hint></p>
        <div data-q-list></div>
      </div>
      <div data-q-work hidden></div>
      <small class="quest-foot">${io.explain}</small>
    </section>`;
    const get = (s) => area.querySelector(s);
    const box = get('.quests'),
      main = get('[data-q-main]'),
      work = get('[data-q-work]'),
      results = get('[data-q-list]');
    const search = get('[data-q-search]'),
      status = get('[data-q-status-filter]'),
      who = get('[data-q-who]');
    const tools = get('.quest-tools'),
      toggle = get('[data-q-options]');
    function filters(expanded) {
      tools.hidden = !expanded;
      toggle.setAttribute('aria-expanded', String(expanded));
      toggle.textContent = expanded
        ? 'Скрыть'
        : search.value || status.value || who.value
          ? 'Фильтр ·'
          : 'Поиск';
    }
    filters(box.clientWidth > 550);
    let data,
      tab = 'tasks',
      related = 0,
      editor,
      stamp,
      message = '',
      writing;
    const show = () => {
      const top = dialog.querySelector('.panel-head').getBoundingClientRect().bottom;
      dialog.scrollTop += area.getBoundingClientRect().top - top - 10;
    };
    function draw(force = false) {
      if (!box.isConnected) return;
      const snapshot = io.read();
      if (!force && data && data.seq !== snapshot?.seq && !io.busy) message = '';
      const blocked = !snapshot || !io.ready() || io.busy;
      const note = get('[data-q-status]');
      note.textContent = io.busy
        ? 'Сохраняем…'
        : !snapshot
          ? io.unavailable
          : !io.ready()
            ? 'Нет связи с книгой. Дождитесь подключения и сверьте журнал.'
            : message;
      main.hidden = !snapshot || !!editor;
      work.hidden = !snapshot || !editor;
      if (!snapshot) {
        results.replaceChildren();
        stamp = null;
        return;
      }
      data = snapshot;
      if (editor) {
        editor(data, blocked);
        return;
      }
      if (related && !data.tasks.some((t) => t.id === related)) related = 0;
      window.CalendarTime.update(get('[data-q-clock]'), data, io.ready());
      const signature = [tab, related, data.seq, data.clock?.seq].join('-');
      if (force || stamp !== signature) {
        stamp = signature;
        const quests = tab === 'tasks';
        const log = tab === 'history';
        box.dataset.view = tab;
        for (const b of main.querySelectorAll('[data-q-tab]'))
          b.setAttribute('aria-pressed', String(b.dataset.qTab === tab));
        get('[data-q-summary]').textContent = quests
          ? 'В работе ' + r.tally(data) + '/' + data.tasks.length
          : log
            ? 'Изменений · ' + data.history.length
            : 'Записей · ' + data.notes.length;
        const add = get('[data-q-new]');
        add.hidden = log;
        add.textContent = quests ? '+ Задание' : '+ Запись';
        add.setAttribute('aria-label', quests ? 'Добавить задание' : 'Добавить запись');
        status.hidden = who.hidden = !quests;
        const filter = get('[data-q-filter]');
        filter.hidden = !related;
        if (related) filter.textContent = 'Все записи ← ' + r.find(data, related).title;
        get('[data-q-hint]').textContent = log
          ? 'До 50 действий · новые сверху'
          : quests
            ? 'Нажмите на цель, чтобы поставить или снять отметку.'
            : 'Новые записи сверху.';
        const focus = document.activeElement;
        const ref = results.contains(focus) && focus.closest('[data-q-task]')?.dataset.qTask;
        results.innerHTML = list(
          data,
          io.by,
          tab,
          r.normalize(search.value),
          status.value,
          who.value,
          related,
          io.manage,
        );
        if (ref && focus.hasAttribute('data-q-step'))
          get(`[data-q-task="${ref}"] [data-q-step="${focus.dataset.qStep}"]`)?.focus({
            preventScroll: true,
          });
      }
      for (const b of main.querySelectorAll('[data-q-due],[data-q-clock]')) b.disabled = !!io.busy;
      for (const b of main.querySelectorAll(
        '[data-q-new],[data-q-step],[data-q-add],[data-q-edit]',
      ))
        b.disabled = blocked;
    }
    function change(tabName, filter = 0) {
      tab = tabName;
      related = filter;
      editor = null;
      work.replaceChildren();
      search.value = status.value = who.value = '';
      filters(box.clientWidth > 550);
      draw(true);
      show();
    }
    async function send(c) {
      if (io.busy || !io.ready()) return;
      io.busy = true;
      message = '';
      const draft = io.drafts.get(io.by);
      const editing = !!editor;
      draw();
      const error = await io.send(c);
      io.busy = false;
      if (!error && editing && io.drafts.get(io.by) === draft) io.drafts.delete(io.by);
      if (!box.isConnected || !dialog.open) {
        if (error) tell(window.TradeRules.errors[error]);
        return;
      }
      if (error) {
        message = window.TradeRules.errors[error] ?? 'Не удалось сохранить запись.';
        draw(true);
        show();
        return;
      }
      if (c.op === 'mark') {
        const t = r.find(io.read() ?? data, c.id);
        message =
          t && r.done(t)
            ? 'Задание выполнено'
            : c.done
              ? 'Цель отмечена'
              : 'Отметка снята · задание в работе';
        draw(true);
        if (status.value && !get('[data-q-task]')) show();
      } else {
        message =
          c.op === 'remove'
            ? 'Удалено'
            : io.local
              ? 'Сохранено на листе'
              : 'Сохранено в журнале команды';
        change(c.op === 'remove' ? tab : c.op === 'note' ? 'notes' : 'tasks');
      }
    }
    function begin(value) {
      message = '';
      writing = value.op === 'note' ? 'notes' : 'tasks';
      editor = form.mount(work, io, value, data, send, () => {
        message = '';
        change(writing);
      });
      draw();
      show();
    }
    box.onclick = (event) => {
      const b = event.target.closest('button');
      if (!b || !main.contains(b) || b.disabled || io.busy) return;
      const k = b.dataset;
      message = '';
      if ('qOptions' in k) {
        filters(tools.hidden);
        if (!tools.hidden) search.focus({ preventScroll: true });
        return;
      }
      if (k.qDecision && io.by === 'dm') {
        const note = data.notes.find((n) => n.id === Number(k.qDecision));
        if (note?.kind === 'Решение') window.DecisionBook.open({ text: note.text });
        return;
      }
      if ('qClock' in k || k.qDue) return io.calendar(Number(k.qDue) || 0);
      if (k.qTab) return change(k.qTab);
      if ('qReset' in k || 'qFilter' in k) return change(tab);
      if (k.qRelated) return change('notes', Number(k.qRelated));
      if (k.qLink) {
        change('tasks');
        const card = get(`[data-q-task="${k.qLink}"]`);
        if (card) {
          card.classList.add('quest-focus');
          dialog.scrollTop +=
            card.getBoundingClientRect().top -
            dialog.querySelector('.panel-head').getBoundingClientRect().bottom -
            12;
        }
        return;
      }
      if ('qNew' in k)
        return begin(tab === 'tasks' ? { op: 'task' } : { op: 'note', task: related });
      if (k.qAdd) return begin({ op: 'note', task: Number(k.qAdd) });
      if (k.qEdit) return begin(form.edit(r.find(data, Number(k.qEdit))));
      if ('qStep' in k)
        void send({
          type: 'quest',
          op: 'mark',
          id: Number(b.closest('[data-q-task]').dataset.qTask),
          index: Number(k.qStep),
          rev: Number(k.revision),
          done: b.getAttribute('aria-pressed') !== 'true',
        });
    };
    for (const input of [search, status, who])
      input.oninput = () => {
        message = '';
        draw(true);
      };
    const refresh = () => {
      if (!box.isConnected) return window.removeEventListener('inventory-change', refresh);
      draw();
    };
    window.addEventListener('inventory-change', refresh);
    dialog.addEventListener(
      'close',
      () => window.removeEventListener('inventory-change', refresh),
      { once: true },
    );
    draw();
    if (seed?.jump) {
      const card = get(`[data-q-task="${seed.jump}"]`);
      if (card) {
        card.classList.add('quest-focus');
        card.scrollIntoView({ block: 'center' });
        return;
      }
      seed = null;
    }
    const saved = io.drafts.get(io.by);
    if (seed && saved && !window.confirm('Уже есть черновик. Заменить его выбранным текстом?'))
      seed = null;
    if (seed) {
      seed = { ...form.empty(seed.op), ...seed };
      io.drafts.set(io.by, seed);
    }
    if (data && (seed || saved)) begin(seed || saved);
    else if (
      area.getBoundingClientRect().top - dialog.getBoundingClientRect().top >
      dialog.clientHeight / 2
    )
      show();
  }
  window.QuestView = { mount, describe };
})();
