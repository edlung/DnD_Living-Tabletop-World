(() => {
  const book = window.LootBook,
    { connect } = book ?? window.LootSheet;
  const r = window.LootRules,
    v = window.LootView,
    { ids } = r;
  const store = window.TableDrafts.create(
    book ? 'bookLoot' : 'sheetLoot',
    (k, x) =>
      (k === 'edit' &&
        Number.isSafeInteger(x?.rev) &&
        (!x.die || (Number.isInteger(x.die) && x.die > 0 && x.die <= 6)) &&
        typeof x.source === 'string' &&
        x.source.length <= 72 &&
        Array.isArray(x.items) &&
        x.items.length <= 8 &&
        x.items.every((row) => typeof row?.name === 'string' && row.name.length <= 100)) ||
      (k === 'split' &&
        Number.isSafeInteger(x?.id) &&
        Array.isArray(x.shares) &&
        x.shares.length <= 8 &&
        x.shares.every(
          (row) =>
            Array.isArray(row) &&
            row.length === ids.length &&
            row.every((n) => n === '' || Number.isFinite(n)),
        )),
  );
  const state = (io) => {
    const data = io.read();
    return data ? (data.loot ?? r.fresh()) : null;
  };
  const fresh = () => ({ name: '', kind: 'item', count: 1 });
  const blank = (p) => p.offer.items.map(() => ids.map(() => 0));
  function open(source = '', road = 0) {
    if (document.querySelector('dialog.loot[open]')) return;
    const io = connect(),
      dialog = document.createElement('dialog');
    dialog.className = 'loot rd-dialog';
    dialog.setAttribute('aria-labelledby', 'lt-title');
    dialog.innerHTML = `<header><h2 id="lt-title">Добыча и награды</h2>
    <button data-loot-history>Итоги</button><button aria-label="Закрыть" data-loot-close>×</button></header>
    <div class="rd-body"><div role="status" data-loot-status></div><div class="rd-deck" data-loot-body></div></div>`;
    document.body.append(dialog);
    const find = (s) => dialog.querySelector(s),
      root = find('[data-loot-body]'),
      status = find('[data-loot-status]'),
      tab = find('[data-loot-history]');
    let d = state(io),
      draft = io.manage && store.get('edit'),
      busy = false,
      history = false,
      shares,
      splitId;
    let message = draft ? 'Открыт черновик.' : '';
    const usable = () => !!d && io.ready() && !busy;
    function syncSplit() {
      const p = d?.live;
      if (!io.manage || !p || splitId === p.id) return;
      const saved = store.get('split');
      splitId = p.id;
      shares =
        saved?.id === p.id && saved.shares.length === p.offer.items.length
          ? saved.shares
          : blank(p);
    }
    function saveSplit() {
      if (shares.some((row) => row.some((n) => n !== 0)))
        store.set('split', structuredClone({ id: splitId, shares }));
      else store.delete('split');
    }
    function record() {
      store.set('edit', structuredClone(draft));
    }
    function read() {
      const form = find('[data-loot-form]');
      for (const el of form.elements) {
        if (!el.name) continue;
        const [key, i] = el.name.split('-');
        const dest = i === undefined ? draft : draft.items[i];
        dest[key] = el.type === 'number' && el.value !== '' ? Number(el.value) : el.value;
      }
      record();
      update();
    }
    function review() {
      const o = v.offer(draft),
        changed = draft.rev !== d.seq || d.live;
      const valid =
        r.command({ type: 'loot', op: 'start', rev: draft.rev, offer: o }, true) &&
        Number.isInteger(draft.xp) &&
        draft.xp >= 0 &&
        draft.xp <= 999999 &&
        (!draft.xp || o.xp);
      find('[data-loot-calc]').textContent =
        `В казну +${o.coins || 0} · Каждому +${o.xp || 0} опыта` +
        (draft.scope === 'split' ? ' · Остаток без начисления · ' + (draft.xp % ids.length) : '');
      const note = changed
        ? d.live
          ? 'Уже идёт раздел. Отмените черновик, чтобы открыть его.'
          : v.searches(d) +
            '<p>Поиск изменился.</p><button type="button" data-loot-sync>Учитывать этот поиск</button>'
        : valid
          ? ''
          : draft.scope === 'split' && draft.xp > 0 && !o.xp
            ? 'Для раздела на троих нужно хотя бы 3 опыта.'
            : r.errors.lootInput;
      const box = find('[data-loot-review]');
      if (box.dataset.note !== note) {
        box.innerHTML = note;
        box.dataset.note = note;
      }
      find('[data-loot-publish]').disabled = !!changed || !valid || !usable();
    }
    function limit(offer) {
      try {
        const ledger = io.ledger(offer);
        if (!ledger) return 'Сверьте доступ к данным партии.';
        const problem = r.capacity(ledger, offer, shares);
        if (!problem) return '';
        const { error, id, item } = problem;
        return [v.names[id], item, window.TradeRules.errors[error]].filter(Boolean).join(' · ');
      } catch {
        return 'Проверьте рюкзаки, казну и опыт по копии.';
      }
    }
    function preview() {
      const o = d.live.offer,
        err = r.errors[r.check(o, shares)] || limit(o);
      shares.forEach((row, i) => {
        const delta = o.items[i].count - r.sum(row);
        const el = find(`[data-loot-left="${i}"]`);
        el.textContent = row.some((n) => !Number.isInteger(n) || n < 0)
          ? 'Введите целые количества от нуля.'
          : delta < 0
            ? 'Лишних · ' + -delta
            : delta
              ? 'Оставить на месте · ' + delta
              : 'Вся стопка распределена';
        el.dataset.error = delta < 0;
      });
      find('[data-loot-preview]').innerHTML = err
        ? window.AtTable.esc(err)
        : v.paragraphs(v.receipt(o, shares));
      find('[data-loot-award]').disabled = !!err || !usable();
    }
    function update() {
      status.textContent = busy
        ? io.lost?.()
          ? 'Нет связи. Дождитесь ответа книги.'
          : 'Сохраняем…'
        : !d
          ? 'Нет данных. Проверьте связь или копию.'
          : !io.ready()
            ? 'Нет связи с книгой. Показаны последние данные.'
            : message;
      if (busy && io.lost?.()) dialog.scrollTop = 0;
      tab.hidden = !!draft;
      tab.disabled = busy || !d;
      tab.textContent = history ? 'Назад' : 'Итоги';
      for (const e of root.querySelectorAll('button,input,select')) e.disabled = !usable();
      if (history || !d) return;
      if (draft) review();
      else if (io.manage && d.live) preview();
    }
    function draw(reset = true) {
      const top = dialog.scrollTop;
      syncSplit();
      root.innerHTML = !d
        ? ''
        : draft
          ? v.edit(draft, io)
          : history
            ? v.history(d, io)
            : d.live
              ? v.live(d.live, io, shares)
              : v.idle(d, io, source, road);
      update();
      dialog.scrollTop = reset ? 0 : top;
    }
    function refresh() {
      if (!dialog.open) return;
      if (busy) return update();
      const next = state(io),
        old = d;
      d = next;
      if (old?.seq === d?.seq || (draft && old && d)) return update();
      const same = old && d && old.live?.id === d.live?.id;
      const field = same && dialog.contains(document.activeElement) ? document.activeElement : null;
      const place =
        same && !io.manage && old.searches[io.id].rev === d.searches[io.id].rev
          ? find('[name=place]')?.value
          : undefined;
      message = same && d.live && io.manage ? 'Заявки изменились. Проверьте раздел.' : '';
      draw(!same);
      if (place !== undefined && find('[name=place]')) find('[name=place]').value = place;
      if (field?.name) find(`[name="${field.name}"]`)?.focus({ preventScroll: true });
    }
    function discard() {
      draft = null;
      store.delete('edit');
      message = '';
    }
    async function send(op, extra = {}, rev = d.seq) {
      if (!usable()) return;
      busy = true;
      update();
      let err;
      try {
        err = await io.send({ type: 'loot', op, rev, ...extra });
      } catch {
        err = io.local ? 'localSave' : 'save';
      }
      busy = false;
      d = state(io);
      if (!err && io.manage) {
        if (draft) discard();
        store.delete('split');
        road = 0;
        source = '';
      }
      if (!dialog.open) return;
      message = err
        ? (window.TradeRules.errors[err] ?? r.errors.lootInput)
        : ({
            search: extra.text ? 'Поиск передан мастеру.' : 'Предложение отозвано.',
            wish: 'Выбор передан мастеру.',
            start: io.local ? 'Укажите получателей.' : 'Находки объявлены. Начислений пока нет.',
          }[op] ?? '');
      draw(!!err || op !== 'wish');
    }
    function edit(random, amounts = false) {
      draft = {
        source: source || 'Находка',
        road,
        rev: d.seq,
        coins: 0,
        xp: 0,
        scope: 'each',
        items: amounts ? [] : [fresh()],
        ...(random ? book.draw() : {}),
      };
      message = '';
      record();
      draw();
    }
    function search(text) {
      void send('search', { text }, d.searches[io.id].rev);
    }
    dialog.onsubmit = (e) => {
      e.preventDefault();
      if (!usable()) return;
      if (draft) {
        read();
        if (!find('[data-loot-publish]').disabled)
          void send('start', { offer: v.offer(draft) }, draft.rev);
      } else if (!io.manage && !d.live) {
        const text = find('[name=place]').value.trim();
        if (text) search(text);
      }
    };
    dialog.oninput = (e) => {
      const el = e.target;
      if (draft) return read();
      if (!el.dataset.lootN) return;
      const [i, j] = el.dataset.lootN.split('-');
      shares[i][j] = el.value === '' ? '' : Number(el.value);
      saveSplit();
      preview();
    };
    function distribute(a, p) {
      if (a.lootGive) {
        const [i, k] = a.lootGive.split('-');
        shares[i] = ids.map((id) => (id === k ? p.offer.items[i].count : 0));
      } else if ('lootMatch' in a) {
        let changed = 0;
        p.offer.items.forEach((item, i) => {
          const takers = v.wants(p, i);
          if (takers.length !== 1 || shares[i].some((n) => n !== 0)) return;
          shares[i][ids.indexOf(takers[0])] = item.count;
          changed++;
        });
        message = changed
          ? 'Заполнено стопок · ' + changed
          : 'Нужна свободная стопка с одной заявкой.';
      } else if ('lootReset' in a) shares = blank(p);
      else return;
      saveSplit();
      draw(false);
    }
    dialog.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      const a = b.dataset;
      if ('lootClose' in a && (!busy || io.lost?.())) return dialog.close();
      if (busy) return;
      if ('lootDiscard' in a) {
        discard();
        return draw();
      }
      if ('lootHistory' in a) {
        history = !history;
        message = '';
        return draw();
      }
      if (!usable()) return;
      if (draft) {
        if ('lootSync' in a) draft.rev = d.seq;
        else if ('lootAgain' in a && window.confirm('Заменить черновик случайным набором?'))
          return edit(true);
        else if ('lootAdd' in a) draft.items.push(fresh());
        else if ('lootRemove' in a) draft.items.splice(Number(a.lootRemove), 1);
        else return;
        record();
        draw(false);
        if ('lootAdd' in a) find(`[name="name-${draft.items.length - 1}"]`).focus();
        return;
      }
      const p = d.live;
      if (!p) {
        if ('lootAnother' in a) {
          source = '';
          road = 0;
          return draw();
        }
        if ('lootRetract' in a) return search('');
        if ('lootAmounts' in a) return edit(false, true);
        if ('lootNew' in a || 'lootDraw' in a) return edit('lootDraw' in a);
        if (
          'lootEmpty' in a &&
          window.confirm('Сообщить команде, что ничего не нашли, и завершить поиск?')
        )
          void send('empty', { source: source || 'Поиск добычи', road });
        return;
      }
      const id = p.id;
      if (!io.manage) {
        if (!('lootPass' in a || 'lootWish' in a)) return;
        const current = p.answers[io.id],
          set = new Set(current.picks ?? []),
          i = Number(a.lootWish);
        if ('lootPass' in a) set.clear();
        else if (set.has(i)) set.delete(i);
        else set.add(i);
        void send('wish', { id, picks: [...set] }, current.rev);
      } else if ('lootCancel' in a) {
        if (
          window.confirm(
            'Отменить раздачу и снять заявки? Предметы, монеты и опыт не будут начислены.',
          )
        )
          void send('cancel', { id });
      } else if ('lootAward' in a) {
        const lines = v.receipt(p.offer, shares);
        if (
          window.confirm([p.offer.source, ...lines, 'Выдать награды и закрыть раздел?'].join('\n'))
        )
          void send('award', { id, shares });
      } else distribute(a, p);
    };
    dialog.onkeydown = (e) => e.stopPropagation();
    dialog.oncancel = (e) => {
      if (busy && !io.lost?.()) e.preventDefault();
    };
    dialog.onclose = () => {
      window.removeEventListener('inventory-change', refresh);
      window.removeEventListener('storage', refresh);
      dialog.remove();
    };
    window.addEventListener('inventory-change', refresh);
    if (io.local) window.addEventListener('storage', refresh);
    dialog.showModal();
    draw();
  }
  const pending = () => {
    if (!book && !window.NotebookSheet.standalone()) return [];
    if (store.has('split')) {
      const current = state(connect());
      if (current && current.live?.id !== store.get('split').id) store.delete('split');
    }
    return store.size
      ? [
          {
            label: 'Добыча и награды',
            edit: () => {
              document.getElementById('panel').close();
              open();
            },
          },
        ]
      : [];
  };
  window.LootPanel = { open, pending, state, connect };
})();
