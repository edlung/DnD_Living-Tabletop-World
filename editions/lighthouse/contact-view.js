// One editor and detail view for the book, linked sheets and local notebooks.
(() => {
  const { esc } = window.AtTable,
    { actor } = window.QuestForm;
  const r = window.ContactRules,
    form = window.ContactForm;
  const time = (t) =>
    new Date(t).toLocaleString('ru-RU', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  const stamp = (n) =>
    esc(actor(n.by)) +
    ' · ' +
    time(n.created) +
    (n.id !== n.rev ? ' · Обновление · ' + esc(actor(n.editor)) + ' · ' + time(n.at) : '');
  const describe = (d) =>
    'Знакомых · ' + d.people.length + ' · Обещаний в силе · ' + r.pending(d).length;
  const notice = (d) => {
    const row = [...d.people, ...d.entries].find((v) => v.rev === d.seq);
    if (!row) return 'Знакомые · запись удалена';
    const p = row.person ? r.find(d, row.person) : row;
    return [
      p.name,
      row.op === 'deal' ? r.states[row.state] : row.op === 'visit' ? 'Встреча' : r.tones[p.tone],
      row.text?.slice(0, 54),
    ]
      .filter(Boolean)
      .join(' · ');
  };
  function compare(d, put) {
    if (!d) return;
    for (const p of d.people) {
      put('Знакомый · ' + p.id, form.describe(p));
      p.past.forEach((v, i) =>
        put(p.name + ' · отношение ' + (i + 1), r.tones[v.tone] + ' · ' + v.why),
      );
    }
    for (const v of d.entries)
      put(
        r.find(d, v.person).name + (v.op === 'visit' ? ' · встреча ' : ' · обещание ') + v.id,
        form.describe(v),
      );
  }
  const btn = (attr, label, strong = false) =>
    `<button type="button" class="${strong ? 'solid' : 'paper-action'}" ${attr}>${esc(label)}</button>`;
  const flag = (p) => `<span class="contact-tone" data-tone="${p.tone}">${r.tones[p.tone]}</span>`;
  const direction = (n) =>
    [n.side === 'us' ? 'Мы обещали' : 'Нам обещали', actor(n.hero)].join(' · ');
  const listFor = (d, id) => d.entries.filter((n) => n.person === id);
  const avatar = (p, io) =>
    io.portrait?.(p.source) ??
    `<span class="contact-seal" aria-hidden="true">${esc([...p.name][0].toUpperCase())}</span>`;
  const can = (n, io) => r.canEdit(n, io.by, io.manage);
  function tile(d, p, io) {
    const open = r.pending(d, p.id),
      last = listFor(d, p.id).find((n) => n.op === 'visit');
    return `<button type="button" data-c-person="${p.id}" class="contact-tile">
      ${avatar(p, io)}<span><strong>${esc(p.name)}</strong>${flag(p)}
      <small>${esc(last?.place || p.place || p.about || 'Встреча')} · ${time(last?.created ?? p.created)}</small>
      ${open.length ? `<b>В силе · ${open.length}</b> <small>${esc(direction(open[0]))} · ${esc(open[0].text.slice(0, 90))}${open[0].text.length > 90 ? '…' : ''}</small>` : ''}</span></button>`;
  }
  const edit = (n, io) => (can(n, io) ? btn(`data-c-edit="${n.id}"`, 'Изменить') : '');
  function entry(n, io, p) {
    const deal = n.op === 'deal',
      open = n.state === 'open';
    const state = (to, label) =>
      btn(`data-c-state="${to}" data-rev="${n.rev}"`, label, to === 'done');
    return `<article data-c-entry="${n.id}" data-state="${n.state ?? 'visit'}" class="contact-entry">
      ${p ? btn(`data-c-person="${p.id}"`, p.name + ' ›') : ''}
      <div class="contact-line"><strong>${deal ? esc(direction(n)) : esc(n.place || 'Встреча')}</strong>
      ${deal ? `<b>${r.states[n.state]}</b>` : ''}</div>
      <p>${esc(n.text)}</p>${n.due ? `<p><b>Срок или условие</b> · ${esc(n.due)}</p>` : ''}
      <small>${stamp(n)}</small>
      <div class="contact-tools">${deal ? (open ? state('done', 'Выполнено') + (can(n, io) ? state('void', 'Отменить обещание') : '') : state('open', 'Возобновить')) : ''}
      ${edit(n, io)}</div></article>`;
  }
  function detail(d, p, io) {
    const rows = listFor(d, p.id),
      visits = rows.filter((n) => n.op === 'visit'),
      open = r.pending(d, p.id);
    const closed = rows.filter((n) => n.state && n.state !== 'open');
    return `<div class="contact-line">${btn('data-c-back', '‹ К списку')}${edit(p, io)}</div>
      <section class="contact-bio"><div class="contact-title">${avatar(p, io)}<div><h3>${esc(p.name)}</h3>${flag(p)}</div></div>
      ${p.why ? `<p><b>Почему</b> · ${esc(p.why)}</p>` : ''}${p.about ? `<p>${esc(p.about)}</p>` : ''}
      <small>Первая встреча · ${esc(p.place)}${p.place ? ' · ' : ''}${time(p.created)}</small>
      ${p.past.length ? `<details data-c-past><summary>Как менялось отношение · ${p.past.length}</summary>${p.past.map((v) => `<p>${flag(v)} ${esc(v.why)} <small>${time(v.at)} · ${esc(actor(v.by))}</small></p>`).join('')}</details>` : ''}</section>
      <div class="contact-tools">${btn('data-c-new="deal"', '+ Обещание', true)}${btn('data-c-new="visit"', '+ Встреча')}</div>
      ${visits.length && open.length + closed.length > 1 ? btn('data-c-visits', 'К встречам · ' + visits.length) : ''}
      <div class="contact-columns"><section><h4>Обещания в силе · ${open.length}</h4>
      ${open.map((n) => entry(n, io)).join('') || '<p>Нет открытых обещаний.</p>'}
      ${closed.length ? `<details open data-c-closed><summary>Завершённые · ${closed.length}</summary>${closed.map((n) => entry(n, io)).join('')}</details>` : ''}
      </section><section data-c-meetings><h4>Повторные встречи · ${visits.length}</h4>
      ${visits.map((n) => entry(n, io)).join('') || '<p>Встретились снова? Запишите место и главное из разговора.</p>'}</section></div>`;
  }
  function mount(area, io, key) {
    const dialog = area.closest('dialog');
    area.innerHTML = `<div class="contacts"><div role="status" data-c-status></div><div data-c-main></div></div>`;
    const box = area.firstChild,
      main = box.lastChild,
      $ = (s) => box.querySelector(s);
    let d = io.read(),
      id = 0,
      tab = 'people',
      query = '',
      message = '',
      editor,
      busy = false;
    const reveal = () => {
      if (!box.isConnected) return;
      const top =
        box.getBoundingClientRect().top -
        dialog.getBoundingClientRect().top -
        dialog.querySelector('.panel-head').offsetHeight;
      dialog.scrollTop += top - 12;
    };
    function status() {
      const el = $('[data-c-status]');
      el.textContent = !d
        ? io.unavailable
        : busy
          ? 'Сохраняем…'
          : !io.ready()
            ? 'Ждём связь с книгой. Изменения пока не отправлены.'
            : message;
      main.querySelectorAll('[data-c-state]').forEach((b) => (b.disabled = busy || !io.ready()));
    }
    function results() {
      const items = $('[data-c-results]'),
        q = r.normalize(query);
      const match = (v) => r.normalize(form.describe(v)).includes(q);
      const people = [...d.people].sort((a, b) => r.touch(d, b) - r.touch(d, a));
      const rows =
        tab === 'people'
          ? people
              .filter((p) => !q || match(p) || listFor(d, p.id).some(match))
              .map((p) => tile(d, p, io))
          : r
              .pending(d)
              .filter((n) => !q || match(n) || match(r.find(d, n.person)))
              .map((n) => entry(n, io, r.find(d, n.person)));
      items.innerHTML =
        rows.join('') ||
        `<p class="contact-empty">${q ? 'Ничего не найдено. Попробуйте другое слово.' : tab === 'open' ? 'Все обещания закрыты.' : io.manage ? 'Пока нет знакомых. Добавьте первую встречу.' : 'Пока нет знакомых. Когда мастер представит персонажа, здесь можно будет записывать встречи и обещания.'}</p>`;
      status();
    }
    function draw(reset = false) {
      const active = document.activeElement;
      const keep = active?.matches('[data-c-search]')
        ? [active.selectionStart, active.selectionEnd]
        : null;
      const was = dialog.scrollTop;
      if (!d) {
        main.innerHTML = '';
        status();
        return;
      }
      const p = d.people.find((v) => v.id === id);
      const cast = $('[data-c-cast]')?.value;
      const opened = $('[data-c-past]')?.open,
        closed = $('[data-c-closed]')?.open;
      if (id && !p) {
        id = 0;
        message = r.errors.contactMissing;
      }
      if (p) {
        main.innerHTML = detail(d, p, io);
        if (opened && $('[data-c-past]')) $('[data-c-past]').open = true;
        if (closed === false && $('[data-c-closed]') && !reset) $('[data-c-closed]').open = false;
      } else {
        const filter = (k, title) =>
          btn(`data-c-tab="${k}" aria-pressed="${tab === k}"`, title, k === tab);
        main.innerHTML = `<p class="contact-hint">${esc(io.explain)}</p>
          ${io.manage ? `<div class="contact-tools">${io.picker?.(d) ?? ''}${btn('data-c-new="person"', io.local ? '+ Знакомый' : '+ Своё имя', io.local)}</div>` : ''}
          <div class="contact-filter"><div class="contact-tools">${filter('people', 'Знакомые · ' + d.people.length)}${filter('open', 'В силе · ' + r.pending(d).length)}</div>
          <input type="search" aria-label="Найти знакомого или обещание" data-c-search placeholder="Имя, место, обещание…" value="${esc(query)}"></div>
          <div data-c-results></div>`;
        if (cast && $('[data-c-cast]')) $('[data-c-cast]').value = cast;
        const search = $('[data-c-search]');
        search.oninput = () => {
          query = search.value;
          message = '';
          results();
        };
        results();
        if (keep) {
          search.focus({ preventScroll: true });
          search.setSelectionRange(...keep);
        }
      }
      status();
      if (reset) reveal();
      else dialog.scrollTop = was;
    }
    function begin(v) {
      message = '';
      editor = form.edit(main, io, v, {
        submit,
        back(row) {
          io.drafts.delete(io.by);
          editor = null;
          id = row.person ?? row.id;
          draw(true);
        },
      });
      status();
      editor(busy);
      reveal();
    }
    const choose = (source) => {
      const p = d.people.find((v) => v.source === source);
      if (p) {
        id = p.id;
        draw(true);
      } else begin(form.draft('person', io.seed(source)));
    };
    async function submit(c) {
      if (busy || !io.ready()) return;
      busy = true;
      status();
      editor?.(true);
      const sent = io.drafts.get(io.by);
      const error = await io.send(c);
      busy = false;
      d = io.read();
      if (error) {
        message =
          error === 'offline'
            ? 'Нет подтверждения. Проверьте записи при подключении.'
            : (window.TradeRules.errors[error] ?? r.errors.contactInput);
        status();
        editor?.(false);
        reveal();
        return;
      }
      if (io.drafts.get(io.by) === sent) io.drafts.delete(io.by);
      editor = null;
      message =
        c.op === 'remove'
          ? 'Запись удалена.'
          : io.local
            ? 'Сохранено на устройстве.'
            : 'Сохранено для команды.';
      if (c.op === 'person')
        id = c.id || d?.people.find((p) => r.normalize(p.name) === r.normalize(c.name))?.id || 0;
      else if (c.op === 'remove' && id === c.id) id = 0;
      else if (c.person) id = c.person;
      if (!box.isConnected) return;
      draw(c.op !== 'status');
    }
    main.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b || editor || busy || !d) return;
      const k = b.dataset;
      message = '';
      if (k.cTab) {
        tab = k.cTab;
        draw();
      }
      if ('cBack' in k) {
        id = 0;
        draw(true);
      }
      if (k.cPerson) {
        id = Number(k.cPerson);
        draw(true);
      }
      if ('cVisits' in k) $('[data-c-meetings]').scrollIntoView({ block: 'start' });
      if ('cFrom' in k) choose($('[data-c-cast]').value);
      if (k.cNew)
        begin(form.draft(k.cNew, k.cNew === 'person' ? {} : { person: id, place: io.place ?? '' }));
      if (k.cEdit) {
        const old = r.find(d, Number(k.cEdit));
        if (old) begin(form.draft(old.op, old));
      }
      if (k.cState) {
        if (
          k.cState === 'void' &&
          !window.confirm('Отменить обещание для команды? Его можно будет возобновить.')
        )
          return;
        void submit({
          type: 'contact',
          op: 'status',
          state: k.cState,
          rev: Number(k.rev),
          id: Number(b.closest('[data-c-entry]').dataset.cEntry),
        });
      }
    };
    const refresh = () => {
      if (!box.isConnected) return window.removeEventListener('inventory-change', refresh);
      const next = io.read(),
        update = next?.seq !== d?.seq;
      d = next;
      if (update && !busy) message = '';
      if (editor) {
        editor(busy);
        status();
      } else if (update) draw();
      else status();
    };
    window.addEventListener('inventory-change', refresh);
    dialog.addEventListener(
      'close',
      () => window.removeEventListener('inventory-change', refresh),
      { once: true },
    );
    const saved = io.drafts.get(io.by);
    if (d && saved) begin(saved);
    else if (key && d) choose(key);
    else draw(true);
  }
  window.ContactView = { mount, compare, notice, describe };
})();
