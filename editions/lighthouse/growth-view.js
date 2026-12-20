// Both roles preview the same decision. Keep the form and its revision while
// a remote request is in flight, including during reconnects.
(() => {
  const { esc, signed } = window.AtTable,
    r = window.GrowthRules,
    stats = window.GrowthStats;
  const name = (id) => window.LighthouseHeroes[id].name;
  const button = (key, text, solid = false) =>
    `<button type="button" data-growth-action="${key}" class="${solid ? 'solid' : 'paper-action'}">${text}</button>`;
  function track(d) {
    const max = r.floors[d.level + 1];
    return `<span class="growth-value">Уровень ${d.level} · ${d.xp}${max && !r.ready(d) ? ' / ' + max : ''} опыта</span>
      <progress aria-label="Опыт" value="${max ? Math.min(d.xp, max) : d.xp}" max="${max ?? d.xp}"></progress>
      <strong class="growth-next">${stats.needed(d)}</strong>`;
  }
  function ledger(d, authored) {
    return `<details data-growth-log><summary>Журнал опыта · ${d.log.length}</summary>
      ${d.log.length ? '' : '<p>Старт · 900 опыта, уровень 3.</p>'}
      <ol>${d.log.map((item) => `<li><small>${new Date(item.at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}${authored ? (item.dm ? ' · Мастер' : ' · Игрок') : ''}</small> ${esc(stats.history(item, d))}</li>`).join('')}</ol>
      <small>Последние 16 изменений · новые сверху</small></details>`;
  }
  function benefits(id, d) {
    return `<div class="growth-bonuses">
      ${d.level >= 4 ? `<p>Уровень 4 · ${stats.labels(d.boost)}${id === 'tess' ? '' : ' · ' + stats.features[id][4]}</p>` : ''}
      ${d.level === 5 ? `<p>Уровень 5 · мастерство +3 · ${stats.features[id][5]}</p>` : ''}
      </div>`;
  }
  function pointsForm(op, id, d, dm) {
    const milestone = op === 'milestone',
      set = op === 'set';
    const label = set
      ? 'Сколько опыта должно остаться'
      : dm
        ? 'Сколько опыта начислить'
        : 'Сколько опыта дал мастер';
    return `<h3 data-award-title>${set ? 'Исправить опыт' : milestone ? 'Награда за этап' : 'Начислить опыт'} · ${stats.short(id)}</h3>
      ${
        op === 'award' && dm
          ? `<label>Кому<select name="scope">
      <option value="one">Один герой · ${stats.short(id)}</option>
      <option value="each">Всем · сумма каждому</option>
      <option value="split">Разделить на троих</option></select></label>`
          : ''
      }
      ${
        milestone
          ? '<p>Довести опыт до ближайшего порога. Выбор улучшений останется за героем.</p>'
          : `<label><span data-amount-label>${label}</span>
      <input name="xp" required type="number" inputmode="numeric" min="${set ? r.floors[d.level] : 1}" max="999999" step="1" placeholder="${set ? d.xp : 100}"></label>`
      }
      <label>За что · по желанию<input name="note" maxlength="90" placeholder="Например, спасли экипаж"></label>
      ${dm ? '<small>Причину увидит каждый получатель.</small>' : ''}`;
  }
  function promotion(id, d) {
    const boost = d.level === 3;
    const options = r.scores
      .map(
        (k) =>
          `<option value="${k}" ${k === r.primary[id] ? 'selected' : ''}>${window.TableRolls.abilities[k]}</option>`,
      )
      .join('');
    return `<h3>${stats.short(id)} · уровень ${d.level} → ${d.level + 1}</h3>
    ${
      boost
        ? `<p>Выберите одну характеристику дважды (+2) или две разные (+1 каждой).</p>
      <div class="growth-choices"><label>Первое +1<select name="first">${options}</select></label><label>Второе +1<select name="second">${options}</select></label></div>`
        : ''
    }
    <small>Опыт, ранения и потраченные применения сохранятся.</small>`;
  }
  function mount(host, id, io) {
    const { dm, shared } = io;
    const dialog = host.closest('dialog');
    const canAward = dm || !shared;
    const get = (s) => host.querySelector(s);
    const base = () => io.read();
    let state,
      form,
      op,
      versions,
      level,
      busy = false,
      message = '',
      rendered;
    host.innerHTML = `<section class="growth"><div data-growth-top></div><p class="growth-status" role="status"></p>
      <div data-growth-actions></div><div data-growth-work></div><div data-growth-detail></div></section>`;
    const main = get('[data-growth-top]'),
      work = get('[data-growth-work]'),
      actions = get('[data-growth-actions]'),
      detail = get('[data-growth-detail]');
    const current = () => state && r.row(state.growth, id);
    const scope = () => (op === 'take' ? 'take' : (form?.elements.scope?.value ?? 'one'));
    function focusArea() {
      const top = dialog.querySelector('.panel-head').getBoundingClientRect().bottom;
      dialog.scrollTop += host.getBoundingClientRect().top - top - 10;
    }
    function overview() {
      if (!state) {
        main.replaceChildren();
        actions.replaceChildren();
        detail.replaceChildren();
        return;
      }
      const d = current();
      main.innerHTML = dm
        ? `<h3>Опыт и уровни</h3><div class="growth-party">${r.ids
            .map((k) => {
              const member = r.row(state.growth, k);
              return `<button type="button" data-trainee="${k}" aria-pressed="${k === id}" class="${r.ready(member) ? 'ready' : ''}"><b>${name(k)}</b>${track(member)}</button>`;
            })
            .join('')}</div>`
        : `<h3>${name(id)}</h3>${track(d)}`;
      const hint = dm
        ? window.TableLAN?.active()
          ? 'Выдавайте опыт здесь. Игрок может сам взять доступный уровень.'
          : 'Записи книги · при игре с диска передайте награду игроку устно.'
        : shared
          ? 'Мастер выдаёт опыт. Вы выбираете улучшения.'
          : 'Отдельный лист · введите награду, согласованную с мастером.';
      const last = d.log[0];
      actions.innerHTML = `<p>${hint}</p><div class="growth-buttons">
        ${d.level < 5 ? button('take', r.ready(d) ? 'Повысить до ' + (d.level + 1) : 'Что даст уровень ' + (d.level + 1), r.ready(d)) : ''}
        ${canAward ? button('award', 'Начислить опыт', !r.ready(d)) + (d.level < 5 && !r.ready(d) ? button('milestone', 'За этап до ' + (d.level + 1)) : '') + button('set', 'Исправить опыт') : ''}
        </div>`;
      const expanded = get('[data-growth-log]')?.open;
      detail.innerHTML = `${last && last.op !== 'take' ? `<p class="growth-last">${esc(stats.history(last, d))}</p>` : ''}
        ${benefits(id, d)}${ledger(d, dm || shared)}
        <div class="growth-buttons">${button('powers', 'Способности и отдых')}${button('path', dm ? 'Личный путь' : 'Мой путь')}</div>
        <small>В «Маяке» герои растут с 3-го до 5-го уровня. Личный путь зависит от поступков.</small>`;
      get('[data-growth-log]').open = !!expanded;
    }
    function request() {
      const e = form.elements;
      if (op === 'take')
        return {
          type: 'growth',
          op,
          versions,
          boost: e.first ? [e.first.value, e.second.value] : [],
        };
      return {
        type: 'growth',
        op,
        scope: scope(),
        versions,
        amount: e.xp ? e.xp.valueAsNumber : 0,
        note: e.note.value.trim(),
      };
    }
    function preview(stale) {
      const c = request();
      const lines = [];
      let valid = r.command(c, canAward);
      if (c.op === 'take') {
        const d = current();
        if (level !== d.level) {
          valid = false;
          lines.push('Уровень уже изменён. Вернитесь к герою.');
        } else {
          lines.push(...stats.improvements(id, d, c.boost, state.life?.[id]));
          if (!r.ready(d)) {
            lines.push('Ещё нужно опыта · ' + (r.floors[d.level + 1] - d.xp));
            valid = false;
          }
        }
      } else {
        if (c.op === 'award')
          get('[data-award-title]').textContent =
            'Начислить опыт · ' + (c.scope === 'one' ? stats.short(id) : 'вся команда');
        if (c.scope !== 'one')
          get('[data-amount-label]').textContent =
            c.scope === 'each' ? 'Сколько каждому' : 'Всего на команду';
        else if (dm && c.op === 'award')
          get('[data-amount-label]').textContent = 'Сколько опыта начислить';
        if (!valid)
          lines.push('Введите целое число от ' + (c.scope === 'split' ? 3 : 1) + ' до 999 999.');
        else {
          for (const k of r.targets(id, c.scope)) {
            const d = r.row(state.growth, k);
            const to = r.points(d, c);
            if (to < r.floors[d.level]) {
              valid = false;
              lines.push('Минимум для уровня ' + d.level + ' · ' + r.floors[d.level]);
            } else if (to > 999999) {
              valid = false;
              lines.push(r.errors.xpCeiling);
            } else if (to === d.xp) {
              valid = false;
              lines.push(r.errors.xpSame);
            } else
              lines.push(
                stats.short(k) +
                  ' · ' +
                  d.xp +
                  ' → ' +
                  to +
                  ' (' +
                  signed(to - d.xp) +
                  ')' +
                  (r.ready({ ...d, xp: to }) ? ' · доступен уровень ' + (d.level + 1) : ''),
              );
          }
          if (c.scope === 'split' && c.amount % 3)
            lines.push('Остаток без начисления · ' + (c.amount % 3));
        }
      }
      get('[data-growth-preview]').textContent = lines.join('\n');
      get('[data-growth-confirm]').disabled = !valid || stale || busy || !io.ready(id);
    }
    function draw() {
      if (!host.isConnected) return;
      state = base();
      const d = current();
      const stamp = JSON.stringify([id, state?.growth, !!state]);
      if (stamp !== rendered) {
        if (!form && rendered) message = '';
        rendered = stamp;
        overview();
      }
      const stale = !!(
        d &&
        form &&
        versions.some((n, i) => n !== r.versions(state, id, scope())[i])
      );
      const blocked = !d || !io.ready(id);
      get('.growth-status').classList.toggle(
        'saved',
        !stale && !blocked && !busy && !!message && !!get('[data-growth-actions]') && !form,
      );
      get('.growth-status').textContent = busy
        ? 'Сохраняем…'
        : blocked
          ? shared
            ? 'Нет связи с книгой. Сверьте записи после подключения.'
            : 'Проверьте сохранения партии.'
          : stale
            ? r.errors.outdated
            : message;
      main.hidden = !!form;
      work.hidden = !form || !d;
      actions.hidden = detail.hidden = !!form || !d;
      for (const b of host.querySelectorAll('[data-trainee],[data-growth-action]')) {
        b.disabled =
          busy ||
          !!(form && b.hasAttribute('data-trainee')) ||
          (blocked && b.dataset.growthAction !== 'cancel');
      }
      if (form && d) {
        get('[data-growth-action=renew]').hidden = !stale;
        for (const f of form.querySelectorAll('input,select')) f.disabled = busy;
        preview(stale);
      }
    }
    function cancel() {
      form = op = versions = null;
      work.replaceChildren();
      draw();
      focusArea();
    }
    async function commit(e) {
      e.preventDefault();
      if (busy || get('[data-growth-confirm]').disabled) return;
      const c = request();
      busy = true;
      message = '';
      draw();
      const error = await io.send(id, c);
      busy = false;
      if (!host.isConnected || !dialog.open) {
        if (error) window.AtTable.tell(window.TradeRules.errors[error]);
        return;
      }
      if (error) {
        message = window.TradeRules.errors[error];
        draw();
        focusArea();
        return;
      }
      const saved = r.row(base()?.growth, id);
      message =
        op === 'take'
          ? 'Получен уровень ' + saved.level + ' · лист обновлён'
          : c.scope === 'one'
            ? 'Опыт сохранён · ' + stats.short(id) + ' ' + saved.xp
            : 'Опыт начислен всем троим';
      cancel();
    }
    function begin(action) {
      op = action;
      const d = current();
      level = d.level;
      const text = {
        take: 'Подтвердить повышение',
        set: 'Сохранить опыт',
        milestone: 'Выдать награду',
        award: 'Начислить',
      };
      work.innerHTML = `<form novalidate>${op === 'take' ? promotion(id, d) : pointsForm(op, id, d, dm)}
        <output data-growth-preview aria-live="polite"></output>
        <div class="growth-buttons">${button('renew', 'Сверить заново')}
        <button type="submit" class="solid" data-growth-confirm>${text[op]}</button>${button('cancel', 'Назад')}</div></form>`;
      form = get('form');
      versions = r.versions(state, id, scope());
      form.oninput = (e) => {
        if (e.target.name === 'scope') versions = r.versions(state, id, scope());
        message = '';
        draw();
      };
      form.onsubmit = commit;
      draw();
      focusArea();
    }
    host.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b || busy || b.disabled) return;
      message = '';
      if (b.dataset.trainee) {
        id = b.dataset.trainee;
        draw();
        return;
      }
      const action = b.dataset.growthAction;
      if (action === 'path' || action === 'powers') {
        window.removeEventListener('inventory-change', refresh);
        return io.visit(action, id);
      }
      if (action === 'cancel') return cancel();
      if (action === 'renew') {
        if (current().level !== level) return cancel();
        versions = r.versions(state, id, scope());
        draw();
        return;
      }
      if (action) begin(action);
    };
    const refresh = () => {
      if (!host.isConnected || !get('.growth'))
        return window.removeEventListener('inventory-change', refresh);
      draw();
    };
    window.addEventListener('inventory-change', refresh);
    dialog.addEventListener(
      'close',
      () => window.removeEventListener('inventory-change', refresh),
      { once: true },
    );
    draw();
    if (
      dm &&
      host.getBoundingClientRect().top - dialog.getBoundingClientRect().top >
        dialog.clientHeight / 2
    )
      focusArea();
  }
  window.GrowthView = { mount };
})();
