// Only the five choices have dedicated rules. Keep the manual counters
// available below them for table rulings and other abilities.
(() => {
  const A = window.ActionRules,
    T = window.TacticRules;
  const { esc, signed } = window.AtTable;
  const name = {
    dash: 'Рывок',
    disengage: 'Отход',
    dodge: 'Уклонение',
    help: 'Помощь',
    ready: 'Подготовить',
  };
  const button = (key, label, off = false, sub = '') =>
    `<button type="button" data-tactic="${key}" ${off ? 'disabled' : ''}>${label}${sub ? '<small>' + sub + '</small>' : ''}</button>`;
  const menu = (key, label, options) =>
    `<label>${label}<select data-tactic-${key}>${options.map((o) => `<option value="${o.id}">${esc(o.name)}</option>`).join('')}</select></label>`;
  const input = (key, label, example) =>
    `<label>${label}<input data-tactic-${key} required maxlength="100" pattern=".*\\S.*" placeholder="${example}"></label>`;
  function form(t, mode, custom) {
    const help = mode === 'help';
    const list = t.choices
      .filter((x) => !help || x.ft <= 5)
      .map((x) => ({ id: x.index, name: x.name + ' · ' + x.ft + ' фт' }));
    return `<form class="tac-form">
    <b>${help ? 'Помощь · Действие' : 'Подготовка · Действие'}</b>
    ${help ? '' : menu('type', 'Что выполнить', [...(list.length && t.arms.length ? [{ id: 'attack', name: 'Атака' }] : []), { id: 'other', name: 'Другое действие' }])}
    ${custom ? input('task', 'Действие', 'Закрыть дверь') : menu('target', help ? 'Кого отвлечь в пределах 5 фт' : 'Цель', list)}
    ${help ? '' : (custom ? '' : menu('weapon', 'Оружие', t.arms)) + input('trigger', 'Когда выполнить', 'Когда враг подойдёт к мосту')}
    <small>${help ? 'Первая атака союзника по этой цели получит преимущество до вашего следующего хода.' : 'Реакция спишется при выполнении в чужой ход. Условие проверяете вы.'}</small>
    <div><button type="submit" data-tactic-confirm>${help ? 'Помочь' : 'Подготовить'}</button>${button('back', 'Назад')}</div>
   </form>`;
  }
  function cards(s) {
    const t = s.tactics,
      b = s.budget;
    const target = (i) => esc(t.choices.find((x) => x.index === i)?.name ?? '№' + (i + 1));
    return b.plans
      .map((p) => {
        const k = p.key;
        let info,
          next = '';
        if (k === 'dodge') {
          info = b.dodging
            ? 'Помеха атакующим · Преимущество на спасброски Ловкости'
            : 'Уклонение не действует. Проверьте скорость и состояние.';
          if (p.save) {
            const { first, second, bonus } = p.save;
            const high = Math.max(first, second);
            info += `<strong data-tactic-result>${first} и ${second} → ${high}${bonus === null ? ' · Добавьте бонус цели' : ' ' + signed(bonus) + ' = ' + (high + bonus)}</strong>`;
          }
          if (b.dodging)
            next = button('dex', 'Спасбросок Ловкости', t.occupied, '2d20 · Выбрать больший');
        } else if (k === 'help')
          info =
            target(p.target) +
            (p.used ? ' · Преимущество учтено' : ' · Преимущество на первую атаку союзника');
        else if (k === 'ready') {
          info =
            (p.task ? esc(p.task) : target(p.target) + ' · ' + esc(t.note || 'Проверьте оружие')) +
            '<strong>Условие · ' +
            esc(p.trigger) +
            '</strong>';
          if (p.status === 'held') {
            if (t.reason) info += '<span>' + esc(t.reason) + '</span>';
            if (!b.active)
              next =
                button(
                  'fire',
                  p.task ? 'Выполнить' : 'Бросить атаку',
                  t.occupied || !!t.reason,
                  'Когда условие выполнено · Реакция',
                ) + button('drop', 'Снять подготовку', t.occupied);
          } else
            info +=
              p.status === 'done'
                ? p.task
                  ? 'Выполнено · Реакция потрачена'
                  : 'Бросок сделан · Реакция потрачена'
                : 'Подготовка снята';
        } else if (b.active)
          info = p.ft
            ? '+' + p.ft + ' фт · Осталось ' + t.left + ' фт'
            : 'До конца хода без провоцированных атак';
        else return '';
        const undo = t.undo.includes(k)
          ? `<button type="button" data-tactic-undo="${k}" ${t.occupied ? 'disabled' : ''}>Отменить</button>`
          : '';
        return `<div class="tac-card" data-tactic-card="${k}"><div><b>${A.title(k)}</b>${undo}</div><div class="tac-info">${info}</div>${next}</div>`;
      })
      .join('');
  }
  function choices(s) {
    const b = s.budget,
      t = s.tactics;
    if (
      !b.active ||
      b.reason ||
      ((b.plans.length || s.grip?.last) && !Object.values(t.costs).some(Boolean))
    )
      return '';
    const hint = {
      dash: '+' + t.speed + ' фт',
      disengage: 'Без провокации',
      dodge: 'Помеха атакующим',
      help: 'Враг рядом',
      ready: 'По условию · Реакция позже',
    };
    const none = {
      dash: !t.speed
        ? 'Нет скорости'
        : b.spent.some((k) => ['dash', 'cunningDash'].includes(k))
          ? 'Уже учтён'
          : 'Нет действия',
      disengage: b.safe ? 'Уже действует' : !t.speed ? 'Нет скорости' : 'Нет действия',
      dodge: !t.speed ? 'Нет скорости' : 'Нет действия',
      help: !b.main ? 'Нет действия' : 'Нет врага в 5 фт',
      ready: b.reaction ? 'Нет действия' : 'Нет реакции',
    };
    return (
      '<div class="tac-list">' +
      T.choices
        .map((k) => {
          const cost = t.costs[k],
            price = cost ? (A.slot(cost) === 'bonus' ? 'Бонусное' : 'Действие') : '';
          return button(
            k,
            name[k],
            t.occupied || !cost,
            cost ? price + ' · ' + hint[k] : b.spent.includes(k) ? 'Учтено' : none[k],
          );
        })
        .join('') +
      '</div>'
    );
  }
  function bind(host, send) {
    let mode = null,
      custom = false,
      prior,
      last,
      locked = false;
    const field = (k) => host.querySelector('[data-tactic-' + k + ']');
    function draw(s, busy, online) {
      if (!s?.tactics) return;
      if (
        last &&
        (last.who !== s.who ||
          last.turn !== s.turn ||
          last.round !== s.round ||
          last.tactics.art !== s.tactics.art ||
          !s.tactics.costs[mode])
      )
        mode = null;
      const old = field('trigger')?.value,
        task = field('task')?.value;
      const draft = mode && s.who === last?.who && s.round === last?.round;
      const chosen = field('target')?.value,
        arm = field('weapon')?.value;
      last = s;
      const t = s.tactics;
      if (mode === 'ready' && (!t.choices.length || !t.arms.length)) custom = true;
      locked = busy || !online;
      const html =
        (t.occupied ? '<p>Завершите текущую атаку или движение.</p>' : '') +
        (mode ? form(t, mode, custom) : cards(s) + choices(s));
      if (prior !== html) {
        host.innerHTML = html;
        prior = html;
        if (draft) {
          if (field('type')) field('type').value = custom ? 'other' : 'attack';
          if (old && field('trigger')) field('trigger').value = old;
          if (task && field('task')) field('task').value = task;
          for (const [key, value] of [
            ['target', chosen],
            ['weapon', arm],
          ]) {
            const el = field(key);
            if (value && el) el.value = value;
          }
        }
      }
      host.hidden = !html;
      host.inert = locked;
      host.setAttribute('aria-busy', String(busy));
      if (field('confirm')) field('confirm').disabled = locked || t.occupied;
    }
    host.onchange = (e) => {
      if (e.target === field('type')) {
        custom = e.target.value === 'other';
        draw(last, false, true);
      }
    };
    host.onsubmit = (e) => {
      e.preventDefault();
      if (locked || !mode) return;
      const v = (k) => field(k)?.value.trim();
      const choice =
        mode === 'help'
          ? { key: mode, target: Number(v('target')) }
          : {
              key: mode,
              trigger: v('trigger'),
              ...(custom
                ? { task: v('task') }
                : { weapon: Number(v('weapon')), target: Number(v('target')) }),
            };
      if (!T.command(choice)) {
        const bad = custom && !choice.task ? field('task') : field('trigger');
        if (bad) {
          bad.setCustomValidity('Кратко опишите условие и действие без служебных символов.');
          bad.oninput = () => bad.setCustomValidity('');
          bad.reportValidity();
        }
        return;
      }
      void send(choice);
    };
    host.onclick = (e) => {
      const el = e.target.closest('button');
      if (!el || locked || el.disabled || el.type === 'submit') return;
      const { tactic: key, tacticUndo: item } = el.dataset;
      if (key === 'help' || key === 'ready' || key === 'back') {
        mode = key === 'back' ? null : key;
        custom = false;
        draw(last, false, true);
        if (mode) host.querySelector('form').scrollIntoView({ block: 'nearest' });
        return;
      }
      if (
        key === 'drop' &&
        !window.confirm('Снять подготовку? Действие останется потраченным, реакция сохранится.')
      )
        return;
      void send(item ? { key: 'undo', item } : { key });
    };
    return draw;
  }
  window.TacticView = { bind };
})();
