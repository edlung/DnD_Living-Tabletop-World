(() => {
  const r = window.GearRules,
    { esc } = window.AtTable,
    fx = window.EffectView,
    slots = r.slots;
  const verbs = {
    take: 'Надето',
    equip: 'Надето',
    wear: 'Износ',
    repair: 'Ремонт',
    stow: 'Снято',
    store: 'В рюкзаке',
    adjust: 'Правка',
    effect: 'Свойства',
  };
  const paths = {
    weapon: 'M6 25 25 6l1-4-5 1L3 21m2-8 10 10m-11 1-2 4 4-1 2-3',
    armor: 'M10 3q5 8 10 0l7 4-3 7-3-1 2 13H7l2-13-3 1-3-7zM8 20h14M15 8v12',
    hand: 'M15 2 26 6v8q-1 9-11 14Q5 23 4 14V6zM15 7v15M9 13h12',
    charm: 'M3 3l9 11m15-11-9 11M15 11l7 7-7 10-7-10zM15 15v7',
  };
  const icon = (k) =>
    `<svg width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
  const who = (k) => window.LighthouseHeroes[k].name;
  const num = (p) => (p.base ? 'С листа' : '№' + p.id);
  const tag = (p) => p.name + ' · ' + num(p);
  const state = (p) =>
    !p.hp
      ? 'Сломано'
      : p.hp === p.max
        ? 'Исправно'
        : p.hp * 3 <= p.max
          ? 'На грани поломки'
          : 'Изношено';
  const repairable = (a) =>
    a.pieces.filter((p) => p.hp < p.max).sort((p, q) => p.hp / p.max - q.hp / q.max);
  function receipt(v) {
    const cost = v.spent ? ' · ' + v.material + ' −' + v.spent : '';
    const swap = v.swap ? ' · Снято №' + v.swap : '';
    return (
      verbs[v.op] +
      ' · ' +
      v.name +
      (v.id > 2 ? ' №' + v.id : '') +
      ' · ' +
      (v.from !== v.to ? v.from + ' → ' : '') +
      v.to +
      '/' +
      v.max +
      (v.effect ? ' · ' + (fx.props(v.effect) || 'Без поправок') : '') +
      cost +
      swap +
      (!v.to && v.op !== 'stow' ? ' · Сломано' : '')
    );
  }
  const describe = (d) =>
    'Снаряжение · Надето ' +
    Object.values(d.people).reduce((n, a) => n + a.pieces.filter((p) => p.on).length, 0) +
    ' · Нужен ремонт ' +
    Object.values(d.people).reduce((n, a) => n + repairable(a).length, 0);
  function compare(d, put) {
    for (const [by, a] of Object.entries(d?.people ?? {})) {
      const key = who(by) + ' · снаряжение ';
      for (const p of a.pieces)
        put(
          key + '№' + p.id,
          [
            p.name,
            p.on ? slots[p.slot] : 'Запас',
            p.hp + '/' + p.max,
            p.material,
            fx.props(p.effect),
          ]
            .filter(Boolean)
            .join(' · '),
        );
      for (const v of a.log) put(key + '· запись ' + v.n, receipt(v));
    }
  }
  function meter(p) {
    const level = !p.hp ? 'zero' : p.hp * 3 <= p.max ? 'low' : p.hp === p.max ? 'ok' : 'used';
    return `<div class="ge-meter" data-level="${level}"><span>${state(p)}</span><b>${p.hp} / ${p.max}</b><progress aria-label="Прочность" max="${p.max}" value="${p.hp}"></progress></div>`;
  }
  const btn = (k, id, label, cl = '', aria = '') =>
    `<button type="button" class="${cl}" data-gear-${k}="${id}" ${aria ? 'aria-label="' + esc(aria) + '"' : ''}>${label}</button>`;
  const act = (k, p, label, cl = '') => btn(k, p.id, label, cl, label + ' · ' + tag(p));
  const band = (s, p, more = false) =>
    `<div class="ge-slot">${icon(s)}<span>${slots[s]}</span>${more ? btn('detail', p.id, esc(num(p)) + ' · Ещё', 'ge-more', 'Подробнее · ' + tag(p)) : p ? '<small>' + num(p) + '</small>' : ''}</div>`;
  const heading = (p, more = false) =>
    band(p.slot, p, more) + '<h3>' + esc(p.name) + '</h3>' + meter(p);
  function card(a, s, manage) {
    const p = r.active(a, s);
    if (!p)
      return `<button class="ge-empty" data-gear-pick="${s}">${band(s)}<span>＋ Выбрать</span></button>`;
    const repair =
      p.hp === p.max
        ? '<button type="button" disabled data-unavailable aria-label="Ремонт не нужен">Ремонт</button>'
        : act('repair', p, 'Ремонт');
    return `<section class="rd-box ge-card">${heading(p, true)}${fx.info(p, manage)}
 <div class="ge-pair">${act('wear', p, 'Износ') + repair + btn('pick', s, 'Сменить', '', 'Сменить · ' + p.name) + act('stow', p, 'Снять')}</div></section>`;
  }
  function spare(p) {
    return `<section class="rd-box ge-spare"><div><h4>${esc(p.name)}</h4><small>${num(p)} · ${slots[p.slot]}</small></div>
 ${meter(p)}${p.effect ? '<small>' + fx.props(p.effect) + '</small>' : ''}<div class="ge-pair">${!p.hp ? act('repair', p, 'Ремонт', 'rd-main') : act('equip', p, 'Надеть', 'rd-main')}${act('detail', p, 'Подробнее')}</div></section>`;
  }
  function main(a, hero, tab, io, gear) {
    const broken = a.pieces.filter((p) => !p.hp),
      off = a.pieces.filter((p) => !p.on);
    const head = `<div class="ge-owner"><img alt="" src="art/portrait-${hero}.webp"><div>
 ${io.book ? `<select aria-label="Герой" data-gear-hero>${r.ids.map((k) => `<option value="${k}" ${hero === k ? 'selected' : ''}>${esc(who(k))}${gear.people[k]?.pieces.some((p) => p.hp < p.max) ? ' · Ремонт' : ''}</option>`).join('')}</select>` : '<h3>' + esc(who(hero)) + '</h3>'}
 <small>${io.local ? 'На этом устройстве' : 'Видят только мастер и владелец'}</small></div></div>
 <nav class="ge-tabs" aria-label="Снаряжение">${[
   ['on', 'Надето'],
   ['off', 'Запас · ' + off.length],
   ['log', 'Журнал'],
 ]
   .map(([k, t]) => `<button data-gear-tab="${k}" aria-pressed="${k === tab}">${t}</button>`)
   .join('')}</nav>`;
    if (tab === 'log')
      return (
        head +
        '<h3>Журнал снаряжения</h3><small>Последние 20 действий героя.</small>' +
        (a.log
          .map(
            (v) =>
              `<section class="rd-box ge-log"><small>№${v.n} · ${slots[v.slot]}</small><strong>${esc(receipt(v))}</strong></section>`,
          )
          .join('') || '<p>Здесь будут видны замены, износ и расход при ремонте.</p>')
      );
    const next = broken[0];
    if (tab === 'off')
      return (
        head +
        '<p>Здесь хранятся снятые вещи. Износ остаётся у каждого экземпляра.</p>' +
        btn('bag', '', '＋ Выбрать из рюкзака') +
        (off.length
          ? '<div class="ge-grid">' +
            off
              .sort((l, m) => l.hp / l.max - m.hp / m.max)
              .map(spare)
              .join('') +
            '</div>'
          : '<p>Сейчас в запасе нет вещей.</p>')
      );
    return (
      head +
      fx.summary(window.GrowthStats.forGear(hero, gear)) +
      (next
        ? `<button class="ge-warning" data-gear-repair="${next.id}">Сломано · ${esc(next.name)}${broken.length > 1 ? ' и ещё ' + (broken.length - 1) : ''} · Починить ›</button>`
        : '') +
      '<div class="ge-grid">' +
      Object.keys(slots)
        .map((s) => card(a, s, io.manage))
        .join('') +
      '</div>' +
      btn('bag', '', 'Выбрать из рюкзака') +
      '<small>Износ отмечайте по решению мастера. При нуле вещь снимется и останется в запасе. Действуют только свойства надетых вещей.</small>'
    );
  }
  function detail(p, manage) {
    return (
      '<section class="rd-box">' +
      heading(p) +
      fx.info(p, manage) +
      `<p>${p.on ? 'Надето' : 'В запасе'} · Для ремонта нужна 1 ед. расходника «${esc(p.material)}» за деление.</p></section>` +
      (p.hp ? act('wear', p, 'Отметить износ') : '') +
      (p.hp < p.max ? act('repair', p, 'Ремонт', 'rd-main') : '') +
      (p.on
        ? act('stow', p, 'Снять в запас') + act('equip', p, 'Сменить место')
        : p.hp
          ? act('equip', p, 'Надеть')
          : '') +
      (p.base
        ? '<small>Штатное оружие с листа всегда остаётся у героя.</small>'
        : p.hp === p.max
          ? act('store', p, 'Вернуть в рюкзак')
          : '<small>Для возврата в рюкзак сначала нужен полный ремонт.</small>') +
      (manage ? act('adjust', p, 'Исправить прочность и материал') : '')
    );
  }
  function picker(a, items, s) {
    const worn = r.active(a, s);
    const listed = a.pieces.filter((p) => s && !p.on && p.hp && window.EffectRules.fits(p, s));
    return (
      '<h3>' +
      (s ? slots[s] : 'Вещи из рюкзака') +
      '</h3>' +
      (worn ? '<p>Сейчас · ' + esc(tag(worn)) + '. При замене вещь уйдёт в запас.</p>' : '') +
      (listed.length
        ? '<h4>Из запаса</h4>' +
          listed
            .map((p) =>
              btn(
                'equip',
                p.id,
                esc(tag(p)) +
                  ' · ' +
                  p.hp +
                  '/' +
                  p.max +
                  (p.effect ? ' · ' + fx.props(p.effect) : ''),
              ),
            )
            .join('')
        : '') +
      (s ? '<h4>Из рюкзака</h4>' : '') +
      (items
        .map((v, i) =>
          v.kind === 'item' && v.count ? btn('take', i, esc(v.name) + ' × ' + v.count) : '',
        )
        .join('') || '<p>Нет свободных вещей. Добавьте вещь в рюкзак.</p>') +
      '<small>Можно надеть одну вещь. Расходники и способности здесь не показываются.</small>'
    );
  }
  const options = (values, value) =>
    values
      .map(
        ([k, t]) => `<option value="${esc(k)}" ${k === value ? 'selected' : ''}>${esc(t)}</option>`,
      )
      .join('');
  function settings(p, items, adjust = false) {
    const mats = [
      ...new Set([
        p.material,
        'Медь',
        'Лён',
        'Сосновая смола',
        'Ремкомплект',
        ...items
          .filter((v) => v.kind === 'supply' && v.name.trim() && !/[\r\n\t]/.test(v.name))
          .map((v) => v.name.trim()),
      ]),
    ];
    return `<div class="ge-pair">${adjust ? `<label>Сейчас<input data-gear-hp type="number" inputmode="numeric" min="0" max="99" value="${p.hp}"></label>` : ''}
 <label>Прочность до<input data-gear-max type="number" inputmode="numeric" min="1" max="99" value="${p.max}"></label></div>
 <label>Расходник для ремонта<select data-gear-material>${options(
   mats.map((t) => [t, t + ' · есть ' + r.count(items, { material: t })]),
   p.material,
 )}</select></label>
 <small>Одно деление стоит одну единицу. Другие расходники появятся в списке, когда будут в рюкзаке.</small>`;
  }
  function editor(p, items, op) {
    const select = `<label>Куда надеть<select data-gear-slot>${options(
      Object.entries(slots).filter(([s]) => window.EffectRules.fits(p, s)),
      p.slot,
    )}</select></label>`;
    if (op === 'take')
      return (
        '<h3>' +
        esc(p.name) +
        '</h3>' +
        select +
        '<details><summary>Прочность и материал</summary><div class="rd-deck">' +
        settings(p, items) +
        '</div></details>'
      );
    const head = '<div class="rd-box">' + heading(p) + '</div>';
    if (op === 'effect') return window.EffectEditor.editor(p);
    if (op === 'adjust')
      return head + '<h4>Исправление без расхода материалов</h4>' + settings(p, items, true);
    if (op === 'equip') return head + select;
    if (op === 'wear' || op === 'repair') {
      const repair = op === 'repair';
      return (
        head +
        '<h3>' +
        (repair ? 'Ремонт' : 'Износ') +
        '</h3>' +
        (repair ? '<p>На одно деление · ' + esc(p.material) + ' × 1</p>' : '') +
        `<div class="ge-count"><button data-gear-minus aria-label="Уменьшить">−</button>
 <input data-gear-qty aria-label="Делений" type="number" inputmode="numeric" min="1" max="99" value="1">
 <button data-gear-plus aria-label="Увеличить">+</button>
 <button data-gear-all>Макс.</button></div>`
      );
    }
    return head;
  }
  window.GearView = {
    icon,
    state,
    tag,
    receipt,
    describe,
    compare,
    repairable,
    main,
    picker,
    detail,
    editor,
  };
})();
