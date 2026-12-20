// One menu for the two roles. Until a named move is selected nothing is spent.
(() => {
  const H = window.GripRules,
    { esc, signed } = window.AtTable;
  const button = (k, title, sub = '', disabled = false, i = '') =>
    `<button type="button" data-grip="${k}" data-figure="${i}" ${disabled ? 'disabled' : ''}>${esc(title)}${sub ? '<small>' + esc(sub) + '</small>' : ''}</button>`;
  function outcome(r) {
    const verdict = {
      grab: 'Цель схвачена',
      trip: 'Цель сбита с ног',
      letGo: 'Захват снят',
      rise: 'На ногах · −' + (r.feet ?? 0) + ' фт',
      breakFree: 'Удалось освободиться',
      push:
        r.key === 'push'
          ? 'Толчок · ' +
            window.PublicFrames.square(r.from) +
            ' → ' +
            window.PublicFrames.square(r.to)
          : '',
    };
    const success = !r.dice || H.success(r);
    return success
      ? verdict[r.key]
      : r.key === 'breakFree'
        ? 'Захват сохраняется'
        : 'Цель устояла · ' + H.names[r.key];
  }
  function result(r) {
    if (!r) return '';
    const title =
      'Последний приём · Раунд ' +
      r.round +
      ' · №' +
      (r.who + 1) +
      (r.who !== r.target ? ' → №' + (r.target + 1) : '');
    const line = outcome(r);
    const roll = !r.dice
      ? ''
      : r.auto
        ? 'Автоматический провал спасброска · Состояние цели'
        : (r.key === 'breakFree' ? 'Проверка' : 'Спасбросок') +
          ' · ' +
          H.skills[r.skill] +
          ' · ' +
          (r.adv === 1 ? 'Преимущество · ' : r.adv === -1 ? 'Помеха · ' : '') +
          'd20 · ' +
          r.dice.join(' и ') +
          (r.adv ? ' → ' + H.kept(r) : '') +
          ' ' +
          signed(r.bonus) +
          ' = ' +
          (H.kept(r) + r.bonus) +
          ' против СЛ ' +
          r.dc;
    return `<div class="grip-result" data-grip-result><small>${title}</small><strong>${line}</strong>${roll}</div>`;
  }
  function controls(g, b, left) {
    let line = '';
    if (g.by >= 0) {
      const disabled = !b.active || !b.main || !!b.reason;
      line += `<strong>В захвате у ${esc(g.source)}</strong>Скорость 0. Против других целей атаки с помехой.`;
      line += `<span>Освободиться · СЛ ${g.escape} · ${!b.active ? 'В свой ход' : disabled ? 'Нет действия' : '1 действие'}</span>`;
      line +=
        '<div class="grip-pair">' +
        ['athletics', 'acrobatics']
          .map((k) => button(k, H.skills[k], signed(g[k]), disabled))
          .join('') +
        '</div>';
    }
    if (g.down) {
      const reason = !b.active
        ? 'В свой ход'
        : !g.feet
          ? 'Скорость 0'
          : g.canRise
            ? g.feet + ' фт · Останется ' + (left - g.feet) + ' фт'
            : b.reason || 'Нужно ' + g.feet + ' фт · Есть ' + left + ' фт';
      line +=
        `<strong>Лежите · Атаки с помехой</strong>Ползком +5 фт за шаг. По вам в пределах 5 фт атакуют с преимуществом, дальше с помехой.` +
        button('rise', 'Встать', reason, !g.canRise);
    }
    if (g.holds.length) {
      line +=
        '<strong>Держите в захвате</strong>За шаг +5 фт. Следом идёт №' + (g.holds[0].i + 1) + '.';
      line += g.holds
        .map((o) => button('letGo', 'Отпустить ' + o.name, 'Без действия', false, o.i))
        .join('');
    }
    return line ? '<div class="grip-state">' + line + '</div>' : '';
  }
  function bind(host, send, initial) {
    let open = false,
      selected,
      previous,
      last;
    function draw(s, locked) {
      const g = s.grip,
        b = s.budget;
      if (!g) return;
      if (
        !b.canAttack ||
        s.who !== last?.who ||
        s.round !== last.round ||
        s.tactics.art !== last.tactics.art ||
        !g.choices.some((c) => c.i === selected)
      )
        open = false;
      if (!last && b.canAttack && g.choices.some((o) => o.i === initial)) {
        open = true;
        selected = initial;
      }
      last = s;
      const current = g.choices.find((o) => o.i === selected);
      let html;
      if (open) {
        html = `<div class="grip-choices"><label>Цель в пределах 5 фт<select data-grip-target>${g.choices.map((o) => '<option value="' + o.i + '" ' + (o === current ? 'selected' : '') + '>' + esc(o.name) + '</option>').join('')}</select></label>
        <span>Цена · 1 атака. Цель делает спасбросок Силы или Ловкости против СЛ ${g.dc}.</span>
        ${button('grab', 'Захват', current.grab ? 'Скорость цели станет 0' : 'Уже в захвате', !current.grab)}
        ${button('push', 'Толкнуть', current.why || '5 фт → ' + window.PublicFrames.square(current.to), !!current.why)}
        ${button('trip', 'Сбить с ног', current.trip ? 'Вблизи легче попасть по цели' : 'Цель уже лежит', !current.trip)}
        ${button('back', 'Назад')}</div>`;
      } else {
        html = result(g.last) + controls(g, b, s.tactics.left);
        if (b.canAttack) {
          const hint = !g.choices.length ? 'Нет доступной цели в 5 фт' : '1 атака · Выбрать цель';
          html += button('menu', 'Захват · Толчок · Сбить с ног', hint, !g.choices.length);
        }
      }
      if (previous !== html) {
        host.innerHTML = html;
        previous = html;
      }
      host.hidden = !html;
      host.inert = locked || s.tactics.occupied;
      for (const el of host.querySelectorAll('button,select')) {
        if (host.inert && !el.disabled) {
          el.disabled = true;
          el.dataset.wait = 'true';
        } else if (!host.inert && el.dataset.wait) {
          el.disabled = false;
          delete el.dataset.wait;
        }
      }
      host.closest('dialog').classList.toggle('grip-open', open);
    }
    host.onchange = (e) => {
      if (!e.target.matches('[data-grip-target]')) return;
      selected = Number(e.target.value);
      draw(last, false);
      host.querySelector('select')?.focus({ preventScroll: true });
    };
    host.onclick = (e) => {
      const el = e.target.closest('[data-grip]');
      if (!el || el.disabled || host.inert) return;
      const key = el.dataset.grip;
      if (key === 'menu' || key === 'back') {
        open = key === 'menu';
        selected = last.grip.choices[0]?.i;
        draw(last, false);
        host.closest('dialog').scrollTop = 0;
        host
          .querySelector(open ? 'select' : 'button[data-grip=menu]')
          ?.focus({ preventScroll: true });
        return;
      }
      open = false;
      if (H.attacks.includes(key)) void send({ key, target: selected });
      else if (key === 'letGo') void send({ key, target: Number(el.dataset.figure) });
      else if (key === 'rise') void send({ key });
      else void send({ key: 'breakFree', skill: key });
    };
    return draw;
  }
  function shortcut(d, f, targets, open) {
    const reachable = (t) => t.ray.level < 3 && window.SightRules.distance(t.ray.a, t.ray.b) === 5;
    if (!targets.some(reachable)) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.strikeGrip = '';
    b.textContent = 'Захват · Толчок · Сбить с ног';
    const target = () => Number(f.elements.namedItem('target').value);
    const refresh = () => {
      b.hidden = !targets.some((t) => reachable(t) && t.index === target());
    };
    const anchor = f.querySelector('[data-strike-roll]');
    anchor.after(b);
    f.addEventListener('change', refresh);
    refresh();
    b.onclick = () => {
      if (b.hidden || b.disabled) return;
      const i = target();
      d.close();
      open(i);
    };
  }
  window.GripView = { bind, outcome, result, shortcut };
})();
