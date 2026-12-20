// Both roles use the same preview and controls. Keep a form's original revision
// through refreshes so a remote use cannot be overwritten by a stale correction.
(() => {
  const { esc } = window.AtTable;
  const rules = window.PowerRules;
  const who = (id) => window.LighthouseHeroes[id].name.split(' ')[0];
  const button = (data, text, style = 'paper-action') =>
    `<button type="button" class="${style}" ${data}>${text}</button>`;
  function card(v, i, id, rank, shared) {
    const name = esc(v.name);
    const slot = rules.spellSlot(id, i, rank);
    const spent = v.max > 0 && !v.left;
    const cue = rules.cue(id, i, rank);
    const pips =
      v.max > 0 && v.max <= 8
        ? `<span class="pips" aria-hidden="true">${Array.from({ length: v.max }, (_, n) => `<i class="${n < v.left ? 'full' : ''}"></i>`).join('')}</span>`
        : '';
    const label = slot ? 'Потратить' : v.max ? 'Применить' : 'Отметить';
    return `<article class="power-card" data-power="${i}" ${spent ? 'data-empty' : ''}>
      <div class="power-line"><strong>${name}</strong>${v.max ? `<output aria-label="Осталось · ${name}">${v.left} / ${v.max}</output>` : ''}</div>
      ${cue ? `<p>${cue}</p>` : ''}
      <small>${pips}${rules.durations[v.rest]}</small>
      ${slot ? `<select data-spell aria-label="Заклинание · ${name}">${rules.spells.map((s) => `<option>${s}</option>`).join('')}</select>` : ''}
      <div class="power-actions">
        ${button(`data-use aria-label="${spent ? 'Исчерпано' : label} · ${name}" ${spent ? 'disabled' : ''}`, spent ? 'Исчерпано' : label, 'solid')}
        ${shared && slot ? '<small>Остаток исправляет мастер</small>' : rules.builtin(id, i, rank) && !v.max ? '' : button(`data-edit aria-label="Исправить · ${name}"`, 'Исправить')}
      </div></article>`;
  }
  function editor(row, base, adding, shared, copy) {
    return `<form data-power-form>
      <h3>${adding ? 'Новая способность' : esc(row.name)}</h3>
      ${copy ? '<p>Личная запись останется отдельно. Проверьте предел и восстановление.</p>' : ''}
      ${
        base
          ? ''
          : `<label>Название<input name="title" required maxlength="100" value="${esc(row.name)}"></label>
        <label>Восстановление<select name="rest">${Object.entries(rules.durations)
          .map(
            ([key, value]) =>
              `<option value="${key}" ${row.rest === key ? 'selected' : ''}>${value}</option>`,
          )
          .join('')}</select></label>`
      }
      <div class="power-fields" ${row.max ? '' : 'hidden'}>
        <label>Предел<input name="max" inputmode="numeric" type="number" min="1" max="999" required value="${row.max || 1}" ${base ? 'readonly' : ''}></label>
        <label>Осталось<input name="left" inputmode="numeric" type="number" min="0" max="999" required value="${row.max ? row.left : 1}"></label>
      </div>
      <div class="power-actions"><button class="solid" data-submit>${copy && shared ? 'Передать мастеру' : 'Сохранить'}</button>${button('data-cancel', 'Отмена')}</div>
      ${!base && !adding ? button('data-drop', 'Удалить способность') : ''}
    </form>`;
  }
  function mount(area, start, io) {
    const { dm = false, shared = false } = io;
    let id = start,
      data,
      busy = false,
      draft,
      rendered,
      message = '';
    area.innerHTML = `<section class="ledger powers">
      <div data-power-tabs ${dm ? '' : 'hidden'}>${dm ? rules.keys.map((k) => button(`data-owner-power="${k}"`, `${who(k)}<small></small>`)).join('') : ''}</div>
      <div class="power-line"><h3 data-power-name></h3><small data-power-state></small></div>
      <div data-power-cost hidden></div>
      <div role="status" data-power-status></div>
      <div data-power-home>
        <div class="power-actions">
          ${button('data-add-power', '+ Способность')}
          ${shared ? '' : button('data-rest="short"', 'Короткий отдых') + button('data-rest="long"', 'Долгий отдых')}
        </div>
        <camp-link mode="powers"></camp-link>
        <div data-power-focus hidden></div>
        <div data-latest aria-live="polite"></div>
        <div data-power-list></div>
        <div data-personal></div>
        <details data-power-history><summary>Журнал применений и отдыха</summary><ol></ol></details>
        <p>${dm || shared ? 'Для заклинаний в бою откройте действия Аси. Вне боя отмечайте ячейки здесь, лечение вносите отдельно.' : 'Личный лист ведёт только счётчики. Для расчёта заклинаний в бою подключитесь к книге.'} Разовые приёмы и уговоры остаются в разделе «${dm ? 'Герои' : 'Мой путь'}».</p>
      </div>
      <div data-power-work hidden></div>
    </section>`;
    const root = area.querySelector('.powers'),
      find = (s) => root.querySelector(s);
    const work = find('[data-power-work]'),
      home = find('[data-power-home]');
    const dialog = area.closest('dialog');
    const tabs = root.querySelectorAll('[data-owner-power]');
    const journal = (r) => esc((dm || shared ? (r.dm ? 'Мастер' : who(id)) + ' · ' : '') + r.text);
    function reveal() {
      const top = dialog.querySelector('.panel-head').getBoundingClientRect().bottom;
      const offset = root.getBoundingClientRect().top - top;
      if (offset < 0 || offset > dialog.clientHeight / 3) dialog.scrollTop += offset - 6;
    }
    function turn() {
      return dm ? window.ActionBook?.power(id) : shared ? window.ActionSheet?.personal(id) : null;
    }
    function prices() {
      const s = turn(),
        header = find('[data-power-cost]'),
        A = window.ActionRules;
      header.hidden = !s;
      if (s) header.textContent = window.ActionView.describe(s);
      for (const card of home.querySelectorAll('[data-power]')) {
        const b = card.querySelector('[data-use]');
        const action = A.power(
          id,
          Number(card.dataset.power),
          card.querySelector('select')?.value ?? null,
          data?.[id]?.rank,
        );
        card.querySelector('.power-line strong').dataset.emblemAction = action ?? 'other';
        const key = s && action;
        const spell = key && window.SpellRules.usesSlot(key);
        const allowed =
          !key ||
          A.available(s.budget, key) ||
          (key === 'spellMain' && A.available(s.budget, 'spellBonus'));
        if (card.querySelector('select') && !card.hasAttribute('data-empty')) {
          const title = spell ? 'К заклинанию' : 'Потратить';
          b.textContent = title;
          b.setAttribute('aria-label', title + ' · ' + card.querySelector('strong').textContent);
        }
        b.toggleAttribute('data-unavailable', !allowed);
        let hint = card.querySelector('[data-action-price]');
        if (!hint) {
          hint = document.createElement('small');
          hint.dataset.actionPrice = '';
          card.querySelector('.power-actions').before(hint);
        }
        hint.hidden = !s;
        if (!s) continue;
        const label = key ? A.names[A.slot(key)] : '';
        hint.textContent = spell
          ? allowed
            ? (key === 'spellMain' ? 'Выберите цену и эффект' : label) +
              ' · Ячейка после подтверждения'
            : window.SpellRules.reason(s.budget, key)
          : !key
            ? 'Только отметка способности · При необходимости отметьте действие отдельно'
            : !allowed
              ? s.budget.reason ||
                (!s.budget.active && A.slot(key) !== 'reaction'
                  ? 'Дождитесь своего хода'
                  : label + ' · Уже потрачено')
              : key === 'surge'
                ? 'Добавит одно действие'
                : key === 'cunning'
                  ? 'Бонусное · Для рывка или отхода откройте перемещение'
                  : 'Расход · ' + label;
      }
    }
    home.addEventListener('change', () => status());
    function status() {
      prices();
      const ready = data && (io.ready?.() ?? true);
      const stale =
        draft && data && draft.plan.some(({ id, version }) => data[id].version !== version);
      find('[data-power-state]').textContent = io.hint();
      find('[data-power-status]').textContent = busy
        ? 'Ждём подтверждения…'
        : !data
          ? shared
            ? ''
            : 'Не удалось прочитать запись. Проверьте копию.'
          : !ready
            ? 'Изменения приостановлены.'
            : stale
              ? 'Записи изменились. Закройте форму и сверьте остатки.'
              : message;
      for (const b of tabs) b.disabled = busy || !!draft;
      for (const b of root.querySelectorAll('[data-power-home] button, [data-power-work] button')) {
        b.disabled = !!(
          busy ||
          (!b.hasAttribute('data-cancel') &&
            (!ready ||
              stale ||
              b.matches('[data-empty] [data-use],[data-unavailable]') ||
              b.hasAttribute('data-no-change')))
        );
      }
    }
    function draw() {
      data = io.read();
      const d = data?.[id];
      for (const b of tabs) {
        const key = b.dataset.ownerPower;
        b.setAttribute('aria-pressed', String(id === key));
        const rows = data?.[key].rows ?? [];
        const used = rows.reduce((sum, r) => sum + r.max - r.left, 0);
        b.querySelector('small').textContent = used ? 'Потрачено · ' + used : 'Без трат';
      }
      find('[data-power-name]').textContent = window.LighthouseHeroes[id].name;
      const focus = d?.magic?.focus;
      const magic = find('[data-power-focus]');
      magic.hidden = !focus;
      magic.innerHTML = focus
        ? esc(window.SpellRules.summary(focus)) + button('data-end-focus', 'Завершить концентрацию')
        : '';
      home.hidden = !d || !!draft;
      work.hidden = !draft;
      if (!d) {
        find('[data-power-list]').replaceChildren();
        find('[data-latest]').replaceChildren();
        find('[data-power-history] ol').replaceChildren();
        rendered = null;
      } else if (!draft && rendered !== id + '-' + d.version) {
        rendered = id + '-' + d.version;
        const list = find('[data-power-list]');
        const spells = [...list.querySelectorAll('select')].map((b) => b.value);
        list.innerHTML = d.rows.map((v, i) => card(v, i, id, d.rank, shared)).join('');
        list.querySelectorAll('select').forEach((b, i) => {
          if (spells[i]) b.value = spells[i];
        });
        const last = d.log[0];
        find('[data-latest]').innerHTML = last
          ? `<span>${journal(last)}</span>${last.undo !== null && (dm || !shared || !last.dm) ? button('data-undo-power', 'Отменить') : ''}`
          : '';
        find('[data-power-history] ol').innerHTML = d.log.length
          ? d.log
              .map(
                (r) =>
                  `<li>${new Date(r.at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })} · ${journal(r)}</li>`,
              )
              .join('')
          : '<li>Записей пока нет.</li>';
        const rows = io.personal?.() ?? [];
        find('[data-personal]').innerHTML = rows.length
          ? `<details><summary>Скопировать из личных записей</summary><p>Только выбранный счётчик. Сначала проверьте его и подтвердите.</p>${rows.map((v, i) => button(`data-copy-power="${i}"`, esc(v.name) + ' · ' + v.left)).join('')}</details>`
          : '';
        find('[data-personal]')
          .querySelectorAll('button')
          .forEach((b, i) => (b.onclick = () => edit(d.rows.length, rows[i])));
      }
      status();
    }
    function close() {
      draft = null;
      work.replaceChildren();
      draw();
      reveal();
    }
    async function commit(change) {
      if (busy) return;
      busy = true;
      message = '';
      status();
      const command = { type: 'power', ...change };
      const s = turn();
      const error = await io.send(
        id,
        shared && s && ['use', 'undo'].includes(change.op)
          ? { type: 'act', op: 'power', token: s.token, change: command }
          : command,
      );
      busy = false;
      if (!root.isConnected) return;
      if (error) {
        message = window.TradeRules.errors[error];
        draw();
        reveal();
        return;
      }
      if (change.op === 'rest')
        message = rules.names[change.kind] + ' · ' + (change.all ? 'команда' : who(id));
      close();
    }
    function edit(index, source) {
      const { version, rows } = data[id],
        base = rules.builtin(id, index, data[id].rank);
      const row = source ?? rows[index] ?? { name: '', max: 1, left: 1, rest: 'long' };
      draft = { plan: [{ id, version }] };
      message = '';
      work.innerHTML = editor(row, base, !rows[index], shared, source);
      const form = find('[data-power-form]');
      const { title, rest, max, left } = form.elements;
      if (rest)
        rest.onchange = () => {
          max.disabled = left.disabled = find('.power-fields').hidden = rest.value === 'free';
        };
      max.oninput = () => {
        if (!rows[index] && !source && max.value) left.value = max.value;
      };
      form.onsubmit = (e) => {
        e.preventDefault();
        const fresh = rest?.value ?? base.rest;
        const value = {
          name: title?.value.trim() ?? base.name,
          rest: fresh,
          max: fresh === 'free' ? 0 : Number(max.value),
          left: fresh === 'free' ? 0 : Number(left.value),
        };
        if (!value.name || value.left > value.max) {
          message = 'Укажите название и остаток от 0 до предела.';
          status();
          reveal();
          return;
        }
        void commit({ op: 'save', index, row: value, version });
      };
      const drop = find('[data-drop]');
      if (drop)
        drop.onclick = () => {
          if (window.confirm('Удалить способность «' + row.name + '»?'))
            void commit({ op: 'drop', version, index });
        };
      draw();
      reveal();
      (title ?? left).focus({ preventScroll: true });
    }
    function rest(kind, all = false) {
      const plan = rules.preview(data, id, all, kind);
      draft = { plan };
      message = '';
      work.innerHTML = `<h3>${rules.names[kind]}</h3>
        ${dm ? `<div class="power-actions">${button(`data-scope="one" aria-pressed="${!all}"`, who(id))}${button(`data-scope="all" aria-pressed="${all}"`, 'Вся команда')}</div>` : ''}
        <div data-recovery>${plan.map((p) => `<strong>${who(p.id)}</strong>${p.focus ? '<p>Завершится концентрация · ' + esc(p.focus) + '</p>' : ''}${p.changes.length ? p.changes.map((v) => `<p>${esc(v.name)} · ${v.before} → ${v.left}</p>`).join('') : p.focus ? '' : '<p>Без изменений</p>'}`).join('')}</div>
        <p>Только восстановление способностей. Время, усталость и припасы не меняются. Для общей остановки откройте «Привалы и ночлег».</p>
        <div class="power-actions">${button('data-confirm-rest ' + (plan.some((p) => p.changes.length || p.focus) ? '' : 'data-no-change'), all ? 'Восстановить команде' : 'Восстановить', 'solid')}${button('data-cancel', 'Отмена')}</div>`;
      for (const b of work.querySelectorAll('[data-scope]'))
        b.onclick = () => rest(kind, b.dataset.scope === 'all');
      find('[data-confirm-rest]').onclick = () =>
        commit({ op: 'rest', kind, all, versions: plan.map((p) => p.version) });
      draw();
      reveal();
    }
    root.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b || busy || b.disabled) return;
      const a = b.dataset;
      if ('cancel' in a) {
        message = '';
        return close();
      }
      if (draft || !data) return;
      const { version, rows } = data[id];
      if (a.ownerPower) {
        message = '';
        id = a.ownerPower;
        draw();
      } else if (a.rest) rest(a.rest);
      else if ('addPower' in a) edit(rows.length);
      else if ('endFocus' in a) {
        if (window.confirm('Завершить концентрацию? Ячейка не вернётся.'))
          void commit({ op: 'endFocus', version });
      } else if ('undoPower' in a) void commit({ op: 'undo', version });
      else if ('edit' in a || 'use' in a) {
        const article = b.closest('article'),
          index = Number(article.dataset.power);
        const spell = article.querySelector('select')?.value;
        if ('edit' in a) edit(index);
        else if (spell && turn()?.spells) {
          const key = window.ActionRules.power(id, index, spell, data[id].rank);
          (dm ? window.ActionBook : window.ActionSheet).open(undefined, { circle: index, key });
        } else if (spell === rules.spells[1] && data[id].magic?.focus) {
          message = 'Сначала завершите текущую концентрацию.';
          draw();
          reveal();
        } else
          void commit({
            op: 'use',
            version,
            index,
            spell: article.querySelector('select')?.value ?? null,
          });
      }
    };
    const refresh = () => {
      if (!root.isConnected || !dialog.open)
        return window.removeEventListener('inventory-change', refresh);
      if (!busy) draw();
      else status();
    };
    window.addEventListener('inventory-change', refresh);
    window.addEventListener('action-change', refresh);
    dialog.addEventListener('close', () => window.removeEventListener('action-change', refresh), {
      once: true,
    });
    dialog.addEventListener(
      'close',
      () => window.removeEventListener('inventory-change', refresh),
      { once: true },
    );
    draw();
  }
  window.PowerView = { mount };
})();
