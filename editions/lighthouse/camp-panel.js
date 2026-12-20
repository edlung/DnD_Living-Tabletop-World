(() => {
  const r = window.CampRules,
    v = window.CampView,
    forms = window.CampForms,
    source = window.CampConnection,
    t = window.CalendarTime;
  const drafts = window.TableDrafts.create(source.book ? 'bookCamp' : 'sheetCamp', forms.valid);
  const tabs = { main: 'План', stock: 'Запасы', fatigue: 'Усталость', log: 'Журнал' };
  function open(mode = 'main') {
    if (document.querySelector('dialog.camp[open]')) return;
    const io = source.connect();
    const dialog = document.createElement('dialog');
    dialog.className = 'camp';
    dialog.setAttribute('aria-labelledby', 'camp-title');
    dialog.innerHTML = `<header><div class="cp-line"><h2 id="camp-title">Привалы и ночлег</h2><button type="button" data-camp-close aria-label="Закрыть">×</button></div>
      <nav aria-label="Разделы остановки">${Object.entries(tabs)
        .map(([k, name]) => v.btn('go=' + k, name))
        .join('')}</nav></header>
      <div class="cp-body"><div data-camp-head></div><div role="status" data-camp-status></div><div data-camp-content></div></div>`;
    document.body.append(dialog);
    const find = (s) => dialog.querySelector(s),
      content = find('[data-camp-content]'),
      status = find('[data-camp-status]');
    let state = io.read(),
      tab = mode === 'stock' ? 'stock' : 'main',
      form,
      busy = false,
      message = '',
      draft = io.manage ? drafts.get('plan') : null;
    const active = () => !!state && io.ready() && !busy;
    function update() {
      const ready = active();
      const disconnected = io.disconnected?.();
      if (disconnected && busy) dialog.scrollTop = 0;
      status.textContent =
        busy && disconnected
          ? 'Нет связи. Ожидаем подтверждения от книги. Не повторяйте действие.'
          : busy
            ? 'Сохраняем…'
            : !state
              ? 'Нет данных. Проверьте связь или сохранение.'
              : !io.ready()
                ? 'Нет связи с книгой. Сверьте данные после подключения.'
                : message;
      for (const b of dialog.querySelectorAll('[data-camp-go]')) {
        b.disabled = busy || !!draft;
        if (b.closest('nav')) b.setAttribute('aria-pressed', String(b.dataset.campGo === tab));
      }
      const save = find('[data-camp-publish]');
      if (form && state) {
        for (const el of content.querySelectorAll('input,select,button')) el.disabled = busy;
        form.update(state, ready);
      } else if (save) save.disabled = true;
      for (const b of content.querySelectorAll('button:not([data-camp-go])')) {
        if (form) continue;
        if (!b.hasAttribute('data-fixed')) b.dataset.fixed = String(b.disabled);
        b.disabled = !ready || b.dataset.fixed === 'true';
      }
    }
    function keep(d) {
      draft = d;
      drafts.set('plan', structuredClone(d));
      update();
    }
    function draw(reset = true) {
      const top = dialog.scrollTop;
      const expanded = content.querySelector('details')?.open;
      form = null;
      content.innerHTML = '';
      find('[data-camp-head]').innerHTML = state ? v.heading(state, io) : '';
      if (state) {
        const s = r.current(state.d);
        if (draft) {
          tab = 'main';
          form = forms.plan(content, draft, io, keep);
        } else if (tab === 'stock') form = forms.stock(content, state, io);
        else if (tab === 'fatigue') content.innerHTML = v.fatigue(s, io);
        else if (tab === 'log') content.innerHTML = v.log(s);
        else content.innerHTML = s.plan ? v.active(state, io) : v.start(s, io);
      }
      update();
      if (!reset && expanded && content.querySelector('details'))
        content.querySelector('details').open = true;
      dialog.scrollTop = reset ? 0 : top;
    }
    const stamp = (state) =>
      state &&
      [
        state.d.seq,
        state.d.camp?.seq,
        state.d.clock?.seq,
        state.d.weather?.seq,
        ...Object.values(state.data ?? {}).map((row) => row.version),
        ...Object.values(state.bags).map((b) => b.version),
      ].join('/');
    function refresh() {
      if (!dialog.open) return;
      if (busy) return update();
      const latest = io.read(),
        changed = stamp(latest) !== stamp(state);
      state = latest;
      if (changed) message = '';
      if (changed && (!form || !state)) draw(false);
      else {
        if (state && changed) find('[data-camp-head]').innerHTML = v.heading(state, io);
        update();
      }
    }
    async function send(c, id) {
      if (!active()) return;
      const payload = { type: 'camp', rev: r.current(state.d).seq, ...c };
      busy = true;
      update();
      let error;
      try {
        error = await io.send(payload, state, id);
      } catch {
        error = 'localSave';
      }
      busy = false;
      state = io.read();
      if (!error && c.op === 'plan') {
        draft = null;
        drafts.delete('plan');
      }
      if (!dialog.open) return;
      if (error) {
        message = window.TradeRules.errors[error] ?? r.errors.campInput;
        if (!form || !state) draw();
        else {
          find('[data-camp-head]').innerHTML = v.heading(state, io);
          update();
          dialog.scrollTop = 0;
        }
        return;
      }
      message =
        c.op === 'finish'
          ? 'Отдых завершён. ' + t.describe(window.CalendarRules.clock(state.d).now)
          : c.op === 'plan'
            ? io.local
              ? 'План сохранён.'
              : 'План виден команде.'
            : c.op === 'cancel'
              ? 'План отменён. Часы и запасы не изменились.'
              : c.op === 'answer'
                ? 'Ответ записан.'
                : c.op === 'fatigue'
                  ? 'Усталость обновлена.'
                  : 'Запас обновлён.';
      draw(!['fatigue', 'answer'].includes(c.op));
    }
    function finish(s) {
      const { d, data } = state,
        p = s.plan;
      const { e, due } = v.costs(d, p);
      if (e.error) return;
      const unanswered = p.members.filter((k) => s.people[k].answer === 'none');
      const changes = [
        r.title(p) + ' · ' + r.actors(p.members),
        t.stamp(e.now) + ' → ' + t.stamp(e.at),
        'Списать · ' + r.amount(e.food, e.water),
        'Снять усталость · ' + p.ease + ' у каждого',
        p.recover
          ? 'Восстановить способности · ' + window.PowerRules.names[p.kind]
          : 'Способности не изменятся.',
      ];
      if (due.length)
        changes.push(
          'До конца отдыха · ' + due.length,
          ...due.slice(0, 3).map((x) => t.stamp(x.at) + ' · ' + x.title.slice(0, 70)),
        );
      if (!io.local && unanswered.length) changes.push('Без ответа · ' + r.actors(unanswered));
      if (window.confirm(changes.join('\n') + '\nЗавершить отдых и применить изменения?')) {
        void send({
          op: 'finish',
          clock: window.CalendarRules.clock(d).seq,
          quests: d.seq,
          weather: d.weather?.seq ?? 0,
          versions: r.versions(data),
        });
      }
    }
    dialog.onsubmit = (e) => {
      e.preventDefault();
      if (!active() || !form) return;
      if (e.target.querySelector('button:not([type=button])')?.disabled) return;
      if (draft) return void send(form.command());
      if (e.target.hasAttribute('data-camp-stock')) return void send(form.amount());
      const { command, label, id } = form.pack();
      if (
        window.confirm(
          'Переложить из рюкзака?\n' +
            label +
            '\n' +
            (command.resource === 'food' ? 'Еда' : 'Вода') +
            ' +' +
            command.count,
        )
      )
        void send(command, id);
    };
    dialog.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled || b.type === 'submit') return;
      const a = b.dataset;
      if ('campClose' in a && (!busy || io.disconnected?.())) return dialog.close();
      if (busy) return;
      if (a.campGo && !draft) {
        tab = a.campGo;
        message = '';
        return draw();
      }
      if ('campDiscard' in a) {
        draft = null;
        drafts.delete('plan');
        message = '';
        return draw();
      }
      if (!state) return;
      const d = state.d,
        s = r.current(d);
      if (form) {
        form.click(a, d);
        update();
        return;
      }
      if (!active()) return;
      if (io.manage) {
        if (a.campKind || 'campEdit' in a) {
          draft = forms.start(d, a.campKind, io);
          message = '';
          return draw();
        }
        if (
          'campCancel' in a &&
          window.confirm('Отменить план и ответы участников? Время и припасы останутся прежними.')
        )
          void send({ op: 'cancel' });
        if ('campFinish' in a) finish(s);
      }
      if (a.campReply || a.campAsk) {
        const hero = a.who ?? io.id,
          h = s.people[hero],
          reply = a.campReply ?? a.campAsk;
        void send({
          op: 'answer',
          hero,
          cycle: s.cycle,
          value: h.answer === reply ? 'none' : reply,
          rev: h.rev,
        });
      }
      if (a.campTired || a.campEase) {
        const id = a.campTired ?? a.campEase,
          all = id === 'all';
        if (all && !window.confirm('Прибавить 1 усталость каждому из трёх героев за переход?'))
          return;
        void send({ op: 'fatigue', members: all ? r.ids : [id], delta: a.campEase ? -1 : 1 });
      }
    };
    dialog.oninput = () => {
      if (tab === 'stock') update();
    };

    dialog.onkeydown = (e) => e.stopPropagation();
    dialog.oncancel = (e) => {
      if (busy && !io.disconnected?.()) e.preventDefault();
    };
    dialog.onclose = () => {
      window.removeEventListener('inventory-change', refresh);
      dialog.remove();
    };
    window.addEventListener('inventory-change', refresh);
    if (draft) message = 'Открыт черновик остановки.';
    dialog.showModal();
    draw();
  }
  class CampLink extends HTMLElement {
    connectedCallback() {
      this.innerHTML = '<button type="button" data-camp-open aria-haspopup="dialog"></button>';
      this.firstChild.onclick = (e) => {
        e.stopPropagation();
        open(this.getAttribute('mode'));
      };
      this.refresh = () => {
        if (this.isConnected) v.link(this.firstChild, source.connect());
      };
      window.addEventListener('inventory-change', this.refresh);
      this.refresh();
    }
    disconnectedCallback() {
      window.removeEventListener('inventory-change', this.refresh);
    }
  }
  customElements.define('camp-link', CampLink);
  const pending = () =>
    drafts.size
      ? [
          {
            label: 'Привалы и ночлег',
            edit: () => {
              document.getElementById('panel').close();
              open();
            },
          },
        ]
      : [];
  window.CampPanel = { open, pending };
})();
