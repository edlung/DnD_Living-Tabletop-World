// The same selection and confirmation flow on a phone and in the book.
(() => {
  const S = window.SpellRules,
    A = window.ActionRules,
    { esc } = window.AtTable;
  const titles = window.PowerRules.spells;
  const roman = ['', 'I', 'II', 'III'];
  const counters = (v) =>
    v.slots.map((r) => roman[r.circle] + ' ' + r.left + '/' + r.max).join('   ·   ');
  const strip = (v) =>
    v ? ['Заклинания · ' + counters(v), S.summary(v.focus)].filter(Boolean).join(' · ') : '';
  const area = (v) =>
    'В радиусе 30 фт · ' +
    (v.nearby.length ? v.nearby.map((i) => '№' + i).join(', ') : 'других фигур нет') +
    '.';
  function bind(root, send, preset, openEffect) {
    let selection = preset,
      former,
      actor,
      busy,
      state;
    const el = (key) => root.querySelector('[data-spell-' + key + ']');
    const build = (s, v) => {
      root.innerHTML = `<details class="spells" ${selection || s.budget.active || v.focus || S.notice(v) ? 'open' : ''}>
      <summary><strong>Заклинания</strong><span data-spell-stock></span></summary>
      <div class="spell-body">
        <div class="spell-feedback" data-spell-note aria-live="polite"></div>
        <div data-spell-focus><strong></strong><span data-spell-area></span><small></small><button type="button" data-spell-link>Связать эффект с концентрацией</button><button type="button" data-spell-end>Завершить концентрацию</button></div>
        <label>Заклинание<select data-spell-pick>${['word', 'sense', 'spellMain'].map((k, i) => `<option value="${k}">${titles[i]}</option>`).join('')}</select></label>
        <div data-spell-other hidden>
          <label>Название<input data-spell-name type="text" maxlength="40" autocomplete="off" placeholder="По договорённости"></label>
          <label>Цена<select data-spell-cost><option value="spellMain">Действие</option><option value="spellBonus">Бонусное действие</option></select></label>
          <label>Концентрация<select data-spell-time><option value="0">Без концентрации</option><option value="10">1 минута</option><option value="100">10 минут</option><option value="600">1 час</option></select></label>
          <button type="button" data-spell-effect>Выбрать цель и эффект</button>
        </div>
        <fieldset><legend>Ячейка по кругам</legend><div data-spell-slots></div></fieldset>
        <label data-spell-person>Цель в пределах 60 фт<select data-spell-target></select></label>
        <div data-spell-preview></div>
        <label data-spell-replace><input type="checkbox"><span></span></label>
        <div data-spell-reason role="status"></div>
        <button type="button" data-spell-cast></button>
      </div></details>`;
      const circle = selection?.circle ?? v.slots.find((r) => r.left)?.circle ?? 1;
      el('pick').value = selection?.key ?? 'word';
      selection = null;
      el('slots').innerHTML = v.slots
        .map(
          ({ circle: i }) =>
            `<label><input type="radio" name="spell-circle" value="${i}" ${i === circle ? 'checked' : ''}><span>${roman[i]} <b></b></span></label>`,
        )
        .join('');
      el('link').onclick = () =>
        openEffect({ key: 'mark', name: state.spells.focus.name, rounds: state.spells.focus.left });
      el('end').onclick = () => {
        if (!busy && window.confirm('Завершить концентрацию? Ячейка не вернётся.'))
          void send({ key: 'endFocus' });
      };
      el('effect').onclick = () => openEffect(preview());
      el('cast').onclick = () => {
        const choice = preview();
        if (!busy && !el('cast').disabled) void send(choice);
      };
      root.oninput = (e) => {
        if (e.target === el('name')) el('replace').querySelector('input').checked = false;
        preview();
      };
      root.onchange = (e) => {
        if (e.target === el('name')) return;
        el('replace').querySelector('input').checked = false;
        preview();
      };
      el('replace').querySelector('input').onchange = (e) => {
        e.stopPropagation();
        preview();
      };
    };
    function preview() {
      const v = state.spells;
      const pick = el('pick').value;
      const custom = pick === 'spellMain',
        word = pick === 'word';
      const key = custom ? el('cost').value : pick;
      const circle = Number(el('slots').querySelector(':checked')?.value);
      const slot = v.slots.find((r) => r.circle === circle);
      const name = el('name').value.trim(),
        rounds = Number(el('time').value);
      const replace = !!v.focus && (pick === 'sense' || (custom && !!rounds));
      const to = v.targets.find((t) => String(t.i) === el('target').value);
      el('person').hidden = !word;
      el('other').hidden = !custom;
      el('replace').hidden = !replace;
      el('replace').querySelector('span').textContent = replace
        ? 'Заменить «' + v.focus.name + '» и завершить прежний эффект'
        : '';
      const chosen = word
        ? { key, circle, target: to?.i }
        : custom
          ? { key, circle, name, rounds, replace }
          : { key, circle, replace };
      const cost = A.names[A.slot(key)];
      const info = word
        ? 'Лечение · ' +
          circle * 2 +
          'd4 ' +
          S.signed(v.wis) +
          ' (Мудрость)' +
          (v.focus ? ' · Концентрация сохраняется' : '')
        : custom
          ? 'Здесь учитываются ячейка и концентрация. Для поправок выберите цель и эффект.'
          : 'Концентрация до 10 мин. ' +
            (v.focus?.name === titles[1] ? '' : area(v) + ' ') +
            'Что обнаружено, скажет мастер.';
      el('preview').textContent = cost + ' · ' + info;
      const reason =
        (state.tactics.occupied && A.errors.tacticBusy) ||
        S.reason(state.budget, key) ||
        (!v.slots.some((r) => r.left) && 'Ячейки закончились. Нужен долгий отдых.') ||
        (!slot?.left && 'Нет ячеек этого круга. Выберите другой круг.') ||
        (word && (!to || to.reason) && (to?.reason || 'Выберите видимую цель.')) ||
        (custom && !S.custom(name) && 'Укажите другое название заклинания.') ||
        (replace &&
          !el('replace').querySelector('input').checked &&
          'Подтвердите замену концентрации.');
      el('reason').textContent = reason || '';
      el('reason').hidden = !reason;
      const caption =
        (word
          ? 'Лечить' + (to ? ' · ' + to.name : '')
          : pick === 'sense'
            ? 'Обнаружить магию'
            : 'Применить') +
        ' · ' +
        roman[circle] +
        ' круг';
      el('cast').dataset.emblemAction = key;
      if (el('cast').textContent !== caption) el('cast').textContent = caption;
      el('effect').disabled = busy || !!state.charms.ask;
      el('cast').disabled = busy || !!reason;
      return chosen;
    }
    function draw(s, locked) {
      const v = s.spells;
      const entering = s.budget.active && !state?.budget.active;
      state = s;
      busy = locked;
      root.hidden = !v;
      if (!v) {
        root.replaceChildren();
        actor = null;
        return;
      }
      if (actor !== s.who || v.slots.length !== former?.slots.length) {
        build(s, v);
        actor = s.who;
      }
      if (entering || (former?.note !== v.note && S.notice(v)))
        root.querySelector('details').open = true;
      if (former?.version !== v.version) el('replace').querySelector('input').checked = false;
      el('stock').textContent = counters(v);
      el('note').hidden = !v.note;
      if (el('note').textContent !== v.note) el('note').textContent = v.note;
      const focus = el('focus');
      focus.hidden = !v.focus;
      focus.querySelector('strong').textContent = S.summary(v.focus);
      el('area').hidden = v.focus?.name !== titles[1];
      el('area').textContent = area(v);
      focus.querySelector('small').textContent =
        'При уроне · d20 ' + S.signed(v.con) + ' против СЛ от 10';
      el('link').hidden = !window.CharmRules.validName(v.focus?.name);
      el('link').disabled = locked || !!s.charms.ask;
      el('end').disabled = locked || s.tactics.occupied;
      const target = el('target');
      if (!target.options.length || JSON.stringify(former?.targets) !== JSON.stringify(v.targets)) {
        const before = target.value;
        target.innerHTML =
          '<option value="">Выберите цель</option>' +
          v.targets
            .map(
              (t) =>
                `<option value="${t.i}" ${t.reason ? 'disabled' : ''}>${esc(t.name)} · ${t.ft} фт${t.reason ? ' · ' + esc(t.reason) : ''}</option>`,
            )
            .join('');
        target.value = before;
      }
      for (const [i, r] of v.slots.entries()) {
        const tile = el('slots').children[i];
        tile.querySelector('b').textContent = r.left + '/' + r.max;
        tile.querySelector('input').disabled = locked || !r.left;
      }
      for (const node of root.querySelectorAll('select,input:not([type=radio])'))
        node.disabled = locked;
      former = v;
      preview();
    }
    return draw;
  }
  window.SpellView = { bind, strip };
})();
