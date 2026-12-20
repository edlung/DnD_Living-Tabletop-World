// These generic starting inventories are available in independent files too.
// No campaign location, character, rumour or bag entry is pre-published.
(() => {
  const r = window.MarketRules,
    v = window.MarketView,
    { esc } = window.AtTable;
  const preset = (name, place, coins, rows) => ({
    name,
    place,
    coins,
    open: true,
    goods: rows.map(([name, count, buy, sell, kind = 'supply']) => ({
      name,
      count,
      buy,
      sell,
      kind,
    })),
  });
  const presets = [
    preset('Лавка на пристани', 'У причала', 100, [
      ['Сигнальный огонь', 3, 7, 4],
      ['Свеча', 8, 2, 1],
      ['Верёвка', 2, 10, 5, 'item'],
      ['Сухой паёк', 6, 4, 2],
    ]),
    preset('Походная лавка', 'У тракта', 70, [
      ['Сухой паёк', 9, 3, 1],
      ['Вода', 12, 2, 1],
      ['Перевязочный набор', 4, 8, 4],
      ['Верёвка', 1, 12, 6, 'item'],
    ]),
    preset('Мастерская фонарщика', 'На площади', 150, [
      ['Свеча', 12, 1, 0],
      ['Масло для фонаря', 5, 5, 3],
      ['Сигнальный огонь', 1, 9, 5],
      ['Фонарь', 2, 18, 9, 'item'],
    ]),
  ];
  const row = (item) => ({
    name: item?.name ?? '',
    kind: item?.kind ?? 'item',
    count: item ? 0 : 1,
    buy: 2,
    sell: 1,
  });
  const base = (shop) => ({
    name: shop.name,
    place: shop.place,
    open: shop.open,
    coins: shop.coins,
    goods: shop.goods.map(({ name, kind, count, buy, sell }) => ({ name, kind, count, buy, sell })),
  });
  const number = (x) => x === '' || Number.isFinite(x);
  const text = (x, n) => typeof x === 'string' && x.length <= n;
  function valid(k, d) {
    const s = d?.shop;
    return (
      k === 'shop' &&
      Number.isSafeInteger(d?.rev) &&
      Number.isSafeInteger(d.id) &&
      (d.id === 0
        ? d.before === null
        : r.valid({ ...r.fresh(), seq: d.rev, shops: [d.before] }) && d.before.id === d.id) &&
      text(s?.name, 60) &&
      text(s.place, 60) &&
      typeof s.open === 'boolean' &&
      number(s.coins) &&
      Array.isArray(s.goods) &&
      s.goods.length <= r.limit &&
      s.goods.every(
        (g) =>
          text(g?.name, 100) &&
          ['supply', 'item'].includes(g.kind) &&
          [g.count, g.buy, g.sell].every(number),
      )
    );
  }
  const store = window.TableDrafts.create(
    window.BookInventory ? 'bookMarket' : 'sheetMarket',
    valid,
  );
  const record = (d) => store.set('shop', structuredClone(d));
  const restore = () => store.get('shop');
  const discard = () => store.delete('shop');
  function choose() {
    return `<h3>Новая лавка</h3><p>Выберите заготовку или заполните свою. До сохранения изменения видны только вам.</p>
      ${v.button('preset="custom"', 'Своя лавка', 'class="rd-main"')}
      ${presets.map((s, i) => `<section class="rd-box"><h4>${s.name}</h4><p>${s.goods.map((g) => g.name).join(' · ')}</p>${v.button('preset="' + i + '"', 'Подготовить · ' + s.coins + ' монет')}</section>`).join('')}
      ${v.button('back', 'Назад')}`;
  }
  function start(d, shop, choice) {
    const before = shop ? structuredClone(shop) : null;
    return {
      id: shop?.id ?? 0,
      rev: shop?.rev ?? d.seq,
      before,
      shop: shop
        ? base(shop)
        : choice === 'custom'
          ? { name: '', place: '', coins: 100, open: true, goods: [row()] }
          : structuredClone(presets[choice]),
    };
  }
  function add(d, item) {
    const found = item ? d.shop.goods.findIndex((g) => r.same(g, item)) : -1;
    if (found >= 0) return found;
    if (d.shop.goods.length >= r.limit) return -1;
    d.shop.goods.push(row(item));
    return d.shop.goods.length - 1;
  }
  const num = (key, value, max = 999999, min = 0) =>
    `<input name="${key}" inputmode="numeric" type="number" min="${min}" max="${max}" required value="${esc(value)}">`;
  function goods(g, i) {
    return `<section class="rd-box mk-line">
      <div class="mk-name"><label>Товар ${i + 1}<input name="name-${i}" maxlength="100" required value="${esc(g.name)}" placeholder="Название"></label>
      <label>Вид<select name="kind-${i}"><option value="item">Предмет</option><option value="supply" ${g.kind === 'supply' ? 'selected' : ''}>Расходник</option></select></label>
      ${v.button('erase="' + i + '"', '×', `aria-label="Убрать товар ${i + 1}"`)}</div>
      <div class="mk-numbers"><label>Остаток${num('count-' + i, g.count, 999)}</label><label>Покупка${num('buy-' + i, g.buy, 999999, 1)}</label>
      <label>Выкуп${num('sell-' + i, g.sell)}</label></div>
    </section>`;
  }
  function form(d, io, bag) {
    const s = d.shop;
    const options = bag.items
      .map((g, i) =>
        g.kind !== 'ability' && g.count
          ? `<option value="${i}">${esc(g.name)} · ${v.type(g)}</option>`
          : '',
      )
      .join('');
    return `<form data-market-form>
      <div class="rd-line"><h3>${d.id ? 'Изменить лавку' : 'Новая лавка'}</h3>${v.button('discard', 'Отменить')}</div>
      <label>Купец или лавка<input name="name" value="${esc(s.name)}" maxlength="60" required></label>
      <label>Где найти · необязательно<input name="place" value="${esc(s.place)}" maxlength="60"></label>
      <div class="mk-half"><label>Монет у купца${num('coins', s.coins)}</label>
      <label>Торговля<select name="open"><option value="yes">Открыта</option><option value="no" ${s.open ? '' : 'selected'}>Закрыта</option></select></label></div>
      <div class="rd-secret"><p><b>Покупка</b> — сколько герой платит за штуку. <b>Выкуп</b> — сколько получит при продаже. Ноль отключает выкуп.</p>
      <small>${io.local ? 'Лавка хранится у этой партии на устройстве.' : 'После публикации все поля видны команде, в том числе у закрытой лавки.'} Название из рюкзака копируется без передачи самой вещи.</small></div>
      ${s.goods.map(goods).join('')}
      ${
        s.goods.length < r.limit
          ? `${v.button('add', '+ Товар')}
      ${options ? `<div class="mk-switch"><label>Из рюкзака<select data-market-copy>${options}</select></label>${v.button('copy-button', 'Для выкупа')}</div>` : ''}`
          : '<p>В лавке до 16 товаров.</p>'
      }
      <div data-market-review></div>
      <button class="rd-main" data-market-save>${io.local ? 'Сохранить лавку' : d.id ? 'Опубликовать изменения' : 'Показать команде'}</button>
    </form>`;
  }
  function read(d, form) {
    for (const field of form.elements) {
      if (!field.name) continue;
      const [key, i] = field.name.split('-');
      const dest = i === undefined ? d.shop : d.shop.goods[i];
      dest[key] =
        key === 'open'
          ? field.value === 'yes'
          : field.type === 'number' && field.value !== ''
            ? Number(field.value)
            : field.value;
    }
    record(d);
  }
  function command(d) {
    const { id, rev, shop: s } = d;
    return {
      type: 'market',
      op: 'save',
      id,
      rev,
      shop: {
        ...s,
        name: s.name.trim(),
        place: s.place.trim(),
        goods: s.goods.map((g) => ({ ...g, name: g.name.trim() })),
      },
    };
  }
  // While the editor was open other heroes may have traded. Carry those
  // deltas into the draft only if nobody changed the shop's terms.
  function rebase(d, data) {
    const next = structuredClone(d);
    if (!d.id) {
      if (data.shops.length >= r.shops) return null;
      next.rev = data.seq;
      return next;
    }
    const current = r.find(data, d.id);
    if (!current || current.terms !== d.before.terms) return null;
    for (const [i, g] of current.goods.entries()) {
      const delta = g.count - d.before.goods[i].count;
      if (!delta) continue;
      const row = next.shop.goods.find((v) => r.same(v, g));
      if (!row || row.count === '' || row.count + delta < 0 || row.count + delta > 999) return null;
      row.count += delta;
    }
    if (next.shop.coins === '') return null;
    next.shop.coins += current.coins - d.before.coins;
    if (next.shop.coins < 0 || next.shop.coins > 999999) return null;
    next.before = structuredClone(current);
    next.rev = current.rev;
    return next;
  }
  function review(d, data) {
    const c = command(d),
      s = c.shop;
    if (d.rev !== (d.id ? r.find(data, d.id)?.rev : data.seq))
      return rebase(d, data)
        ? 'Есть новые записи. Обновите остатки и проверьте изменения.' +
            v.button('sync', 'Учесть новые записи')
        : 'Лавка изменилась. Не удалось совместить изменения. Отмените черновик и откройте лавку заново.';
    if (!s.name) return 'Введите название лавки.';
    if (data.shops.some((v) => v.id !== d.id && v.name.toLowerCase() === s.name.toLowerCase()))
      return r.errors.marketName;
    const bad = s.goods.findIndex(
      (g) => !g.name || !g.buy || g.sell > g.buy || g.sell === '' || g.count === '',
    );
    if (bad >= 0)
      return (
        'Товар ' +
        (bad + 1) +
        ' · Проверьте название и цены. Покупка от 1 монеты, выкуп от 0 до цены покупки.'
      );
    return r.command(c, true) ? '' : r.errors.marketInput;
  }
  window.MarketEditor = {
    record,
    restore,
    discard,
    choose,
    start,
    add,
    form,
    read,
    command,
    rebase,
    review,
  };
})();
