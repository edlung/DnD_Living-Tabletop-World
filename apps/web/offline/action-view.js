// Shared summary and accessible controls for the book and the owning sheet.
(() => {
  const A = window.ActionRules,
    { esc } = window.AtTable;
  const kinds = ['main', 'bonus', 'reaction'];
  const labels = ['Действие', 'Бонус', 'Реакция'];
  let active;
  const context = (s) => (s.budget.active ? 'Ваш ход' : 'Чужой ход');
  function describe(s) {
    const b = s.budget;
    return (
      'Раунд ' +
      s.round +
      ' · ' +
      (b.active ? 'Свой ход' : 'Вне хода') +
      ' · ' +
      (b.reason ||
        (b.active ? 'Действий ' + b.main + ' · Бонусных ' + b.bonus + ' · ' : '') +
          'Реакций ' +
          b.reaction)
    );
  }
  function strip(host, s, open) {
    if (!host) return;
    host.hidden = !s;
    if (!s) return;
    const b = s.budget,
      dm = host.hasAttribute('data-act-desk');
    const lead = dm ? '' : '<strong>' + context(s) + ' · Раунд ' + s.round + '</strong>';
    const html =
      lead +
      kinds
        .map((k, i) => {
          const wait = !b.active && i !== 2;
          const text = wait ? '–' : b[k];
          return `<span data-left="${wait ? 'wait' : b[k] ? 'yes' : 'no'}">${labels[i]} <b>${text}</b></span>`;
        })
        .join('') +
      '<i aria-hidden="true">›</i>' +
      (b.extra && b.active && !b.reason ? '<small>Ещё одна атака</small>' : '');
    const recent = s.grip?.last;
    const label =
      s.grip?.label ||
      (recent?.round === s.round &&
      !(['grab', 'trip'].includes(recent.key) && window.GripRules.success(recent))
        ? 'Итог · ' + window.GripView.outcome(recent)
        : '');
    const tags = [
      window.CharmView.tag(s),
      window.AreaView.tag(s),
      window.SpellView.strip(s.spells),
      label,
      window.TacticRules.summary(b),
      s.reminder,
    ]
      .filter(Boolean)
      .join(' · ');
    const content = html + (tags ? '<small data-act-tags>' + esc(tags) + '</small>' : '');
    if (host.innerHTML !== content) host.innerHTML = content;
    host.setAttribute('aria-label', 'Действия в бою · ' + describe(s) + (tags ? ' · ' + tags : ''));
    host.onclick = open;
  }
  function open(io) {
    if (active?.d.open) return;
    const d = document.createElement('dialog'),
      dm = !!io.names;
    const actors = dm ? io.names : [io.name];
    let who = io.start,
      busy = false,
      last,
      previous;
    d.className = 'act-menu';
    d.setAttribute('aria-labelledby', 'act-head');
    d.innerHTML = `<header><div><h2 id="act-head">Действия в бою</h2>
      <p data-act-offline hidden role="status">Нет связи. Дождитесь подключения и сверьте ход.</p></div>
      <button type="button" data-act-close aria-label="Закрыть">×</button></header>
    <section>${dm ? '<label>Участник<select data-act-who aria-label="Участник боя"></select></label>' : `<strong>${esc(io.name)}</strong>`}
    <p data-act-phase></p>
    <div data-act-held></div>
    <p data-act-alert role="status"></p>
    <div data-act-charms hidden></div>
    <div data-act-area hidden></div>
    <div data-act-spells hidden></div>
    <div data-act-grip></div>
    <div data-act-tactics></div>
    <div data-act-rows></div>
    <p class="act-help">Реакция вернётся в начале своего следующего хода. Атаки, приёмы и способности с указанной ценой учитываются автоматически. Кнопка «Потратить» нужна только для других действий.</p>
    </section>`;
    document.body.append(d);
    const get = (k) => d.querySelector('[data-act-' + k + ']');
    const select = get('who'),
      root = get('rows');
    const say = (text) => {
      get('alert').textContent = text;
    };
    const send = async (choice) => {
      if (busy) return;
      const s = last;
      const attack = choice.key === 'fire' && !window.TacticRules.held(s.budget)?.task;
      busy = true;
      say('Сохраняем…');
      draw();
      try {
        const err = await io.tactic(who, choice, s);
        if (!d.open || !io.read(who)) return;
        if (err) {
          say(window.TradeRules.errors[err] ?? A.errors.actSave);
          d.scrollTop = 0;
        } else if (attack) {
          d.close();
          if (dm) window.StrikeDesk.open();
          else window.StrikeSheet.prepared();
        } else {
          const txt = {
            undo: 'Расход возвращён',
            drop: 'Подготовка снята',
            fire: 'Выполнено · Реакция потрачена',
            dex: 'Спасбросок Ловкости',
          };
          say(
            window.AreaRules.command(choice) ||
              choice.key === 'areaApprove' ||
              choice.key.startsWith('charm') ||
              window.SpellRules.command(choice) ||
              window.GripRules.command(choice)
              ? ''
              : (txt[choice.key] ?? 'Учтено · ' + A.title(choice.key)),
          );
          d.scrollTop = 0;
        }
      } finally {
        busy = false;
        if (d.open) draw();
      }
    };
    const area = window.AreaView.bind(get('area'), send, dm);
    const charms = window.CharmView.bind(get('charms'), send, dm);
    const spells = window.SpellView.bind(get('spells'), send, io.spell, charms.open);
    const tactics = window.TacticView.bind(get('tactics'), send);
    const grip = window.GripView.bind(get('grip'), send, io.gripTarget);
    if (dm) {
      get('held').onclick = (e) => {
        const k = e.target.closest('[data-check-ready]')?.dataset.checkReady;
        if (k !== undefined && !busy) {
          select.value = k;
          select.onchange();
        }
      };
      select.innerHTML = actors
        .map((label, i) => `<option value="${i}">№${i + 1} · ${esc(label)}</option>`)
        .join('');
      select.value = String(who);
      select.onchange = () => {
        who = Number(select.value);
        say('');
        draw();
      };
    }
    function row(b, k, index) {
      const items = b.spent.filter((v) => A.slot(v) === k);
      const key = A.manual[index];
      const can = A.available(b, key);
      const wait = !b.active && k !== 'reaction';
      const used = items.includes(key);
      const auto = items.find((v) => v === 'attack' || v === 'opportunity');
      const strike = dm && !can && !used && !wait && auto && !window.StrikeBook.pending();
      const tags = items.map(A.title);
      if (k === 'main' && b.surge) tags.push('Всплеск действий · +1');
      if (k === 'main' && b.extra) tags.push('Есть вторая атака');
      if (!tags.length && wait) tags.push('В свой ход');
      if (!tags.length && can) tags.push('Доступно');
      if (!can && !wait && !used && !strike && items.length)
        tags.push(
          items.some((k) => window.GripRules.attacks.includes(k) || k === 'breakFree')
            ? 'Учтено при выборе приёма'
            : items.some(window.SpellRules.usesSlot)
              ? 'Ячейка учтена'
              : items.includes('attack') || items.includes('opportunity')
                ? 'Учтено при броске'
                : items.some((v) => v === 'release' || b.plans.some((p) => p.key === v))
                  ? 'Учтено в приёмах'
                  : items.some((v) => ['dash', 'cunningDash', 'disengage', 'slip'].includes(v))
                    ? 'Отмена в перемещении'
                    : 'Отмена в способностях',
        );
      const button = (attr, label, off) =>
        `<button ${attr} aria-label="${label} · ${A.names[k]}" ${off || busy ? 'disabled' : ''}>${label}</button>`;
      const spend =
        can || (!used && !strike) ? button('data-act-spend="' + key + '"', 'Потратить', !can) : '';
      const undo =
        used || strike
          ? button(
              'data-act-undo="' + (strike ? auto : key) + '"',
              strike ? (auto === 'opportunity' ? 'Вернуть реакцию' : 'Вернуть атаку') : 'Вернуть',
              false,
            )
          : '';
      return `<div class="act-row" data-act-kind="${k}" data-free="${can}">
       <div><strong>${A.names[k]}</strong>
       <b>${wait ? '–' : b[k] + ' / ' + (k === 'main' ? b.limit : 1)}</b>
       <small>${tags.join(' · ')}</small></div><div>${spend}${undo}</div></div>`;
    }
    function draw() {
      const s = io.read(who);
      if (!s) {
        if (d.open) d.close();
        return;
      }
      const b = s.budget,
        blocked = b.reason;
      if (last && !busy && JSON.stringify(last) !== JSON.stringify(s)) say('');
      last = s;
      if (select) {
        select.disabled = busy;
        const list = [];
        for (const i of s.charms.waiting)
          if (i !== who)
            list.push(
              `<button data-check-ready="${i}">Эффект · №${i + 1} · ${esc(actors[i])}</button>`,
            );
        for (const [i, option] of [...select.options].entries()) {
          const other = io.read(i)?.budget;
          if (i !== who && other && window.TacticRules.held(other))
            list.push(
              `<button data-check-ready="${i}">Подготовлено · №${i + 1} · ${esc(actors[i])}</button>`,
            );
          const label =
            '№' +
            (i + 1) +
            ' · ' +
            actors[i] +
            (other?.active ? ' · ходит' : '') +
            ' · Реакция ' +
            (other?.reaction ?? 0);
          if (option.textContent !== label) option.textContent = label;
        }
        if (get('held').innerHTML !== list.join('')) get('held').innerHTML = list.join('');
      }
      get('offline').hidden = dm || window.SheetInventory.connected();
      root.inert = !dm && !io.ready();
      charms.render(s, busy || (!dm && !io.ready()));
      area(s, busy || (!dm && !io.ready()));
      spells(s, busy || (!dm && !io.ready()));
      grip(s, busy || (!dm && !io.ready()));
      tactics(s, busy, dm || io.ready());
      get('phase').textContent =
        'Раунд ' +
        s.round +
        ' · ' +
        (dm ? (b.active ? 'Сейчас ходит' : 'Вне хода') : context(s)) +
        (blocked ? ' · ' + blocked : '');
      const html = kinds.map((k, i) => row(b, k, i)).join('');
      if (previous !== html) {
        const focused = document.activeElement?.closest('.act-row')?.dataset.actKind;
        root.innerHTML = html;
        previous = html;
        if (focused)
          root
            .querySelector(`[data-act-kind="${focused}"] button:enabled`)
            ?.focus({ preventScroll: true });
      }
    }
    root.onclick = async (e) => {
      const button = e.target.closest('button');
      if (busy || !button || button.disabled) return;
      const undo = button.dataset.actUndo;
      const key = undo || button.dataset.actSpend;
      if (
        ['attack', 'opportunity'].includes(key) &&
        !window.confirm(
          key === 'opportunity'
            ? 'Вернуть реакцию? Бросок и нанесённый урон останутся.'
            : 'Вернуть расход последней атаки? Запись броска и уже применённый урон останутся.',
        )
      )
        return;
      const s = last;
      busy = true;
      say('Сохраняем…');
      draw();
      try {
        const err = await io.edit(who, key, !!undo, s);
        say(
          err
            ? (A.errors[err] ?? window.TradeRules.errors[err] ?? A.errors.actSave)
            : (undo ? 'Возвращено · ' : 'Отмечено · ') +
                (key === 'attack' ? A.title(key) : A.names[A.slot(key)]),
        );
      } finally {
        busy = false;
        if (d.open) draw();
      }
    };
    get('close').onclick = () => d.close();
    d.onkeydown = (e) => e.stopPropagation();
    d.onclose = () => {
      if (active?.d === d) active = null;
      d.remove();
    };
    active = { d, draw };
    draw();
    d.showModal();
  }
  window.ActionView = { open, strip, describe, refresh: () => active?.d.open && active.draw() };
})();
