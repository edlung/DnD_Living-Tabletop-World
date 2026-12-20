// The group sees the published find and distribution, never current bag
// contents, XP totals, old personal records or the DM's suggested drops.
(() => {
  const { esc } = window.AtTable;
  const r = window.LootRules,
    { ids, sum } = r,
    names = window.RoadRules.names;
  const join = (rows) => rows.filter(Boolean).join(' · ');
  const title = (op) =>
    ({ award: 'Награды выданы', cancel: 'Раздача отменена', empty: 'Ничего не нашли' })[op];
  const count = (d) => ids.filter((k) => d.searches[k].text).length;
  const replies = (p) => ids.filter((k) => p.answers[k].picks !== null).length;
  const list = (d) =>
    ids.filter((k) => d.searches[k].text).map((k) => names[k] + ' · ' + d.searches[k].text);
  const wants = (p, i) => ids.filter((k) => p.answers[k].picks?.includes(i));
  const header = (p) =>
    join([p.coins && 'В казну +' + p.coins, p.xp && 'Каждому +' + p.xp + ' опыта']);
  const line = (v) => v.name + ' × ' + v.count;
  const left = (p, i, shares) => p.items[i].count - sum(shares[i]);
  const item = (v) =>
    `<div class="lt-part"><small>${v.kind === 'item' ? 'Предмет' : 'Расходник'}</small><h4>${esc(v.name)} <b>× ${v.count}</b></h4></div>`;
  function receipt(o, shares) {
    const lines = [];
    for (const [j, k] of ids.entries()) {
      const bag = join(o.items.map((v, i) => shares[i][j] && line({ ...v, count: shares[i][j] })));
      if (bag) lines.push(names[k] + ' · ' + bag);
    }
    const rest = join(
      o.items.map((v, i) => left(o, i, shares) && line({ ...v, count: left(o, i, shares) })),
    );
    if (rest) lines.push('На месте · ' + rest);
    if (header(o)) lines.push(header(o));
    return lines;
  }
  const paragraphs = (rows) => rows.map((v) => `<p>${esc(v)}</p>`).join('');
  function result(row, io) {
    const { op, offer: o, shares } = row;
    const hint = io.linked
      ? 'Начисления в книге. В этом окне рюкзак, казна и опыт ведутся отдельно.'
      : io.local
        ? 'Записано на этом устройстве.'
        : 'Учтено в книге и на листах по коду.';
    return `<section class="rd-box lt-result"><small>${title(op)} · №${row.id}</small><h3>${esc(o.source)}</h3>
      ${op === 'award' ? paragraphs(receipt(o, shares)) + `<small>${hint}</small>` : '<p>Предметы, казна и опыт без изменений.</p>'}</section>`;
  }
  function history(d, io) {
    return `<h3>Последние раздачи · ${d.log.length}</h3>${d.log.map((row) => result(row, io)).join('') || '<p>Здесь будет видно, что досталось каждому герою.</p>'}`;
  }
  function searches(d) {
    const rows = list(d);
    return rows.length
      ? `<section class="rd-secret"><h4>Где ищут герои</h4>${paragraphs(rows)}</section>`
      : '';
  }
  function idle(d, io, source, road) {
    const previous = road && d.log.find((x) => x.offer.road === road && x.op !== 'cancel');
    if (previous) return result(previous, io) + '<button data-loot-another>Другие находки</button>';
    const actions = io.manage
      ? `<section class="rd-box">
      <h3>${esc(source || 'Что нашли герои?')}</h3>
      <div class="rd-choices"><button class="rd-main" data-loot-new>Своя награда</button><button data-loot-amounts>Деньги и опыт</button>
      ${io.local ? '' : '<button data-loot-draw>Случайная добыча · d6</button>'}</div>
      <small>${io.local ? 'Награды останутся у трёх героев этой партии на устройстве. Для игры с мастером войдите по коду.' : 'Сначала только вам. Проверьте вещи, монеты и опыт перед объявлением.'}</small>
      <button data-loot-empty>Ничего не нашли…</button></section>`
      : `<form class="rd-box" data-loot-search><h3>Где поищем?</h3>
      <label>Предложить команде<input name="place" maxlength="100" required value="${esc(d.searches[io.id].text)}" placeholder="Осматриваю дно лодки"></label>
      <div class="rd-choices"><button data-loot-ask class="rd-main">${d.searches[io.id].text ? 'Обновить поиск' : 'Предложить поиск'}</button>
      ${d.searches[io.id].text ? '<button type="button" data-loot-retract>Отозвать</button>' : ''}</div>
      <small>Мастер решает, что удалось найти. Сообщение видит вся команда.</small></form>`;
    return (
      searches(d) +
      ((d.log.length && !road && !source) || (road && d.log[0]?.offer.road === road)
        ? result(d.log[0], io)
        : '') +
      actions
    );
  }
  const numeric = (name, n, max, extra = '', min = 0) =>
    `<input inputmode="numeric" type="number" name="${name}" min="${min}" max="${max}" required value="${esc(n)}" ${extra}>`;
  function row(v, i) {
    return `<section class="rd-box lt-edit">
      <label>Находка ${i + 1}<input maxlength="100" name="name-${i}" required value="${esc(v.name)}" placeholder="Что нашли"></label>
      <div class="lt-params"><label>Вид<select name="kind-${i}"><option value="item">Предмет</option><option value="supply" ${v.kind === 'supply' ? 'selected' : ''}>Расходник</option></select></label>
      <label>Штук${numeric('count-' + i, v.count, 999, '', 1)}</label>
      <button type="button" data-loot-remove="${i}" aria-label="Убрать находку ${i + 1}">×</button></div></section>`;
  }
  function edit(x, io) {
    return `<form data-loot-form>
      <div class="rd-line"><h3>${io.local ? 'Новая награда' : 'За ширмой'}${x.die ? ' · d6 = ' + x.die : ''}</h3>
      <button type="button" data-loot-discard>Отмена</button></div>
      <label>За что награда<input maxlength="72" required name="source" value="${esc(x.source)}" placeholder="Например, спасение лодки"></label>
      <div class="lt-values"><label>В казну${numeric('coins', x.coins, 999999)}</label>
      <label>Опыт${numeric('xp', x.xp, 999999)}</label>
      <label>Начислить<select name="scope"><option value="each">Каждому</option><option value="split" ${x.scope === 'split' ? 'selected' : ''}>На троих</option></select></label></div>
      <small data-loot-calc></small>
      ${x.items.map(row).join('')}
      <div class="rd-choices">${x.items.length < 8 ? '<button type="button" data-loot-add>+ Предмет</button>' : ''}${!io.local && x.die ? '<button type="button" data-loot-again>Другой набор…</button>' : ''}</div>
      <small>${io.local ? 'Дальше выберите получателей.' : 'Команда увидит список и суммы. Игроки смогут попросить вещи.'} Начисления — после подтверждения раздела.</small>
      <div data-loot-review></div><button class="rd-main" data-loot-publish>${io.local ? 'К разделу' : 'Показать команде'}</button></form>`;
  }
  function offer(draft) {
    const { source, road, coins, xp, scope, items } = draft;
    return {
      source: source.trim(),
      road,
      coins,
      xp: scope === 'split' ? Math.floor(xp / ids.length) : xp,
      items: items.map((v) => ({ ...v, name: v.name.trim() })),
    };
  }
  function claimants(p, i) {
    const keys = wants(p, i);
    return keys.length
      ? `<p class="lt-wishes">${keys.length > p.offer.items[i].count ? 'На всех не хватит · ' : 'Хотят взять · '}${keys.map((k) => names[k]).join(', ')}</p>`
      : '<small>Пока без заявок</small>';
  }
  function responses(p) {
    return `<small>Ответили · ${replies(p)} из 3</small><p>${join(
      ids.map((k) => {
        const a = p.answers[k].picks;
        return names[k] + (a === null ? ' ждёт' : a.length ? ' ✓' : ' пас');
      }),
    )}</p>`;
  }
  function split(p, i, shares) {
    return `<div class="lt-trio">${ids
      .map(
        (k, j) => `<div>
      <button type="button" data-loot-give="${i}-${k}" aria-label="Всё герою · ${names[k]} · ${esc(p.offer.items[i].name)}">${names[k]}</button>
      ${numeric('share-' + i + '-' + k, shares[i][j], p.offer.items[i].count, `data-loot-n="${i}-${j}" aria-label="${names[k]} · ${esc(p.offer.items[i].name)}"`)}
      </div>`,
      )
      .join('')}</div><small data-loot-left="${i}"></small>`;
  }
  function live(p, io, shares) {
    const o = p.offer,
      mine = p.answers[io.id]?.picks,
      items = o.items.length;
    const controls = io.manage
      ? `<p>Нажмите на имя, чтобы отдать герою всю стопку. Для раздела введите количество под каждым именем.</p>
      ${io.local ? '' : '<button data-loot-match>Заполнить стопки с одной заявкой</button>'}`
      : '<p>Отметьте, что хотите взять. Можно изменить выбор. Раздел подтверждает мастер.</p>';
    return `<section class="lt-head">
      <small>${io.local ? 'На этом устройстве' : 'Команда нашла'} · №${p.id}</small>
      <h3>${esc(o.source)}</h3>${header(o) ? `<b>${header(o)}</b>` : ''}
      ${!io.local && items ? responses(p) : ''}</section>
      ${items ? controls : ''}
      ${o.items
        .map(
          (v, i) => `<section class="rd-box">${item(v)}
        ${io.local ? '' : claimants(p, i)}
        ${
          io.manage
            ? split(p, i, shares)
            : `<button data-loot-wish="${i}" aria-pressed="${!!mine?.includes(i)}">${mine?.includes(i) ? 'Хочу взять ✓ · Отозвать' : 'Хочу взять'}</button>`
        }</section>`,
        )
        .join('')}
      ${
        io.manage
          ? `<section class="rd-secret"><h4>К выдаче</h4><div data-loot-preview></div>
        <button class="rd-main" data-loot-award>Выдать награды…</button></section>
        <div class="rd-choices">${items ? '<button data-loot-reset>Сбросить раздел</button>' : ''}<button data-loot-cancel>Отменить раздачу…</button></div>`
          : `${items ? `<button data-loot-pass aria-pressed="${mine?.length === 0}">${mine?.length === 0 ? 'Я пас ✓' : 'Мне ничего не нужно'}</button>` : ''}
          <small>Пока ничего не начислено. ${io.linked ? 'Рюкзак, казна и опыт обновятся только в книге.' : 'Дождитесь решения мастера.'}</small>`
      }`;
  }
  function compare(d, put) {
    put('Поиск добычи', list(d).join(' · '));
    for (const p of [d.live, ...d.log]) {
      if (!p) continue;
      const o = p.offer;
      const info = p.answers
        ? o.items.map((v, i) => join([line(v), ...wants(p, i).map((k) => names[k])]))
        : p.shares
          ? receipt(o, p.shares)
          : [];
      put(
        'Добыча №' + p.id,
        join([o.source, title(p.op) || 'Раздел', ...info, ...(p.answers ? [header(o)] : [])]),
      );
    }
  }
  window.LootView = {
    names,
    count,
    replies,
    wants,
    searches,
    idle,
    live,
    edit,
    offer,
    history,
    compare,
    title,
    paragraphs,
    receipt,
  };
})();
