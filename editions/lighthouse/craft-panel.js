(() => {
  const r = window.CraftRules,
    v = window.CraftView,
    editor = window.CraftEditor,
    errors = window.TradeRules.errors;
  function open(supply) {
    if (document.querySelector('dialog.craft[open]')) return;
    const io = window.CraftConnection.connect(),
      dialog = document.createElement('dialog');
    dialog.className = 'craft rd-dialog';
    dialog.setAttribute('aria-labelledby', 'craft-title');
    dialog.innerHTML = `<header><h2 id="craft-title">Мастерская</h2>
   <button data-craft-return hidden>Назад</button><button data-craft-log>Журнал</button><button data-craft-quick hidden></button>
   <button data-craft-close aria-label="Закрыть">×</button></header>
   <div class="rd-body"><div data-craft-status role="status"></div><div class="rd-deck" data-craft-root></div></div>`;
    document.body.append(dialog);
    const el = (k) => dialog.querySelector('[data-craft-' + k + ']');
    const root = el('root'),
      status = el('status'),
      log = el('log'),
      quick = el('quick');
    let hero = io.book && r.ids.includes(supply?.by) ? supply.by : io.id,
      data = io.read(hero),
      mode = data?.craft.cards[0]?.mode ?? 'gather',
      page = 'list',
      query = supply?.material ?? '',
      available = false;
    let draft = io.manage ? editor.restore() : null,
      options = [],
      busy = false,
      notice = '',
      order,
      trail = [];
    if (query && data) {
      const matches = data.craft.cards.filter(
        (c) => c.open && r.same(c.out, { name: query, kind: 'supply' }),
      );
      mode = (matches.find((c) => r.gather(c) && c.out.count) ?? matches[0])?.mode ?? 'gather';
    }
    if (draft) {
      page = 'edit';
      notice = 'Открыт черновик.';
      if (data) options = editor.options(data);
    }
    const ready = () => !!data && !busy && io.ready();
    const find = (id) => r.find(data.craft, id);
    const current = () => order && find(order.id);
    const plan = () => r.plan(data.craft, hero);
    function stale() {
      const c = current();
      if (!c || c.terms !== order.terms)
        return c && !c.open ? errors.craftClosed : errors.craftChanged;
      if (
        !io.linked &&
        (order.version !== data.bag.version ||
          (io.local && order.items !== JSON.stringify(data.bag.items)))
      )
        return errors.conflict;
      return '';
    }
    function preview() {
      if (!el('total')) return;
      const result = v.calculation(data, hero, current(), order.qty);
      if (el('total').dataset.content !== result.html) {
        el('total').innerHTML = result.html;
        el('total').dataset.content = result.html;
      }
      el('minus').disabled = !ready() || order.qty <= 1;
      el('plus').disabled = !ready() || order.qty >= 999;
      el('max').textContent = 'Макс. · ' + result.max;
      el('max').disabled = !ready() || !result.max;
    }
    function update() {
      status.textContent = busy
        ? io.lost?.()
          ? 'Нет связи. Дождитесь ответа книги. Не повторяйте действие.'
          : 'Сохраняем…'
        : !data
          ? 'Проверьте подключение и сохранения партии.'
          : !io.ready()
            ? 'Нет связи с книгой. Показаны последние данные.'
            : notice;
      if (busy && io.lost?.()) dialog.scrollTop = 0;
      log.hidden = !['list', 'log'].includes(page);
      log.disabled = !ready();
      el('return').hidden = !['new', 'detail'].includes(page);
      el('return').disabled = !ready();
      log.textContent = page === 'log' ? 'Назад' : 'Журнал';
      quick.hidden = !draft || !data;
      quick.disabled = !ready();
      if (data && page === 'detail') preview();
      if (data && draft) {
        const text = editor.review(draft, data.craft);
        if (el('review').dataset.text !== text) {
          el('review').innerHTML = text;
          el('review').dataset.text = text;
        }
        quick.textContent = text ? 'Проверить' : io.local ? 'Сохранить' : 'Показать';
        el('save').toggleAttribute('data-unavailable', !!text);
      }
      for (const control of root.querySelectorAll('input,select,button')) {
        if (!['minus', 'plus', 'max'].some((k) => control.hasAttribute('data-craft-' + k)))
          control.disabled = !ready() || control.hasAttribute('data-unavailable');
      }
    }
    function render(reset = true) {
      const top = dialog.scrollTop;
      if (!data) root.innerHTML = '';
      else if (page === 'edit') root.innerHTML = editor.form(draft, io, options);
      else if (page === 'new') root.innerHTML = editor.choose(data.craft, io);
      else if (page === 'detail')
        root.innerHTML = v.detail(data, io, current(), hero, order.qty, stale(), trail.length);
      else if (page === 'log') root.innerHTML = v.history(data.craft);
      else root.innerHTML = v.browse(data, io, hero, mode, query, available);
      update();
      dialog.scrollTop = reset ? 0 : top;
    }
    function refresh() {
      if (!dialog.open) return;
      if (busy) return update();
      const prev = data;
      data = io.read(hero);
      if (!data || !prev) return render();
      if (!prev.craft.cards.length && data.craft.cards.length) mode = data.craft.cards[0].mode;
      if (
        draft ||
        (prev.craft.seq === data.craft.seq &&
          prev.bag?.version === data.bag?.version &&
          (!io.local || JSON.stringify(prev.bag.items) === JSON.stringify(data.bag.items)))
      )
        return update();
      const active = document.activeElement;
      const qty = el('qty') === active,
        search = el('search') === active,
        pos = search ? active.selectionStart : 0;
      notice = '';
      render(page === 'detail' && !!stale());
      if (qty) el('qty')?.focus({ preventScroll: true });
      if (search) {
        el('search')?.focus({ preventScroll: true });
        el('search')?.setSelectionRange(pos, pos);
      }
    }
    function list(clear = false) {
      order = null;
      trail = [];
      page = 'list';
      if (clear) {
        query = '';
        available = false;
      }
      render();
    }
    function view(id, qty) {
      const c = find(id);
      if (!c) return list();
      const p = plan();
      order = {
        id,
        qty: qty ?? (p?.id === id ? p.qty : 1),
        terms: c.terms,
        version: data.bag?.version,
        items: io.local ? JSON.stringify(data.bag.items) : null,
        prior: p?.rev ?? 0,
      };
      page = 'detail';
      render();
    }
    function back() {
      const last = trail.pop();
      if (!last) return list();
      order = last;
      page = 'detail';
      if (find(last.id)?.terms === last.terms) return view(last.id, last.qty);
      render();
    }
    function edit(d) {
      draft = d;
      page = 'edit';
      options = editor.options(data);
      editor.record(d);
      render();
    }
    function success(c, prior) {
      const d = data.craft;
      if (c.op === 'use') {
        notice = v.receipt({
          ...prior,
          out: { ...prior.out, count: c.qty * (r.gather(prior) ? 1 : prior.out.count) },
        });
        return back();
      }
      if (c.op === 'plan') {
        notice = c.qty ? 'План героя сохранён. Материалы остались в рюкзаке.' : 'План снят.';
        mode = prior.mode;
        return list(true);
      }
      if (c.op === 'save') {
        draft = null;
        editor.discard();
        notice = io.local ? 'Запись сохранена.' : 'Запись опубликована.';
        mode = c.card.mode;
        return list(true);
      }
      if (c.op === 'toggle') {
        notice = find(c.id)?.open ? 'Работа открыта.' : 'Работа приостановлена.';
        return view(c.id);
      }
      notice = c.op === 'kit' ? 'Набор добавлен.' : 'Запись удалена. История и рюкзаки сохранены.';
      if (c.op === 'kit' || !d.cards.some((x) => x.mode === mode))
        mode = d.cards[0]?.mode ?? 'gather';
      list(true);
    }
    async function send(c) {
      if (!ready() || io.linked) return;
      const prior = current();
      busy = true;
      update();
      let error;
      try {
        error = await io.send(hero, { type: 'craft', ...c }, data);
      } catch {
        error = io.local ? 'localSave' : 'save';
      }
      busy = false;
      data = io.read(hero);
      if (!dialog.open) return;
      if (!error && data) return success(c, prior);
      notice = errors[error] ?? errors.craftInput;
      if (
        data &&
        page === 'detail' &&
        (stale() === notice ||
          (el('total') &&
            !stale() &&
            errors[r.quote(current(), data.bag, order.qty).error] === notice))
      )
        notice = '';
      render();
    }
    function filter() {
      el('list').innerHTML = v.list(data, mode, query, available, io.manage);
    }
    dialog.oninput = (e) => {
      if (!ready()) return;
      if (draft) {
        editor.read(draft, el('form'));
        return update();
      }
      if (e.target === el('search')) {
        query = e.target.value;
        return filter();
      }
      if (e.target === el('qty')) {
        order.qty = e.target.value === '' ? '' : Number(e.target.value);
        update();
      }
    };
    dialog.onchange = (e) => {
      if (!ready()) return;
      if (e.target === el('hero')) {
        hero = e.target.value;
        data = io.read(hero);
        notice = '';
        return list();
      }
      const key = e.target.dataset.craftCopy;
      if (!draft || !key || e.target.value === '') return;
      const row = editor.target(draft, key),
        value = options[Number(e.target.value)];
      row.name = value.name;
      row.kind = value.kind;
      editor.record(draft);
      render(false);
    };
    dialog.onsubmit = (e) => {
      e.preventDefault();
      if (!ready() || !draft) return;
      editor.read(draft, el('form'));
      update();
      if (el('save').disabled) return;
      const c = editor.command(draft);
      if (
        !io.local &&
        !window.confirm(
          c.card.out.name +
            ' · Показать все поля команде?' +
            (c.id && !r.gather(c.card) ? ' Планы по прежнему рецепту будут сняты.' : ''),
        )
      )
        return;
      void send(c);
    };
    function editing(a) {
      if ('craftQuick' in a) {
        if (el('review').textContent) el('review').scrollIntoView({ block: 'center' });
        else el('form').requestSubmit();
        return;
      }
      if ('craftDiscard' in a) {
        if (!window.confirm('Отменить изменения в мастерской?')) return;
        draft = null;
        editor.discard();
        return list();
      }
      if ('craftSync' in a) {
        const next = editor.sync(draft, data.craft);
        if (next) {
          notice = 'Сверьте остаток после сбора.';
          edit(next);
        }
        return;
      }
      const need = draft.card.need;
      if ('craftAdd' in a) need.push(editor.blank());
      else if ('craftErase' in a) need.splice(Number(a.craftErase), 1);
      else return;
      editor.record(draft);
      render(false);
      if ('craftAdd' in a) root.querySelector(`[name="name-${need.length - 1}"]`).focus();
    }
    function detail(a) {
      const c = current();
      if (!c) return back();
      if ('craftRecheck' in a) return view(c.id, order.qty);
      if (stale()) return render();
      const { id, rev, terms } = c;
      if ('craftEdit' in a) return edit(editor.start(c.mode, c));
      if ('craftToggle' in a) return void send({ op: 'toggle', id, rev });
      if ('craftRemove' in a) {
        if (
          window.confirm(
            c.out.name + ' · Удалить запись и связанные планы? Рюкзаки и журнал сохранятся.',
          )
        )
          void send({ op: 'remove', id, rev });
        return;
      }
      if (a.craftFollow) {
        const next = Number(a.craftFollow);
        if (trail.length >= 6 || trail.some((x) => x.id === next)) {
          notice = 'Проверьте цепочку рецептов. Можно вернуться к предыдущей работе.';
          update();
          dialog.scrollTop = 0;
          return;
        }
        trail.push(order);
        return view(next, Number(a.qty));
      }
      if ('craftPlan' in a) {
        const p = plan();
        if ((p?.rev ?? 0) !== order.prior) {
          notice = errors.craftPlan;
          return view(id, order.qty);
        }
        if (p && p.id !== id && !window.confirm('Заменить план «' + find(p.id).out.name + '»?'))
          return;
        const qty = p?.id === id && p.qty === order.qty ? 0 : order.qty;
        return void send({ op: 'plan', prior: order.prior, id, terms, qty });
      }
      if ('craftConfirm' in a)
        return void send({ op: 'use', id, terms, version: order.version, qty: order.qty });
      if ('craftMinus' in a) order.qty = Math.max(1, Math.ceil(order.qty) - 1);
      else if ('craftPlus' in a) order.qty = Math.min(999, Math.max(1, Math.floor(order.qty) + 1));
      else if ('craftMax' in a) order.qty = r.quote(c, data.bag, order.qty).max;
      else return;
      el('qty').value = order.qty;
      update();
    }
    dialog.onclick = (e) => {
      const key = e.target.closest('button');
      if (!key || key.disabled) return;
      const a = key.dataset;
      if ('craftClose' in a && (!busy || io.lost?.())) return dialog.close();
      if (!ready()) return;
      notice = '';
      if (draft) return editing(a);
      if ('craftBack' in a || 'craftReturn' in a) return back();
      if ('craftLog' in a) {
        page = page === 'log' ? 'list' : 'log';
        return render();
      }
      if (page === 'detail') return detail(a);
      if ('craftNew' in a) {
        page = 'new';
        return render();
      }
      if (a.craftChange && io.manage) {
        const card = find(Number(a.craftChange));
        return edit(editor.start(card.mode, card));
      }
      if (a.craftCreate) return edit(editor.start(a.craftCreate));
      if ('craftKit' in a) {
        const index = Number(a.craftKit);
        if (io.local || window.confirm('Показать команде весь набор «' + r.kits[index].name + '»?'))
          void send({ op: 'kit', index });
        return;
      }
      if (a.craftTab) {
        mode = a.craftTab;
        return list(true);
      }
      if ('craftAvailable' in a) {
        available = !available;
        key.setAttribute('aria-pressed', String(available));
        filter();
        return;
      }
      if (a.craftDetail) return view(Number(a.craftDetail));
    };
    dialog.onkeydown = (e) => e.stopPropagation();
    dialog.oncancel = (e) => {
      if (busy && !io.lost?.()) e.preventDefault();
    };
    dialog.onclose = () => {
      window.removeEventListener('inventory-change', refresh);
      dialog.remove();
    };
    window.addEventListener('inventory-change', refresh);
    dialog.showModal();
    render();
  }
  function pending() {
    return (window.BookInventory || window.NotebookSheet.standalone()) && editor.restore()
      ? [
          {
            label: 'Мастерская',
            edit: () => {
              document.getElementById('panel').close();
              open();
            },
          },
        ]
      : [];
  }
  window.CraftPanel = { open, pending };
})();
