(() => {
  const r = window.CraftRules,
    { esc } = window.AtTable,
    names = window.RoadRules.names;
  const types = { gather: 'Сбор', make: 'Создание', upgrade: 'Улучшение' };
  const actions = { gather: 'Собрать', make: 'Создать', upgrade: 'Улучшить' };
  const done = { gather: 'Собрано', make: 'Создано', upgrade: 'Улучшено' };
  const button = (attr, title, extra = '') =>
    `<button type="button" data-craft-${attr} ${extra}>${esc(title)}</button>`;
  const disabled = 'data-unavailable disabled';
  const name = (v) => v.name + ' × ' + v.count;
  const kind = (v) => (v.kind === 'supply' ? 'Расходник' : 'Предмет');
  const row = (v) => kind(v) + ' · ' + name(v);
  const receipt = (v) => done[v.mode] + ' · ' + name(v.out);
  const describe = (d) => 'Мастерская · Записей ' + d.cards.length + ' · Выполнено ' + d.log.length;
  function banner(d, hero) {
    const p = r.plan(d, hero);
    if (!p) return '';
    const c = r.find(d, p.id);
    return `<button type="button" class="cr-pin" data-craft-detail="${p.id}">В плане · ${esc(name({ ...c.out, count: c.out.count * p.qty }))} →</button>`;
  }
  function preview(c, bag, manage) {
    const collect = r.gather(c);
    const qty = bag ? r.count(bag, c.out) : 0;
    const heading = collect ? c.place : kind(c.out) + ' · За раз ' + c.out.count;
    const who = bag ? ' · В рюкзаке ' + qty : '';
    let label = collect ? 'Осталось · ' + c.out.count : '';
    if (!collect && bag) {
      const q = r.quote(c, bag, 1);
      label = q.error
        ? q.error === 'craftShort'
          ? 'Не хватает'
          : 'Проверьте рюкзак'
        : 'Можно получить · ' + q.max * c.out.count;
    }
    const details = c.need
      .map((it, i) => {
        const have = bag ? r.count(bag, it) : 0;
        return `<li data-short="${!!bag && have < it.count}">${r.upgrade(c) && !i ? 'Основа · ' : ''}${esc(it.name)} <b>${bag ? have + ' / ' : '× '}${it.count}</b></li>`;
      })
      .join('');
    return `<article class="rd-box cr-card">
    <div class="cr-line"><div><small>${esc(heading + who)}</small><h3>${esc(c.out.name)}</h3></div>${manage ? button('change="' + c.id + '"', 'Изменить') : ''}</div>
    ${details ? '<ul>' + details + '</ul>' : ''}
    <div class="cr-line"><strong>${c.open ? label : 'Приостановлено'}</strong>${button('detail="' + c.id + '"', collect && bag && c.open && c.out.count ? 'К сбору' : 'Подробнее', c.open && (!collect || c.out.count) ? 'class="rd-main"' : '')}</div>
  </article>`;
  }
  function list(data, mode, query, available, manage) {
    const q = r.norm(query);
    const matches = data.craft.cards.filter(
      (c) =>
        c.mode === mode &&
        (!q ||
          [c.out.name, c.place, ...c.need.map((v) => v.name)].some((t) => r.norm(t).includes(q))) &&
        (!available ||
          (data.bag
            ? r.quote(c, data.bag, 1).max > 0 && c.open
            : c.open && (!r.gather(c) || c.out.count))),
    );
    if (!matches.length)
      return (
        '<p class="cr-note">' +
        (query || available
          ? 'Нет совпадений. Измените поиск или фильтр.'
          : mode === 'gather'
            ? 'Мест сбора пока нет.'
            : 'Здесь пока нет рецептов.') +
        '</p>'
      );
    return (
      (mode !== 'gather' && data.bag
        ? '<small>Материалы · в рюкзаке / нужно за один раз</small>'
        : '') + matches.map((c) => preview(c, data.bag, manage)).join('')
    );
  }
  function browse(data, io, hero, mode, query, available) {
    const d = data.craft;
    const add = io.manage ? button('new', '+ Добавить') : '';
    if (!d.cards.length)
      return `<section class="rd-box"><h3>Сбор и ремесло</h3><p>${io.manage ? 'Откройте готовый набор или добавьте своё место сбора, рецепт или улучшение.' : 'Мастер может открыть места сбора, рецепты и улучшения. Здесь появятся доступные работы.'}</p>${add}</section>`;
    const owner = io.book
      ? `<select aria-label="Герой" data-craft-hero>${r.ids.map((k) => `<option value="${k}" ${hero === k ? 'selected' : ''}>${names[k]}</option>`).join('')}</select>`
      : `<strong>${names[hero]} · Рюкзак</strong>`;
    return `${io.linked ? '<p class="cr-note">В окне книги доступны рецепты и история. Для работы с рюкзаком войдите по коду или попросите мастера выбрать героя.</p>' : `<div class="cr-line">${owner}${add}</div>${banner(d, hero)}`}
   <div class="cr-tabs">${Object.keys(types)
     .map((k) =>
       button(
         'tab="' + k + '"',
         k === 'gather' ? 'Сбор' : actions[k],
         `aria-pressed="${k === mode}"`,
       ),
     )
     .join('')}</div>
   <div class="cr-line">
     <input type="search" data-craft-search aria-label="Поиск по названию, месту или материалу" placeholder="Поиск" maxlength="100" value="${esc(query)}">
     ${button('available', mode === 'gather' ? 'В наличии' : io.linked ? 'Открыто' : 'Могу сделать', `aria-pressed="${available}"`)}
   </div>
   <div class="rd-deck" data-craft-list>${list(data, mode, query, available, io.manage)}</div>`;
  }
  function material(d, it, base) {
    const missing = it.count - it.have;
    const paths =
      missing > 0
        ? d.cards
            .filter((c) => c.open && r.same(c.out, it) && (!r.gather(c) || c.out.count))
            .sort((a, b) => Number(r.gather(b)) - Number(r.gather(a)))
        : [];
    const goal = paths[0];
    const qty = goal
      ? r.gather(goal)
        ? Math.min(missing, goal.out.count)
        : Math.min(999, Math.ceil(missing / goal.out.count))
      : 0;
    return `<div class="cr-cost" data-short="${missing > 0}"><small>${base ? 'Основа · ' : ''}${kind(it)}</small>
       <strong>${esc(it.name)} × ${it.count}</strong>
       <span>${missing > 0 ? 'Есть ' + it.have + ' · Не хватает ' + missing : 'В рюкзаке · ' + it.have + ' → ' + (it.have - it.count)}</span>
       ${goal ? button('follow="' + goal.id + '"', actions[goal.mode] + ' × ' + qty + (r.gather(goal) ? ' · ' + goal.place : ' по рецепту') + ' →', 'data-qty="' + qty + '"') : missing > 0 ? '<small>Проверьте вид вещи. Можно обменяться или заглянуть к купцам.</small>' : ''}
     </div>`;
  }
  function calculation(data, hero, c, qty) {
    const collect = r.gather(c),
      q = r.quote(c, data.bag, qty),
      d = data.craft;
    const p = r.plan(d, hero),
      pinned = p?.id === c.id && p.qty === qty;
    const possible = Number.isInteger(qty) && qty > 0 && qty <= 999;
    const out = possible ? name({ ...c.out, count: q.made }) : c.out.name;
    const error = q.error ? window.TradeRules.errors[q.error] : '';
    return {
      max: q.max,
      html: `
    ${
      possible && !collect
        ? `<h4>Потратите${r.upgrade(c) ? ' вместе с основой' : ''}</h4>
     ${q.costs.map((it, i) => material(d, it, r.upgrade(c) && i === 0)).join('')}`
        : ''
    }
    ${
      error
        ? `<p class="cr-note" role="status">${esc(error)}${q.max ? ' Доступно · ' + q.max : ''}</p>`
        : `<div class="cr-total"><strong>Получите · ${esc(out)}</strong><span>В рюкзаке · ${q.have} → ${q.have + q.made}</span>
       ${collect ? `<span>На месте · ${c.out.count} → ${c.out.count - qty}</span>` : ''}</div>`
    }
    ${button('confirm', actions[c.mode] + (possible ? ' × ' + (collect ? qty : q.made) : ''), 'class="rd-main" ' + (error ? disabled : ''))}
    ${!collect ? button('plan', pinned ? 'Убрать из плана' : p ? 'Изменить план' : 'В план героя', possible ? '' : disabled) : ''}
    <small>${collect ? 'Запас общий. ' : ''}Результат и расход увидит команда.${collect ? '' : ' У героя один план. Материалы списываются только при выполнении.'}</small>`,
    };
  }
  function detail(data, io, c, hero, qty, stale, depth) {
    const back = button('back', depth ? '← К предыдущей работе' : '← К списку');
    if (!c || stale)
      return `<p class="cr-note">${esc(stale || r.errors.craftChanged)}</p>${c ? button('recheck', 'Сверить заново') : ''}${back}`;
    const collect = r.gather(c);
    const admin = io.manage
      ? `<div class="cr-tools">${button('edit', 'Изменить')}${button('toggle', c.open ? 'Приостановить' : 'Открыть')}${button('remove', 'Удалить…')}</div>`
      : '';
    const info = `<div class="cr-head"><small>${io.linked ? '' : names[hero] + ' · '}${types[c.mode]}${c.place ? ' · ' + esc(c.place) : ''}</small><h3>${esc(c.out.name)}</h3>
     <span>${kind(c.out)} · ${collect ? 'Осталось' : 'За раз'} ${c.out.count}${c.open ? '' : ' · Приостановлено'}</span></div>`;
    if (io.linked || !c.open)
      return info + c.need.map((v) => ' <p>' + esc(row(v)) + '</p>').join('') + admin + back;
    return (
      info +
      `<label class="cr-line">${collect ? 'Количество' : 'Сколько раз'}<input aria-label="Количество" type="number" data-craft-qty inputmode="numeric" min="1" max="999" value="${esc(qty)}"></label>
     <div class="cr-tabs">${button('minus', '−1')}${button('plus', '+1')}${button('max', 'Макс.')}</div>
     <div data-craft-total aria-live="polite" class="rd-deck"></div>` +
      back +
      admin
    );
  }
  function history(d) {
    return (
      `<h3>Журнал работ · ${d.log.length}</h3><small>До 30 последних работ всей группы.</small>` +
      (d.log
        .map(
          (
            v,
          ) => `<div class="rd-box cr-record"><small>№${v.id} · ${names[v.by]}${v.place ? ' · ' + esc(v.place) : ''}</small>
   <h4>${esc(receipt(v))}</h4>${v.need.length ? '<p>Расход · ' + esc(v.need.map(name).join(', ')) + '</p>' : ''}</div>`,
        )
        .join('') || '<p>Здесь появятся результаты сбора и изготовления.</p>')
    );
  }
  function compare(d, put) {
    if (!d) return;
    for (const c of d.cards)
      put(
        types[c.mode] + ' №' + c.id,
        [row(c.out), c.place, c.open ? 'Открыто' : 'Пауза', ...c.need.map(row)]
          .filter(Boolean)
          .join(' · '),
      );
    for (const p of d.plans)
      put('План · ' + names[p.by], r.find(d, p.id).out.name + ' · Повторов ' + p.qty);
    for (const v of d.log)
      put(
        'Работа №' + v.id,
        [names[v.by], receipt(v), v.place, ...v.need.map(row)].filter(Boolean).join(' · '),
      );
  }
  window.CraftView = {
    types,
    button,
    kind,
    receipt,
    browse,
    list,
    detail,
    calculation,
    history,
    describe,
    compare,
  };
})();
