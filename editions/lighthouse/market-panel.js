(() => {
  const r = window.MarketRules,
    v = window.MarketView,
    editor = window.MarketEditor;
  const { connect } = window.MarketConnection;
  const errors = window.TradeRules.errors;
  function open() {
    if (document.querySelector('dialog.market[open]')) return;
    const io = connect(),
      dialog = document.createElement('dialog');
    dialog.className = 'market rd-dialog';
    dialog.setAttribute('aria-labelledby', 'market-title');
    dialog.innerHTML = `<header><h2 id="market-title">Купцы</h2><button data-market-log>Сделки</button>
      <button data-market-quick hidden></button><button aria-label="Закрыть" data-market-close>×</button></header><div class="rd-body">
      <div role="status" data-market-status></div><div class="rd-deck" data-market-root></div></div>`;
    document.body.append(dialog);
    const find = (s) => dialog.querySelector(s),
      root = find('[data-market-root]'),
      log = find('[data-market-log]'),
      quick = find('[data-market-quick]'),
      status = find('[data-market-status]');
    let hero = io.id,
      data = io.read(hero),
      id,
      tab = 'buy',
      page = 'browse',
      draft = io.manage ? editor.restore() : null;
    let query = '',
      stock = false,
      order,
      busy = false,
      bag,
      notice = draft ? 'Открыт черновик.' : '';
    if (draft) {
      page = 'edit';
      bag = data?.bag;
      id = draft.id;
    }
    const ready = () => !!data && io.ready() && !busy;
    const current = () => data && r.find(data.market, id);
    function ensure() {
      if (!current() && data && page === 'browse')
        id = (data.market.shops.find((s) => s.open) ?? data.market.shops[0])?.id;
    }
    function stale() {
      const shop = current();
      if (!shop?.open) return errors.marketClosed;
      if (shop.terms !== order.c.terms) return errors.marketChanged;
      if (
        data.bag.version !== order.c.version ||
        (io.local && JSON.stringify(order.items) !== JSON.stringify(data.bag.items))
      )
        return errors.conflict;
      return '';
    }
    function preview() {
      const c = order.c,
        button = find('[data-market-confirm]');
      if (!button) return;
      const q = r.quote(current(), data.bag, data.purse, c);
      const limit = q.max ?? r.quote(current(), data.bag, data.purse, { ...c, qty: 1 }).max ?? 0,
        buy = c.op === 'buy';
      const info = q.unit ? `Монеты · ${c.qty} × ${q.unit} = ${q.total}` : '';
      const text = q.error
        ? [
            info,
            errors[q.error],
            'Казна · ' + data.purse.coins + ' · У купца · ' + current().coins,
            limit ? 'Доступно · ' + limit : '',
          ]
            .filter(Boolean)
            .join('\n')
        : `${info}\nКазна · ${data.purse.coins} → ${q.after}\nВ рюкзаке · ${q.have} → ${q.held}\nВ лавке · ${q.item.count} → ${q.count}\nУ купца · ${current().coins} → ${q.till}`;
      const out = find('[data-market-total]');
      out.textContent = text;
      out.dataset.error = !!q.error;
      button.disabled = !ready() || !!q.error;
      button.textContent = (buy ? 'Купить' : 'Продать') + (q.total ? ' за ' + q.total : '');
      find('[data-market-minus]').disabled = !ready() || c.qty <= 1;
      find('[data-market-plus]').disabled = !ready() || c.qty >= 999;
      const max = find('[data-market-max]');
      max.textContent = 'Макс. · ' + limit;
      max.disabled = !ready() || !limit;
    }
    function update() {
      status.textContent = busy
        ? io.lost?.()
          ? 'Нет связи. Дождитесь ответа книги. Не повторяйте сделку.'
          : 'Сохраняем…'
        : !data
          ? 'Проверьте подключение и сохранения партии.'
          : !io.ready()
            ? 'Нет связи с книгой. Цены и запасы могут быть устаревшими.'
            : notice;
      if (busy && io.lost?.()) dialog.scrollTop = 0;
      log.hidden = page === 'edit' || page === 'order' || page === 'new';
      log.textContent = page === 'log' ? 'К товарам' : 'Сделки';
      log.disabled = busy || !data;
      quick.hidden = !data || !draft;
      quick.disabled = !ready();
      for (const el of root.querySelectorAll('button,input,select'))
        el.disabled = !ready() || el.hasAttribute('data-unavailable');
      if (!data) return;
      if (page === 'order') preview();
      if (draft) {
        const note = editor.review(draft, data.market),
          box = find('[data-market-review]');
        if (box.dataset.note !== note) {
          box.innerHTML = note;
          box.dataset.note = note;
        }
        find('[data-market-save]').disabled = !ready() || !!note;
        quick.textContent = note ? 'Проверить' : io.local ? 'Сохранить' : 'Показать';
      }
    }
    function render(reset = true) {
      const top = dialog.scrollTop;
      ensure();
      if (draft && !bag) bag = data?.bag;
      root.innerHTML = !data
        ? ''
        : page === 'edit'
          ? editor.form(draft, io, bag)
          : page === 'new'
            ? editor.choose()
            : page === 'log'
              ? v.history(data.market)
              : page === 'order'
                ? v.checkout(order, hero, stale())
                : v.browse(data, io, current(), hero, tab, query, stock);
      update();
      dialog.scrollTop = reset ? 0 : top;
    }
    function refresh() {
      if (!dialog.open) return;
      if (busy) return update();
      const old = data;
      data = io.read(hero);
      if (!old || !data) return render();
      if (draft || page === 'new') return update();
      if (
        old.market.seq === data.market.seq &&
        old.bag?.version === data.bag?.version &&
        old.purse?.coins === data.purse?.coins &&
        (!io.local || JSON.stringify(old.bag.items) === JSON.stringify(data.bag.items))
      )
        return update();
      const field = dialog.contains(document.activeElement) ? document.activeElement : null;
      const qty = field?.hasAttribute('data-market-qty'),
        search = field?.hasAttribute('data-market-search');
      const pos = search ? field.selectionStart : 0;
      const asked = old.market.asks.find((a) => !data.market.asks.some((b) => a.id === b.id));
      notice =
        !io.manage && asked
          ? r.find(data.market, asked.shop)?.goods.some((g) => r.same(g, asked) && g.sell)
            ? 'Есть цена выкупа · ' + asked.name + ' · Проверьте вкладку «Продать».'
            : 'Запрос оценки закрыт. Вещь осталась у героя.'
          : '';
      render(false);
      if (qty) find('[data-market-qty]')?.focus({ preventScroll: true });
      if (search) {
        const el = find('[data-market-search]');
        el?.focus({ preventScroll: true });
        el?.setSelectionRange(pos, pos);
      }
    }
    function back() {
      notice = '';
      order = null;
      page = 'browse';
      render();
    }
    function edit(value, i = -1) {
      page = 'edit';
      draft = value;
      bag = data.bag;
      notice = '';
      editor.record(draft);
      render();
      if (i >= 0) find(`[name="sell-${i}"]`)?.focus();
    }
    function appraise(shop, item) {
      const value = editor.start(data.market, shop),
        i = editor.add(value, item);
      if (i < 0) {
        notice = 'В лавке 16 товаров. Освободите строку и попробуйте снова.';
        update();
        dialog.scrollTop = 0;
        return;
      }
      id = shop.id;
      edit(value, i);
    }
    function offer(slot) {
      const shop = current(),
        sell = tab === 'sell';
      const index = sell ? shop.goods.findIndex((g) => r.same(g, data.bag.items[slot])) : slot;
      order = {
        row: shop.goods[index],
        name: shop.name,
        items: data.bag.items,
        c: {
          type: 'market',
          op: tab,
          shop: id,
          terms: shop.terms,
          index,
          qty: 1,
          version: data.bag.version,
          ...(sell ? { slot } : {}),
        },
      };
      notice = '';
      page = 'order';
      render();
      find('.mk-checkout')?.focus({ preventScroll: true });
    }
    function message(c) {
      if (c.op === 'buy' || c.op === 'sell') {
        const sum = order.c.qty * order.row[c.op];
        return (
          (c.op === 'buy' ? 'Куплено' : 'Продано') +
          ' · ' +
          order.row.name +
          ' × ' +
          c.qty +
          ' · ' +
          (c.op === 'buy' ? '−' : '+') +
          sum +
          ' в казне'
        );
      }
      return {
        save: io.local ? 'Лавка сохранена.' : 'Ассортимент опубликован.',
        remove: 'Лавка удалена. История сделок сохранена.',
        toggle: current()?.open ? 'Лавка открыта.' : 'Лавка закрыта.',
        ask: 'Мастеру отправлено название вещи. Продажи пока не было.',
        dismiss: io.book ? 'Запрос отклонён.' : 'Запрос отозван.',
      }[c.op];
    }
    async function send(c) {
      if (!ready() || io.linked) return;
      busy = true;
      update();
      let error;
      try {
        error = await io.send(hero, { type: 'market', ...c }, data);
      } catch {
        error = io.local ? 'localSave' : 'save';
      }
      busy = false;
      data = io.read(hero);
      if (error) {
        const shown =
          order &&
          data &&
          (stale() || errors[r.quote(current(), data.bag, data.purse, order.c).error]);
        notice = shown === errors[error] ? '' : (errors[error] ?? errors.marketInput);
      } else {
        if (c.op === 'save') {
          id = c.id || data?.market.shops[0]?.id;
          draft = null;
          editor.discard();
          tab = 'buy';
          stock = false;
          query = '';
        }
        if (c.op === 'remove') {
          tab = 'buy';
          id = undefined;
          query = '';
          stock = false;
        }
        notice = message(c);
        page = 'browse';
        order = null;
      }
      if (dialog.open) render();
    }
    function filter() {
      const list = find('[data-market-list]');
      if (list) list.innerHTML = v.list(data, io, current(), tab, query, stock);
    }
    dialog.oninput = (e) => {
      if (!ready()) return;
      const a = e.target.dataset;
      if (draft) {
        editor.read(draft, find('form'));
        update();
      } else if ('marketSearch' in a) {
        query = e.target.value;
        filter();
      } else if ('marketQty' in a) {
        order.c.qty = e.target.value === '' ? '' : Number(e.target.value);
        preview();
      }
    };
    dialog.onchange = (e) => {
      if (!ready() || draft) return;
      const a = e.target.dataset;
      if ('marketShop' in a) {
        id = Number(e.target.value);
        query = '';
        stock = false;
        back();
      } else if ('marketHero' in a) {
        hero = e.target.value;
        data = io.read(hero);
        query = '';
        back();
      }
    };
    dialog.onsubmit = (e) => {
      e.preventDefault();
      if (!ready() || !draft) return;
      editor.read(draft, find('form'));
      update();
      if (find('[data-market-save]').disabled) return;
      const c = editor.command(draft);
      if (
        !io.local &&
        !window.confirm(
          `${c.shop.name} · Позиций · ${c.shop.goods.length}\nПоказать команде название, место, цены и остатки?`,
        )
      )
        return;
      void send(c);
    };
    function editing(a) {
      if ('marketQuick' in a) {
        const note = find('[data-market-review]');
        if (note.textContent) note.scrollIntoView({ block: 'center' });
        else find('form').requestSubmit();
        return;
      }
      if ('marketDiscard' in a) {
        if (!window.confirm('Отменить изменения лавки?')) return;
        draft = null;
        editor.discard();
        return back();
      }
      if ('marketSync' in a) {
        const next = editor.rebase(draft, data.market);
        if (next) {
          edit(next);
          notice = 'Сверьте новые остатки и монеты купца.';
          update();
        }
        return;
      }
      let i = -1;
      if ('marketAdd' in a) i = editor.add(draft);
      else if ('marketCopyButton' in a)
        i = editor.add(draft, bag.items[Number(find('[data-market-copy]').value)]);
      else if ('marketErase' in a) draft.shop.goods.splice(Number(a.marketErase), 1);
      else return;
      editor.record(draft);
      render(false);
      if (i >= 0) find(`[name="name-${i}"]`).focus();
    }
    function ordering(a) {
      if ('marketConfirm' in a) return void send(order.c);
      const c = order.c,
        field = find('[data-market-qty]');
      if (!field) return;
      if ('marketPlus' in a) c.qty = Math.min(999, Math.max(1, Math.floor(Number(c.qty)) + 1));
      else if ('marketMinus' in a) c.qty = Math.max(1, Math.ceil(Number(c.qty)) - 1);
      else if ('marketMax' in a) c.qty = r.quote(current(), data.bag, data.purse, c).max;
      field.value = c.qty;
      preview();
    }
    dialog.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      const a = b.dataset;
      if ('marketClose' in a && (!busy || io.lost?.())) return dialog.close();
      if (!ready()) return;
      if ('marketBack' in a) return back();
      if ('marketLog' in a) {
        page = page === 'log' ? 'browse' : 'log';
        notice = '';
        return render();
      }
      if (draft) return editing(a);
      if (order) return ordering(a);
      if ('marketNew' in a) {
        notice = '';
        page = 'new';
        return render();
      }
      if ('marketPreset' in a) return edit(editor.start(data.market, null, a.marketPreset));
      if ('marketOther' in a) {
        id = Number(a.marketOther);
        query = b.closest('.mk-item').dataset.product;
        stock = false;
        return back();
      }
      if (a.marketTab) {
        tab = a.marketTab;
        query = '';
        stock = false;
        return back();
      }
      if ('marketStock' in a) {
        stock = !stock;
        b.setAttribute('aria-pressed', String(stock));
        filter();
        return;
      }
      const shop = current();
      if (!shop) return;
      if ('marketEdit' in a) return edit(editor.start(data.market, shop));
      if ('marketOrder' in a) return offer(Number(a.marketOrder));
      if ('marketToggle' in a) return void send({ op: 'toggle', id, rev: shop.rev });
      if (
        'marketRemove' in a &&
        window.confirm(
          shop.name +
            ' · Удалить лавку, её товары и запросы оценки? Записи сделок и рюкзаки сохранятся.',
        )
      )
        return void send({ op: 'remove', id, rev: shop.rev });
      if ('marketValue' in a) return appraise(shop, data.bag.items[Number(a.marketValue)]);
      if ('marketAsk' in a) {
        const slot = Number(a.marketAsk);
        if (
          window.confirm(
            'Отправить мастеру название для оценки? Вещь останется в рюкзаке.\n' +
              data.bag.items[slot].name,
          )
        )
          void send({ op: 'ask', shop: id, terms: shop.terms, version: data.bag.version, slot });
      }
      if (a.marketAppraise) {
        const item = data.market.asks.find((x) => x.id === Number(a.marketAppraise));
        if (item) appraise(r.find(data.market, item.shop), item);
      }
      if (a.marketDismiss) void send({ op: 'dismiss', id: Number(a.marketDismiss) });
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
            label: 'Купцы',
            edit: () => {
              document.getElementById('panel').close();
              open();
            },
          },
        ]
      : [];
  }
  window.MarketPanel = { open, pending };
})();
