// Shared private editor. Keep the entered amount when another device updates
// the hero. Never apply an old preview to a newer snapshot without review.
(() => {
  const { esc, panel } = window.AtTable;
  const r = window.LifeRules;
  const actions = { '-1': 'damage', 1: 'heal', temp: 'temp', set: 'set' };
  const different = (d, v) =>
    !!v && (d.hp !== v.hp || d.temp !== v.temp || d.states.join('\n') !== v.states.join('\n'));
  const labels = { '-1': 'Урон', 1: 'Лечение', temp: 'Временные', set: 'Указать точно' };
  const tabNames = { hp: 'Здоровье', states: 'Состояния', log: 'Журнал' };
  function markup(id) {
    return `<section class="life-view">
    <div class="life-who"><strong>${esc(window.LighthouseHeroes[id].name)}</strong><b data-life-hp></b></div>
    <progress data-life-progress aria-label="Здоровье" max="${r.maximum[id]}"></progress>
    <small data-life-hint></small>
    <div data-life-focus role="status" hidden></div>
    <button type="button" data-show-states hidden></button>
    <nav aria-label="Учёт героя">${Object.entries(tabNames)
      .map(([k, label]) => `<button type="button" data-life-tab="${k}">${label}</button>`)
      .join('')}</nav>
    <div role="status" data-life-feedback></div>
    <button data-life-renew hidden>Сверить заново</button>
    <div data-life-bring hidden><small></small><button type="button">Перенести в книгу</button></div>
    <form class="adjust-hp" data-life-pane="hp">
      <fieldset><legend>Изменение здоровья</legend><div class="life-types">
        ${['-1', '1', 'temp', 'set'].map((k) => `<label><input type="radio" name="direction" value="${k}">${labels[k]}</label>`).join('')}
      </div></fieldset>
      <label class="mod-label"><span>Сколько</span><input type="number" name="amount" step="1" min="1" value="1" required inputmode="numeric" aria-describedby="hp-preview"></label>
      <output id="hp-preview" aria-live="polite"></output>
      <button type="submit" class="solid">Применить</button>
    </form>
    <div data-life-pane="states" hidden>
      <div data-current-states></div>
      <form data-condition-form><label>Своё состояние<input name="condition" required maxlength="44" placeholder="Под защитой"></label><button type="submit" class="solid">Добавить</button></form>
      <strong>Быстрый выбор</strong>
      <div data-presets>${r.conditions.map((s) => `<button data-add-state="${s}">${s}</button>`).join('')}</div>
      <small>Эффект и срок определяет мастер. Снимите отметку, когда действие закончится.</small>
    </div>
    <div data-life-recent><span></span><button type="button" data-life-undo>Отменить</button></div>
    <div data-life-pane="log" hidden><small>Последние 16 изменений · новые сверху</small><ol></ol></div>
    </section>`;
  }
  function open(id, io, tab = 'hp') {
    const title = 'Здоровье и состояния',
      body = markup(id);
    const dialog = io.dm ? window.TableVitals.overlay(body, title) : panel(title, body);
    dialog.scrollTop = 0;
    const root = dialog.querySelector('.life-view'),
      find = (s) => root.querySelector(s);
    const form = find('.adjust-hp'),
      { amount, direction } = form.elements;
    const custom = find('[data-condition-form]'),
      field = custom.elements.condition;
    const submit = find('.adjust-hp [type=submit]'),
      recent = find('[data-life-recent]');
    const imported = find('[data-life-bring]');
    const fromLocal = io.shared ? io.local(id) : null;
    let data = io.current(id),
      start = data,
      busy = false,
      warning = '',
      rendered;
    direction.value = data?.hp || data?.temp ? '-1' : '1';
    const state = () => !data || !start || data.version !== start.version || different(data, start);
    const locked = () => busy || !io.ready(id) || state();
    const entry = (item) => esc((io.dm || io.shared ? r.author(item) : '') + r.describe(item));
    function proposal() {
      const op = actions[direction.value];
      const n = amount.valueAsNumber;
      const exact = op === 'set' || op === 'temp',
        limit = op === 'set' ? r.limit(id, data) : exact ? 999 : 9999;
      amount.min = exact ? '0' : '1';
      amount.max = String(limit);
      find('.mod-label span').textContent = exact ? 'Станет' : 'Сколько';
      const ok = Number.isInteger(n) && n >= Number(amount.min) && n <= limit;
      const command = { op, amount: n };
      const after = ok && data ? r.preview(id, data, command) : null;
      const changed = after && (after.hp !== data.hp || after.temp !== data.temp);
      submit.disabled = locked() || !changed;
      const lines = [];
      if (!ok) lines.push('Введите целое число от ' + amount.min + ' до ' + limit);
      else if (after) {
        lines.push('Здоровье · ' + data.hp + ' → ' + after.hp + ' из ' + r.limit(id, data));
        if (op === 'temp' || data.temp) lines.push('Временные · ' + data.temp + ' → ' + after.temp);
        if (op === 'heal' && after.hp - data.hp < n && changed)
          lines.push('До предела вернётся ' + (after.hp - data.hp));
        if (!changed) lines.push('Без изменений');
        else if (!after.hp) lines.push('0 здоровья · Следующий шаг решает мастер.');
        if (op === 'temp') lines.push('Новый запас заменит прежний. Ноль убирает запас.');
        if (op === 'set') lines.push('Поправка обычного здоровья.');
      }
      find('#hp-preview').textContent = lines.join('\n');
      return command;
    }
    function render(d) {
      find('[data-life-hp]').textContent =
        d.hp + ' / ' + r.limit(id, d) + (d.temp ? ' + ' + d.temp : '');
      find('progress').max = r.limit(id, d);
      find('progress').value = d.hp;
      root.classList.toggle('life-zero', !d.hp);
      const chips = find('[data-show-states]');
      chips.textContent = r.summary(d.states);
      find('[data-current-states]').innerHTML = d.states.length
        ? d.states
            .map(
              (s) =>
                `<button data-remove-state="${esc(s)}"><span>${esc(s)}</span><b>Снять</b></button>`,
            )
            .join('')
        : '<p>Нет активных состояний</p>';
      const last = d.log[0];
      recent.hidden = !last;
      if (last) recent.querySelector('span').innerHTML = entry(last);
      find('ol').innerHTML = d.log.length
        ? d.log
            .map(
              (item) =>
                `<li>${new Date(item.at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · ${entry(item)}</li>`,
            )
            .join('')
        : '<li>Записей пока нет</li>';
    }
    function draw() {
      if (!root.isConnected || !dialog.open) return;
      data = io.current(id);
      if (!start) start = data;
      const stamp = JSON.stringify(data);
      if (stamp !== rendered) {
        rendered = stamp;
        if (data) render(data);
        else {
          find('[data-life-hp]').textContent = '—';
          find('progress').value = 0;
          recent.hidden = true;
        }
      }
      const magic =
        id === 'asya' && data
          ? (io.dm
              ? window.BookInventory.state()?.powers?.asya
              : window.SheetInventory?.current(id)?.powers
            )?.magic
          : null;
      const focus = find('[data-life-focus]');
      const info = [window.SpellRules.summary(magic?.focus), window.SpellRules.notice(magic)]
        .filter(Boolean)
        .join(' · ');
      focus.hidden = !info;
      if (focus.textContent !== info) focus.textContent = info;
      find('[data-life-hint]').textContent = io.hint(id);
      find('[data-life-feedback]').textContent = !data
        ? 'Нет записи. Проверьте связь или копию.'
        : busy
          ? 'Ждём подтверждения…'
          : !io.ready(id)
            ? 'Изменения приостановлены.'
            : state()
              ? 'Запись изменилась. Сверьте здоровье и состояния.'
              : warning;
      find('[data-life-renew]').hidden = !data || busy || !state();
      find('[data-show-states]').hidden = tab === 'states' || !data?.states.length;
      find('[data-life-undo]').hidden = !data || !io.canUndo(id, data);
      imported.hidden =
        tab !== 'hp' || data?.version !== 0 || !!fromLocal?.cap || !different(data, fromLocal);
      if (!imported.hidden)
        imported.querySelector('small').textContent =
          (io.dm ? 'Из личной сводки · ' : 'С личного листа · ') +
          fromLocal.hp +
          ' из ' +
          r.maximum[id] +
          (fromLocal.temp ? ' + ' + fromLocal.temp + ' временных' : '') +
          (fromLocal.states.length ? ' · ' + fromLocal.states.join(', ') : '');
      for (const pane of root.querySelectorAll('[data-life-pane]'))
        pane.hidden = !data || pane.dataset.lifePane !== tab;
      for (const b of root.querySelectorAll('[data-life-tab]'))
        b.setAttribute('aria-pressed', String(b.dataset.lifeTab === tab));
      for (const b of root.querySelectorAll(
        '[data-life-undo],[data-life-bring] button,[data-life-pane=states] button',
      )) {
        b.disabled =
          locked() ||
          !!(
            b.dataset.addState &&
            data.states.some((s) => s.toLowerCase() === b.dataset.addState.toLowerCase())
          );
      }
      proposal();
    }
    async function commit(c, submitted) {
      if (locked()) return;
      busy = true;
      warning = '';
      draw();
      const error = await io.send(id, { type: 'life', version: start.version, ...c });
      if (!root.isConnected || !dialog.open) {
        if (error) window.AtTable.tell(window.TradeRules.errors[error]);
        return;
      }
      busy = false;
      if (error) warning = window.TradeRules.errors[error];
      else {
        start = io.current(id);
        if (['damage', 'heal', 'set', 'temp'].includes(c.op)) return dialog.close();
        if (field.value === submitted) field.value = '';
      }
      draw();
      dialog.scrollTop = 0;
      if (!error && submitted && !field.value) field.blur();
    }
    form.oninput = proposal;
    form.onsubmit = (e) => {
      e.preventDefault();
      const c = proposal();
      if (!submit.disabled) void commit(c);
    };
    custom.onsubmit = (e) => {
      e.preventDefault();
      const label = field.value.trim();
      if (!label) {
        warning = 'Укажите название состояния.';
        draw();
        return;
      }
      void commit({ op: 'add', label }, field.value);
    };
    root.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b || busy || b.disabled) return;
      const a = b.dataset;
      if (a.lifeTab || 'showStates' in a) {
        tab = a.lifeTab ?? 'states';
        dialog.scrollTop = 0;
        draw();
      } else if ('lifeRenew' in a) {
        start = data;
        warning = '';
        draw();
      } else if ('lifeUndo' in a) void commit({ op: 'undo' });
      else if (a.addState) void commit({ op: 'add', label: a.addState });
      else if (a.removeState) void commit({ op: 'remove', label: a.removeState });
      else if (imported.contains(b)) {
        const { hp, temp, states } = fromLocal;
        void commit({ op: 'bring', hp, temp, states });
      }
    };
    window.addEventListener('life-change', draw);
    dialog.addEventListener('close', () => window.removeEventListener('life-change', draw), {
      once: true,
    });
    draw();
    if (tab === 'hp' && data) {
      amount.focus({ preventScroll: true });
      amount.select();
    }
  }
  window.LifeView = { open, different };
})();
