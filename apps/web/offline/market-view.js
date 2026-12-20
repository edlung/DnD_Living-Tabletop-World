(() => {
  const { esc } = window.AtTable,
    r = window.MarketRules,
    names = window.RoadRules.names;
  const button = (attr, label, extra = '') =>
    `<button type="button" data-market-${attr} ${extra}>${esc(label)}</button>`;
  const type = (g) => (g.kind === 'supply' ? 'Расходник' : 'Предмет');
  const prices = (g) =>
    'Купить за ' + g.buy + ' · ' + (g.sell ? 'Продать за ' + g.sell : 'Без выкупа');
  const describe = (d) =>
    'Купцы · ' +
    d.shops.filter((v) => v.open).length +
    ' из ' +
    d.shops.length +
    ' открыто · Сделки · ' +
    d.log.length;
  const receipt = (row) =>
    [
      row.merchant,
      row.op === 'buy' ? 'Покупка' : 'Продажа',
      row.name + ' × ' + row.qty,
      (row.op === 'buy' ? '−' : '+') + row.total,
    ].join(' · ');
  const title = (
    shop,
  ) => `<div class="mk-head"><span>${shop.open ? 'Открыто' : 'Закрыто'}${shop.place ? ' · ' + esc(shop.place) : ''}</span>
 <h3>${esc(shop.name)}</h3><span>У купца <b>${shop.coins}</b> · В наличии <b>${shop.goods.filter((g) => g.count).length} из ${shop.goods.length}</b></span></div>`;
  function requests(d, io) {
    if (!d.asks.length) return '';
    return `<section class="rd-secret"><h4>${io.book ? 'Просят оценить' : 'Ждём оценки мастера'}</h4>
   ${d.asks
     .map(
       (
         a,
       ) => `<div class="mk-ask"><p>${names[a.by]} · ${esc(r.find(d, a.shop).name)}<br><strong>${esc(a.name)}</strong> · ${type(a)}</p>
   <div class="rd-choices">${io.book ? button('appraise="' + a.id + '"', 'Назначить цену') : ''}${button('dismiss="' + a.id + '"', io.book ? 'Отказать' : 'Отозвать')}</div></div>`,
     )
     .join('')}</section>`;
  }
  function empty(io) {
    return `<div class="rd-box"><h3>Пока нет лавок</h3><p>${io.manage ? 'Выберите готовую лавку или составьте свой список товаров. Цены, запасы и монеты купца можно менять.' : 'Когда мастер откроет лавку, здесь появятся товары и цены.'}</p>
  ${io.manage ? button('new', 'Добавить купца', 'class="rd-main"') : ''}</div>`;
  }
  function browse(data, io, shop, hero, tab, query, stock) {
    const d = data.market;
    if (!shop) return empty(io);
    const choose =
      !io.manage && d.shops.length === 1
        ? ''
        : `<div class="mk-switch"><select aria-label="Лавка" data-market-shop>${d.shops.map((s) => `<option value="${s.id}" ${s.id === shop.id ? 'selected' : ''}>${esc(s.name)}${s.open ? '' : ' · Закрыто'}</option>`).join('')}</select>${io.manage && d.shops.length < r.shops ? button('new', '+ Купец') : ''}</div>`;
    const owner = io.book
      ? `<label>Герой<select data-market-hero>${r.ids.map((k) => `<option value="${k}" ${k === hero ? 'selected' : ''}>${names[k]}</option>`).join('')}</select></label>`
      : `<strong>${names[hero]}</strong>`;
    const controls = io.linked
      ? '<p>В окне книги видны цены, остатки и сделки. Для покупки и продажи войдите на телефоне по коду или попросите мастера провести сделку за героя.</p>'
      : `<div class="mk-wallet">${owner}<strong>Казна · ${data.purse.coins}</strong></div>
        <div class="mk-tabs">${[['buy', 'Купить'], ['sell', 'Продать'], ...(io.manage ? [['manage', 'Лавка']] : [])].map(([key, label]) => button('tab="' + key + '"', label, `aria-pressed="${key === tab}"`)).join('')}</div>`;
    return (
      requests(d, io) +
      choose +
      title(shop) +
      controls +
      (tab === 'manage'
        ? manage(shop, io)
        : `${!shop.open ? '<p class="mk-note">Лавка закрыта. Цены доступны для сравнения.</p>' : ''}
        <div class="mk-filter"><input aria-label="Поиск товара" data-market-search type="search" maxlength="100" placeholder="Поиск товара" value="${esc(query)}">
        ${tab === 'buy' ? button('stock', 'В наличии', `aria-pressed="${stock}"`) : ''}</div>
        <div class="rd-deck" data-market-list>${list(data, io, shop, tab, query, stock)}</div>`)
    );
  }
  function manage(s, io) {
    return `<div class="rd-box"><h3>Управление лавкой</h3>
     ${button('edit', 'Цены, остатки и товары', 'class="rd-main"')}
     ${button('toggle', s.open ? 'Закрыть лавку' : 'Открыть лавку')}
     <small>${io.local ? 'Записи останутся в этой партии на устройстве.' : 'После закрытия герои по-прежнему видят ассортимент и цены. Сделки недоступны.'}</small>
     ${button('remove', 'Удалить лавку…')}</div>`;
  }
  function alternative(d, shop, item, buy) {
    const options = [];
    for (const s of d.shops) {
      if (s.id === shop.id || !s.open) continue;
      const g = s.goods.find((v) => r.same(v, item));
      if (
        !g ||
        (buy ? !g.count || s.coins + g.buy > 999999 : !g.sell || s.coins < g.sell || g.count >= 999)
      )
        continue;
      options.push({ id: s.id, name: s.name, price: buy ? g.buy : g.sell });
    }
    return options.sort((a, b) => (buy ? a.price - b.price : b.price - a.price))[0];
  }
  function product(data, io, shop, row, i, buy) {
    const index = buy ? i : shop.goods.findIndex((v) => r.same(v, row)),
      g = shop.goods[index];
    const cost = buy ? g.buy : g?.sell;
    const available = shop.open && (buy ? row.count > 0 : !!cost);
    const alt = alternative(data.market, shop, row, buy);
    const blocked = buy
      ? shop.coins + cost > 999999
      : cost && (shop.coins < cost || g.count >= 999);
    const better = alt && (!available || blocked || (buy ? alt.price < cost : alt.price > cost));
    const was = g?.was ? (buy ? g.was.buy : g.was.sell) : null;
    const prev =
      was !== null && was !== cost ? `<small>Раньше · ${was || 'без выкупа'}</small>` : '';
    const buttonText = buy ? (row.count ? 'Купить' : 'Распродано') : 'Продать';
    const action = io.linked
      ? ''
      : !buy && !cost
        ? io.manage
          ? button('value="' + i + '"', 'Назначить цену')
          : shop.open && !data.market.asks.length
            ? button('ask="' + i + '"', 'Попросить оценить')
            : ''
        : button(
            'order="' + i + '"',
            shop.open ? buttonText : 'Закрыто',
            available ? 'class="rd-main"' : 'data-unavailable disabled',
          );
    return `<article class="rd-box mk-item" data-product="${esc(row.name)}">
     <div><small>${type(row)} · ${buy ? 'В наличии' : 'В рюкзаке'} · ${row.count}</small>
     <h4>${esc(row.name)}</h4></div>
     <div class="mk-price"><div><strong>${cost ? (buy ? 'Купить за ' : 'Продать за ') + cost : 'Нет цены выкупа'}</strong>${prev}
     <small>${buy ? (g.sell ? 'Выкуп · ' + g.sell : 'Без выкупа') + (g.was && g.was.sell !== g.sell ? ' · Раньше ' + (g.was.sell || 'без выкупа') : '') : g ? 'В лавке · ' + g.count + ' из 999' : 'Нет в списке купца'}</small></div>${action}</div>
     ${blocked ? '<small class="mk-note">' + (buy ? r.errors.marketOverflow : g.count >= 999 ? r.errors.marketFull : r.errors.marketTill) + '</small>' : ''}
     ${better ? button('other="' + alt.id + '"', (buy ? 'Купить за ' : 'Продать за ') + alt.price + ' · ' + alt.name + ' →', 'class="mk-better"') : ''}</article>`;
  }
  function list(data, io, shop, tab, query, stock) {
    const buy = tab === 'buy',
      items = buy ? shop.goods : data.bag.items;
    const value = query.trim().toLowerCase();
    const matches = items
      .map((v, i) => {
        if (
          v.kind === 'ability' ||
          !v.name.toLowerCase().replace(/\s+/g, ' ').includes(value.replace(/\s+/g, ' ')) ||
          ((!buy || stock) && !v.count)
        )
          return '';
        return product(data, io, shop, v, i, buy);
      })
      .join('');
    return (
      `<small>${buy ? 'Цены за штуку. Выкуп — сколько монет получите вы.' : 'Выручка поступает в общую казну. При продаже товар появится в лавке.'}</small>` +
      (matches ||
        `<p>${value || (stock && buy) ? 'Нет подходящих товаров.' : buy ? 'У купца пока нет товаров.' : 'В рюкзаке нет вещей для продажи.'}</p>`)
    );
  }
  function checkout(order, hero, stale) {
    const buy = order.c.op === 'buy',
      row = order.row;
    const price = buy ? row.buy : row.sell;
    return `<section class="rd-box mk-checkout" tabindex="-1"><small>${esc(order.name)} · ${names[hero]}</small>
    <h3>${esc(row.name)}</h3><p>${buy ? 'Покупка' : 'Продажа'} · ${price} за штуку</p>
    ${
      stale
        ? `<div class="mk-note">${esc(stale)}</div>`
        : `<label>Количество<input data-market-qty type="number" inputmode="numeric" value="${esc(order.c.qty)}" min="1" max="999"></label>
      <div class="mk-tabs">${button('minus', '−1')}${button('plus', '+1')}${button('max', 'Максимум')}</div>
      <output aria-live="polite" data-market-total></output>
      <small>Сделку видит вся команда.</small>
      <button data-market-confirm class="rd-main"></button>`
    }
    ${button('back', stale ? 'Сверить ассортимент' : 'Назад к товарам')}</section>`;
  }
  function history(d) {
    return (
      `<h3>Последние сделки · ${d.log.length}</h3><small>Покупки уменьшают общую казну, продажи её пополняют. Здесь хранится до 30 сделок.</small>` +
      (d.log
        .map(
          (
            row,
          ) => `<div class="rd-box mk-record"><small>№${row.id} · ${names[row.by]} · ${esc(row.merchant)}</small>
        <h4>${esc(row.name)}</h4><p>${row.op === 'buy' ? 'Покупка' : 'Продажа'} · ${row.qty} × ${row.unit} = <b>${row.op === 'buy' ? '−' : '+'}${row.total}</b> в казне</p></div>`,
        )
        .join('') || '<p>Сделок пока нет.</p>')
    );
  }
  function compare(d, put) {
    if (!d) return;
    for (const s of d.shops) {
      const label = 'Лавка №' + s.id;
      put(
        label,
        [s.name, s.place, s.open ? 'Открыто' : 'Закрыто', 'У купца ' + s.coins]
          .filter(Boolean)
          .join(' · '),
      );
      s.goods.forEach((g, i) =>
        put(
          label + ' · товар ' + (i + 1),
          [type(g), g.name + ' × ' + g.count, prices(g), g.was ? 'Раньше · ' + prices(g.was) : '']
            .filter(Boolean)
            .join(' · '),
        ),
      );
    }
    for (const a of d.asks) put('Оценка · ' + names[a.by], r.find(d, a.shop).name + ' · ' + a.name);
    for (const row of d.log) put('Сделка №' + row.id, names[row.by] + ' · ' + receipt(row));
  }
  window.MarketView = { button, type, browse, list, checkout, history, receipt, describe, compare };
})();
