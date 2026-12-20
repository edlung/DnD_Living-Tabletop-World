// Live effect cards are distinct from the DM's private round reminders.
(() => {
  const P = window.PulseView,
    R = window.CharmRules,
    S = window.SpellRules,
    { esc } = window.AtTable;
  const who = (v, i) => '№' + (i + 1) + ' ' + v.names[i];
  const price = {
    mark: 'Уже разыграно · без расхода',
    spellMain: 'Действие',
    spellBonus: 'Бонусное действие',
  };
  const span = (n) => R.duration(n);
  const title = (v, t) => who(v, t.to) + ' · ' + t.name;
  const label = (t) => P.label(t) + ' · ' + span(t.left);
  const tag = (s) => {
    const v = s.charms;
    if (!v) return '';
    const mine = v.rows.filter((t) => t.to === s.who);
    return [
      v.waiting?.length
        ? 'Предложения об эффектах · ' + v.waiting.map((i) => '№' + (i + 1)).join(', ')
        : v.ask
          ? v.message
          : '',
      P.tag(v, s.round),
      ...(!mine.length && v.log[0]?.why === 'lost' ? [v.log[0].reason] : []),
      ...mine
        .slice(0, 2)
        .map(
          (t) =>
            t.name +
            ' · ' +
            (t.pulse ? P.short(t.pulse) : R.title(t.kind)) +
            ' · ' +
            t.left +
            ' р.',
        ),
      mine.length > 2 ? 'Ещё эффектов · ' + (mine.length - 2) : '',
    ]
      .filter(Boolean)
      .join(' · ');
  };
  const kinds = Object.keys(R.kinds)
    .map((k) => `<option value="${k}">${R.title(k)}</option>`)
    .join('');
  function entry(s, dm) {
    const targets = s.charms.names
      .map((_, i) =>
        dm || s.spells || s.who === i
          ? `<option value="${i}">${esc(who(s.charms, i))}</option>`
          : '',
      )
      .join('');
    const costs = s.spells ? ['spellMain', 'spellBonus', 'mark'] : ['mark'];
    return `<details class="charms">
     <summary data-charm-title></summary>
     <div class="charm-body">
       <p data-charm-notice role="status"></p>
       <div data-charm-request></div>
       <div data-charm-events aria-live="polite"></div>
       <div data-charm-list></div>
       <button type="button" data-charm-add>Добавить эффект</button>
       <div data-charm-form hidden>
       <div class="charm-pair">
        <label>Цель<select data-charm-to>${targets}</select></label>
        <label>Раунды<input type="number" inputmode="numeric" min="1" max="600" step="1" data-charm-span value="10"></label>
       </div>
       <label>Название<input data-charm-name maxlength="40" autocomplete="off" placeholder="Например, Щит гавани"></label>
       ${P.editor()}
       <label>Влияние на цель<select data-charm-kind>${kinds}</select></label>
       <label>Применение<select data-charm-price>${costs.map((k) => `<option value="${k}">${price[k]}</option>`).join('')}</select></label>
       <div data-charm-magic>
         <label>Ячейка<select data-charm-circle></select></label>
         <label class="charm-check"><input data-charm-focus type="checkbox">Нужна концентрация Аси</label>
         <label class="charm-check"><input data-charm-replace type="checkbox"><span></span></label>
       </div>
       <div data-charm-preview aria-live="polite"></div>
       <div data-charm-reason role="status"></div>
       <div class="charm-line"><button type="button" data-charm-apply></button><button type="button" data-charm-back>Отмена</button></div>
       </div>
       <div data-charm-log></div>
       <small>На ходу Аси в новом раунде срок уменьшается на 6 с. Повторение срабатывает в выбранной фазе хода цели. Одинаковые поправки не складываются. Повтор на той же цели обновит одноимённый эффект.</small>
     </div></details>`;
  }
  function bind(root, send, dm) {
    let s,
      busy,
      former,
      opened = false,
      confirm;
    let linked = false,
      edited = false;
    const get = (k) => root.querySelector('[data-charm-' + k + ']');
    const panel = () => root.querySelector('details');
    // Preserve a touch target across polls, including the keep/remove confirmation.
    const rendered = new WeakMap();
    const show = (k, html) => {
      const e = get(k);
      if (rendered.get(e) === html) return;
      rendered.set(e, html);
      e.innerHTML = html;
      e.hidden = !html;
    };
    const setOpen = (on) => {
      opened = on;
      confirm = null;
      if (on) panel().open = true;
    };
    function initial(preset) {
      edited = false;
      P.reset(root, s.area?.dc);
      linked = preset?.key === 'mark' && !!preset?.rounds;
      get('to').value = String(s.who);
      get('name').value = preset?.name ?? '';
      get('kind').value = 'ward';
      get('span').value = String(preset?.rounds || 10);
      get('price').value =
        preset?.key ?? (s.spells && !S.reason(s.budget, 'spellMain') ? 'spellMain' : 'mark');
      get('circle').value = String(
        preset?.circle ?? s.spells?.slots.find((r) => r.left)?.circle ?? 1,
      );
      get('focus').checked = !!preset?.rounds;
      get('replace').checked = false;
    }
    function open(preset) {
      if (!s || s.charms.ask) return;
      initial(preset);
      setOpen(true);
      draw();
      get('form').scrollIntoView({ block: 'start' });
    }
    function build() {
      root.innerHTML = entry(s, dm);
      get('circle').innerHTML = (s.spells?.slots ?? [])
        .map((r) => `<option value="${r.circle}"></option>`)
        .join('');
      initial();
      root.oninput = (e) => {
        if (e.target === get('kind')) edited = true;
        if (e.target.matches('[data-pulse-op]') && !edited)
          get('kind').value = e.target.value ? 'note' : 'ward';
        if (e.target !== get('replace')) get('replace').checked = false;
        draw();
      };
      // A numeric field also sends change on blur. Rebuilding the button
      // during that event cancels the first tap in WebKit.
      root.onchange = (e) => {
        if (e.target.tagName === 'SELECT') draw();
      };
      root.onclick = (e) => {
        const a = e.target.closest('button');
        if (!a || a.disabled || busy) return;
        const key = a.dataset;
        if (a === get('add')) return open();
        if (a === get('apply')) return void send(choice());
        if (a === get('back')) setOpen(false);
        if (key.charmTv) return void send({ key: 'charmShow', n: +key.charmTv });
        if (key.charmRemove) confirm = +key.charmRemove;
        if (key.charmKeep) confirm = null;
        if (key.charmEnd) return void send({ key: 'charmEnd', n: +key.charmEnd });
        if (a === get('cancel')) return void send({ key: 'charmCancel' });
        if (a === get('accept')) return void send({ key: 'charmAccept', choice: s.charms.ask });
        draw();
      };
    }
    function choice() {
      const mode = get('price').value,
        cast = mode !== 'mark';
      const focus = linked || (cast && get('focus').checked);
      return {
        key: 'charm',
        ...P.read(root, cast ? s.area?.dc : null, busy),
        name: get('name').value.trim(),
        kind: get('kind').value,
        to: +get('to').value,
        price: mode,
        span: get('span').valueAsNumber,
        circle: cast ? +get('circle').value : 0,
        focus,
        replace: cast && focus && !!s.spells?.focus,
      };
    }
    const button = (action, text, disabled = false) =>
      `<button type="button" data-charm-${action} ${disabled || busy ? 'disabled' : ''}>${text}</button>`;
    function card(t) {
      const v = s.charms,
        check = confirm === t.n;
      const stop =
        t.focus && v.rows.filter((x) => x.focus).length === 1 && dm
          ? ' · Концентрация закончится'
          : '';
      const end = check
        ? `<div class="charm-check">Снять эффект?${stop}</div><div class="charm-line">${button('end="' + t.n + '"', dm ? 'Снять сейчас' : 'Попросить снять', !!v.ask || s.tactics.occupied)}${button('keep="1"', 'Оставить')}</div>`
        : `<div class="charm-line">${button('remove="' + t.n + '"', dm ? 'Снять' : 'Попросить снять', !!v.ask)}
        ${dm && v.live ? button('tv="' + t.n + '"', t.shown ? 'Скрыть срок с ТВ' : 'Срок на ТВ') : ''}</div>`;
      return `<article class="charm-card" data-impact="${t.pulse?.op ?? t.kind}" data-charm-id="${t.n}">
        <strong>${esc(title(v, t))}</strong><b>${label(t)}</b>
        <small>${t.cast ? 'Ася' : 'По договорённости'}${t.focus ? ' · Концентрация' : ''}${t.shown ? ' · Срок виден на ТВ' : ''}</small>${end}</article>`;
    }
    function review(c) {
      const v = s.charms,
        remove = c.key === 'charmEnd',
        t = remove ? v.rows.find((t) => t.n === c.n) : c;
      if (!t) return '';
      const desc = remove
        ? 'Снять · ' + label(t)
        : P.label(c) +
          ' · ' +
          span(c.span) +
          '<br>' +
          price[c.price] +
          (c.circle ? ' · Круг ' + c.circle : '') +
          (c.focus ? ' · Концентрация' : '') +
          (c.replace ? ' вместо «' + esc(s.spells.focus.name) + '»' : '');
      const stop = remove && dm && t.focus && v.rows.filter((t) => t.focus).length === 1;
      return `<div class="charm-request"><strong>${esc(title(v, t))}</strong><div>${desc}${stop ? ' · Концентрация закончится' : ''}</div>
      <div class="charm-line">${dm ? button('accept', remove ? 'Снять' : 'Подтвердить', s.tactics.occupied) : ''}
      ${button('cancel', dm ? 'Отклонить' : 'Отозвать предложение')}</div></div>`;
    }
    function preview() {
      const c = choice(),
        cast = c.price !== 'mark',
        v = s.charms;
      for (const row of s.spells?.slots ?? []) {
        const opt = get('circle').querySelector('[value="' + row.circle + '"]');
        const text = 'Круг ' + row.circle + ' · ' + row.left + '/' + row.max;
        if (opt.textContent !== text) opt.textContent = text;
      }
      get('magic').hidden = !cast;
      for (const key of ['name', 'price', 'span']) get(key).disabled = busy || linked;
      const check = get('replace').parentElement;
      check.hidden = !c.replace;
      check.querySelector('span').textContent = c.replace
        ? 'Заменить «' + s.spells.focus.name + '»'
        : '';
      const note = get('kind').querySelector('[value=note]');
      const hint = c.pulse ? 'Без другой поправки' : 'Только срок';
      if (note.textContent !== hint) note.textContent = hint;
      const error =
        P.error(c.pulse) ||
        (s.tactics.occupied && R.errors.charmBusy) ||
        (linked &&
          (s.spells?.focus?.name !== c.name || s.spells.focus.left !== c.span) &&
          'Концентрация изменилась. Откройте эффект заново.') ||
        (!R.validName(c.name) && 'Укажите своё название эффекта.') ||
        (!R.num(c.span, 600) && 'Введите от 1 до 600 полных раундов.') ||
        (cast &&
          (S.reason(s.budget, c.price) ||
            v.blocked[c.to] ||
            (!s.spells.slots.some((a) => a.circle === c.circle && a.left) &&
              'Нет ячеек этого круга') ||
            (c.replace && !get('replace').checked && 'Подтвердите смену концентрации.')));
      const txt = [
        who(v, c.to),
        P.label(c),
        R.num(c.span, 600) ? span(c.span) : '',
        cast ? price[c.price] + ' · Круг ' + c.circle : 'Без расхода действий и ячеек',
        c.focus ? 'Концентрация Аси' : '',
      ].filter(Boolean);
      show('preview', esc(txt.join(' · ')));
      show('reason', esc(error || ''));
      get('apply').disabled = busy || !!error || !R.command(c);
      const action = dm
        ? cast
          ? 'Применить и потратить ячейку'
          : 'Записать эффект'
        : 'Предложить мастеру';
      if (get('apply').textContent !== action) get('apply').textContent = action;
    }
    function draw() {
      const v = s.charms;
      get('title').textContent =
        'Эффекты заклинаний · ' +
        (v.ask ? 'На рассмотрении' : v.rows.length || (v.log.length ? 'История' : 'Добавить'));
      show('notice', esc(v.message));
      show('request', v.ask ? review(v.ask) : '');
      show('events', P.history(v));
      show('list', v.rows.map(card).join(''));
      show('log', v.log.map((t) => `<div>${esc(title(v, t))} · ${esc(t.reason)}</div>`).join(''));
      get('add').hidden = opened || !!v.ask;
      get('form').hidden = !opened || !!v.ask;
      get('add').disabled = busy;
      for (const el of get('form').querySelectorAll('input,select,button')) el.disabled = busy;
      if (opened) preview();
    }
    function render(next, locked) {
      const v = next.charms;
      if (!v) {
        root.hidden = true;
        former = undefined;
        return;
      }
      root.hidden = false;
      const start =
        s?.who !== next.who || !former || next.spells?.slots.length !== s?.spells?.slots.length;
      const changed =
        !start &&
        (s.round !== next.round ||
          s.turn !== next.turn ||
          s.spells?.version !== next.spells?.version);
      s = next;
      busy = locked;
      if (start) {
        opened = false;
        confirm = null;
        build();
        panel().open = !!(
          v.ask ||
          v.message ||
          v.rows.length ||
          v.events.length ||
          v.log[0]?.why === 'lost'
        );
      } else if (changed) get('replace').checked = false;
      if (
        !start &&
        ((v.ask !== null && !former.ask) ||
          (!!former.ask && !v.ask) ||
          v.rows[0]?.n !== former.rows[0]?.n ||
          v.log[0]?.n !== former.log[0]?.n)
      ) {
        setOpen(false);
        panel().open = true;
      }
      if (
        !opened &&
        v.events.length &&
        JSON.stringify(v.events[0]) !== JSON.stringify(former?.events[0])
      )
        panel().open = true;
      former = v;
      draw();
    }
    return { render, open };
  }
  window.CharmView = { bind, tag };
})();
