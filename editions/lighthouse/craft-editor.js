(() => {
  const r = window.CraftRules,
    v = window.CraftView,
    { esc } = window.AtTable;
  const b = v.button;
  const blank = () => ({ name: '', kind: 'supply', count: 1 });
  const number = (x) => x === '' || Number.isFinite(x);
  const row = (it) =>
    it &&
    typeof it.name === 'string' &&
    it.name.length <= 100 &&
    ['item', 'supply'].includes(it.kind) &&
    number(it.count);
  function valid(key, d) {
    const c = d?.card;
    return (
      key === 'draft' &&
      c &&
      Number.isSafeInteger(d.id) &&
      Number.isSafeInteger(d.rev) &&
      Number.isSafeInteger(d.terms) &&
      Number.isSafeInteger(d.stock) &&
      Object.hasOwn(v.types, c.mode) &&
      typeof c.open === 'boolean' &&
      typeof c.place === 'string' &&
      c.place.length <= 80 &&
      row(c.out) &&
      Array.isArray(c.need) &&
      c.need.length <= 6 &&
      c.need.every(row) &&
      (!r.upgrade(c) || c.need.length >= 2)
    );
  }
  const store = window.TableDrafts.create(window.BookInventory ? 'bookCraft' : 'sheetCraft', valid);
  const record = (d) => store.set('draft', structuredClone(d));
  const restore = () => store.get('draft');
  const discard = () => store.delete('draft');
  function start(mode, old) {
    if (old) {
      const { id, rev, terms, ...card } = structuredClone(old);
      return { id, rev, terms, stock: card.out.count, card };
    }
    const upgrade = mode === 'upgrade',
      collect = mode === 'gather';
    const out = { name: '', kind: collect ? 'supply' : 'item', count: collect ? 6 : 1 };
    return {
      id: 0,
      rev: 0,
      terms: 0,
      stock: 0,
      card: {
        mode,
        open: true,
        place: '',
        out,
        need: collect ? [] : upgrade ? [{ ...out }, blank()] : [blank()],
      },
    };
  }
  function choose(d, io) {
    const available = r.limit - d.cards.length;
    return `<h3>Добавить в мастерскую</h3><small>Свободных записей · ${available} из ${r.limit}</small>
     ${Object.keys(v.types)
       .map((k, i) =>
         b(
           'create="' + k + '"',
           ['Место сбора', 'Рецепт создания', 'Рецепт улучшения'][i],
           available ? '' : 'disabled data-unavailable',
         ),
       )
       .join('')}
     <h3>Готовые наборы</h3><p>${io.local ? 'Записи останутся в этой партии.' : 'После подтверждения всё содержимое увидит команда.'}</p>
     ${r.kits
       .map((kit, i) => {
         const exists = kit.cards.some((c) =>
           d.cards.some((other) => r.signature(c) === r.signature(other)),
         );
         return `<div class="rd-box"><h4>${kit.name}</h4>
       <p>${kit.cards
         .filter(r.gather)
         .map((c) => c.out.name + ' × ' + c.out.count + ' · ' + c.place)
         .join('<br>')}</p>
       ${kit.cards
         .filter((c) => !r.gather(c))
         .map(
           (c) =>
             `<small>${c.out.name} × ${c.out.count} ← ${c.need.map((it) => it.name + ' × ' + it.count).join(', ')}</small>`,
         )
         .join('')}
       ${exists ? '<small>В мастерской уже есть записи из этого набора.</small>' : b('kit="' + i + '"', available < kit.cards.length ? 'Недостаточно места' : 'Открыть набор', available < kit.cards.length ? 'disabled data-unavailable' : 'class="rd-main"')}</div>`;
       })
       .join('')}
     ${b('back', 'Назад')}`;
  }
  function options(data) {
    const list = [];
    for (const row of [...data.craft.cards.map((c) => c.out), ...data.bag.items]) {
      if (row.kind !== 'ability' && !list.some((x) => r.same(x, row))) list.push(row);
    }
    return list;
  }
  function line(row, i, d, choices) {
    const c = d.card,
      up = r.upgrade(c),
      collect = r.gather(c);
    const out = i === 'out',
      base = up && i === 0,
      fixed = base || (up && out);
    const label = base
      ? 'Основа · 1 предмет'
      : out
        ? collect
          ? 'Ресурс'
          : 'Результат'
        : 'Материал ' + (up ? i : i + 1);
    const available = choices
      .map((x, index) =>
        fixed && x.kind !== 'item'
          ? ''
          : `<option value="${index}">${esc(x.name)} · ${v.kind(x)}</option>`,
      )
      .join('');
    return `<section class="rd-box cr-edit">
    <div class="cr-line"><h4>${label}</h4>${!out && !base && c.need.length > (up ? 2 : 1) ? b('erase="' + i + '"', 'Убрать') : ''}</div>
    ${available ? `<select data-craft-copy="${i}" aria-label="${label} из списка"><option value="">Из рюкзака или списка…</option>${available}</select>` : ''}
    <label>Название<input name="name-${i}" required maxlength="100" value="${esc(row.name)}"></label>
    ${
      fixed
        ? ''
        : `<div class="cr-pair"><label>Вид<select name="kind-${i}"><option value="supply">Расходник</option><option value="item" ${row.kind === 'item' ? 'selected' : ''}>Предмет</option></select></label>
      <label>${collect ? 'Остаток' : out ? 'За раз' : 'Расход'}<input name="count-${i}" required type="number" min="${collect ? 0 : 1}" max="999" inputmode="numeric" value="${esc(row.count)}"></label></div>`
    }
    </section>`;
  }
  function form(d, io, choices) {
    const c = d.card,
      collect = r.gather(c);
    return `<form data-craft-form>
    <div class="cr-line"><h3>${v.types[c.mode]}</h3>${b('discard', 'Отменить')}</div>
    <p>${collect ? 'Запас на месте общий. Для пополнения измените остаток.' : r.upgrade(c) ? 'Одна основа и указанные материалы превратятся в один новый предмет. Дайте ему другое название.' : 'Укажите выход за один раз и расход каждого материала. Название и вид должны совпадать с вещью в рюкзаке.'}</p>
    <label>${collect ? 'Место сбора' : 'Примечание · необязательно'}<input name="place" maxlength="80" ${collect ? 'required' : ''} value="${esc(c.place)}"></label>
    <label>Доступность<select name="open"><option value="yes">Открыто</option><option value="no" ${c.open ? '' : 'selected'}>На паузе</option></select></label>
    ${line(c.out, 'out', d, choices)}
    ${c.need.map((x, i) => line(x, i, d, choices)).join('')}
    ${!collect && c.need.length < 6 ? b('add', '+ Материал') : ''}
    <small>${io.local ? 'Только в этой партии на устройстве.' : 'Все поля будут видны команде, даже на паузе. При выборе из рюкзака копируются только название и вид.'}</small>
    <div data-craft-review role="status"></div>
    <button class="rd-main" data-craft-save>${io.local ? 'Сохранить' : d.id ? 'Опубликовать изменения' : 'Показать команде'}</button>
   </form>`;
  }
  const target = (d, key) => (key === 'out' ? d.card.out : d.card.need[key]);
  function read(d, form) {
    for (const field of form.elements) {
      if (!field.name) continue;
      const [name, key] = field.name.split('-'),
        to = key === undefined ? d.card : target(d, key);
      to[name] =
        name === 'open'
          ? field.value === 'yes'
          : field.type === 'number' && field.value !== ''
            ? Number(field.value)
            : field.value;
    }
    record(d);
  }
  function command(d) {
    const { id, rev, card } = structuredClone(d);
    card.place = card.place.trim();
    for (const it of [card.out, ...card.need]) it.name = it.name.trim();
    return { type: 'craft', op: 'save', id, rev, card };
  }
  function sync(d, data) {
    const live = r.find(data, d.id);
    if (!live || live.terms !== d.terms || !r.gather(live) || d.card.out.count === '') return null;
    const n = structuredClone(d);
    n.card.out.count += live.out.count - d.stock;
    if (n.card.out.count < 0 || n.card.out.count > 999) return null;
    n.stock = live.out.count;
    n.rev = live.rev;
    return n;
  }
  function review(d, data) {
    if (d.id && d.rev !== r.find(data, d.id)?.rev) {
      return sync(d, data)
        ? 'Часть запаса уже собрали. ' + b('sync', 'Учесть новый остаток')
        : 'Запись изменилась. Проверьте запас или отмените правку и откройте запись заново.';
    }
    if (!d.id && data.cards.length >= r.limit) return r.errors.craftLimit;
    const c = command(d),
      v = c.card;
    if (r.gather(v) && !v.place) return 'Укажите место сбора.';
    if (!v.out.name || v.need.some((x) => !x.name)) return 'Заполните названия всех вещей.';
    if (v.need.some((x) => r.same(x, v.out)))
      return 'Результат должен отличаться от основы и материалов.';
    if (!r.command(c, true)) return r.errors.craftInput;
    if (data.cards.some((x) => x.id !== d.id && r.signature(x) === r.signature(v)))
      return r.errors.craftDuplicate;
    return '';
  }
  window.CraftEditor = {
    choose,
    start,
    form,
    read,
    record,
    restore,
    discard,
    blank,
    target,
    options,
    review,
    command,
    sync,
  };
})();
