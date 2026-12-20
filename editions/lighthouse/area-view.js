// Keep the selection local until it is proposed. The book independently
// resolves the approved geometry, even for a cast started on this screen.
(() => {
  const P = window.PulseView,
    R = window.AreaRules,
    S = window.SpellRules,
    { esc } = window.AtTable;
  const cell = window.SightView.cell,
    squares = Array.from({ length: 80 }, (_, i) => i);
  const status = (t) => (t.out ? 'Вне боя' : t.ok ? 'Успех' : 'Провал');
  const damage = (t) => (t.amount === undefined ? '' : ' · Урон ' + t.amount);
  const label = (v, i) => '№' + (i + 1) + (v.names ? ' ' + v.names[i] : '');
  const verdict = (t) => status(t) + damage(t);
  const keys = [
    'name',
    'circle',
    'save',
    'count',
    'die',
    'pass',
    'shape',
    'size',
    'range',
    'rounds',
    'at',
  ];
  const select = (k, title, options) =>
    `<label>${title}<select data-area-${k}>${options}</select></label>`;
  const options = (items, fmt = (v) => v) =>
    items.map((v) => `<option value="${v}">${fmt(v)}</option>`).join('');
  const ft = (n) => n + ' фт';
  const tag = (s) => {
    const v = s.area,
      r = v?.result;
    if (v?.notice) return v.notice;
    if (!r || s.round !== r.round) return '';
    const mine = r.rows.find((t) => t.i === s.who);
    return mine
      ? 'Спасбросок · ' + verdict(mine)
      : r.name + ' · Целей ' + r.rows.filter((t) => !t.out).length;
  };
  function equation(t) {
    if (!t.rolls) return '';
    if (t.auto) return 'Автопровал по состоянию';
    return [
      t.dodge ? 'Уклонение' : '',
      t.bound ? 'Обездвиженность' : '',
      'd20 · ' +
        (t.rolls.length > 1 ? t.rolls.join(' и ') + ' → ' : '') +
        t.roll +
        ' ' +
        S.signed(t.mod) +
        (t.charm ? ' ' + S.signed(t.charm) + ' (эффект)' : '') +
        (t.cover ? ' +' + t.cover + ' (укрытие)' : '') +
        (t.fatigue ? ' −' + 2 * t.fatigue + ' (усталость)' : '') +
        ' = ' +
        t.total,
    ]
      .filter(Boolean)
      .join(' · ');
  }
  function results(v) {
    const r = v.result;
    if (!r) return '';
    const head = r.name ? esc(r.name) + ' · ' + cell(r.at) : 'Ваш спасбросок';
    const effect =
      r.pass === 'half'
        ? 'При успехе ½ урона с округлением вниз'
        : r.pass
          ? 'При успехе без урона'
          : r.effect
            ? 'Без урона'
            : 'Без урона · эффект отдельно';
    const dice = r.dice?.length
      ? 'Общий урон ' +
        r.dice.length +
        'd' +
        r.die +
        ' · ' +
        r.dice.join(' + ') +
        ' = ' +
        R.sum(r.dice)
      : '';
    return `<strong>${head} · Раунд ${r.round}</strong><div>${R.stats[r.save]} · СЛ ${r.dc}</div>
    ${dice ? '<div>' + dice + '</div>' : ''}<small>${effect}</small>
    ${r.effect ? '<div>При провале · ' + P.label(r.effect) + ' · ' + r.effect.span + ' р.</div>' : ''}
    ${r.rows.map((t) => `<div class="area-verdict"><span>${esc(label(v, t.i))}</span><b>${verdict(t)}</b><small>${equation(t)}${t.stone ? ' · Сопротивление' : ''}</small></div>`).join('')}
    ${r.rows.length ? '' : 'Нет целей для спасброска'}`;
  }
  function board(v, c, aim) {
    const m = v.map;
    return squares
      .map((i) => {
        const actor = m.pos.indexOf(i),
          cover = +m.cells[i],
          hit = aim.mask[i] === '1';
        const name = actor < 0 ? '' : label(v, actor);
        const state = actor >= 0 && v.out?.[actor] ? 'Вне боя' : hit ? 'В области' : '';
        const title = [cell(i), name, state, window.SightView.levels[cover]]
          .filter(Boolean)
          .join(' · ');
        const text = actor >= 0 ? actor + 1 : ['', '+2', '+5', '×', '▤'][cover];
        return `<button type="button" data-cell="${i}" aria-label="${esc(title)}" title="${esc(title)}" tabindex="-1" aria-pressed="${i === c.at}" class="${hit ? 'area-hit' : ''} ${actor >= 0 ? (actor < 3 ? 'area-party' : 'area-foe') : ''}">${text}</button>`;
      })
      .join('');
  }
  function targets(v, c, aim) {
    if (aim.reason) return '';
    const list = aim.hits.filter((t) => !v.out?.[t.i]),
      out = aim.hits.filter((t) => v.out?.[t.i]);
    const names = list.map(
      (t) =>
        label(v, t.i) +
        (t.level && c.save === 'dex' ? ' (+' + window.SightRules.bonus(t.level) + ')' : ''),
    );
    const numbers = (a) => a.map((i) => '№' + (i + 1)).join(', ');
    return `<strong>Целей · ${list.length}</strong><br> ${esc(names.join(', '))}
    ${out.length ? '<div>Вне боя · ' + numbers(out.map((t) => t.i)) + '</div>' : ''}
    ${aim.shielded.length ? '<div>Полное укрытие · ' + numbers(aim.shielded) + '</div>' : ''}`;
  }
  function layout(v, dm) {
    const shapes = options(Object.keys(R.shapes), (k) => R.shapes[k]),
      stats = options(Object.keys(R.stats), (k) => R.stats[k]);
    return `<div data-area-summary role="status"></div>
    <button type="button" data-area-open aria-expanded="false"><b>Заклинание по области</b> <span>Выбрать цели и спасбросок ›</span></button>
    <div data-area-panel hidden>
    <div class="area-bar"><strong>Область заклинания</strong><button type="button" data-area-back>Назад</button></div>
    <div class="area-columns">
    <div><div class="area-pair" data-area-geometry>
      ${select('shape', 'Форма', shapes)}${select('size', '<span data-area-length></span>', options(R.sizes, ft))}</div>
      <p data-area-hint></p>
      <div data-area-grid></div>
      <div data-area-targets aria-live="polite"></div>
      <div class="area-pair area-location">${select('at', 'Клетка', '<option value="-1">Выбрать</option>' + options(squares, cell))}
      <span data-area-scale></span></div>
      <small>1 клетка · 5 фт. №1–3 · группа. × и ▤ · преграды.</small>
    </div>
    <div>
      <p data-area-wait role="status"></p>
      <div data-area-preview></div>
      <details data-area-setup><summary>Настроить заклинание</summary>
       <label>Название<input type="text" maxlength="40" data-area-name autocomplete="off"></label>
       <div class="area-pair">
       ${select('circle', 'Круг', options(v.slots.map((r) => r.circle)))}
       ${select('range', 'Дальность', options(R.ranges, ft))}
       ${select('save', 'Спасбросок', stats)}
       ${select('pass', 'При успехе', '<option value="half">½ урона</option><option value="none">Без урона</option>')}
       ${select(
         'count',
         'Кубики',
         options(squares.slice(0, 13), (n) => n || 'Без урона'),
       )}
       ${select(
         'die',
         'Кость',
         options(R.dice, (n) => 'd' + n),
       )}
       </div>${select(
         'rounds',
         'Концентрация',
         options([0, 10, 100, 600], (n) => (n ? S.duration({ left: n }) : 'Нет')),
       )}
       ${select('impact', 'Эффект при провале', '<option value="">Нет</option>' + options(Object.keys(window.CharmRules.kinds), window.CharmRules.title))}
       ${P.editor()}
       ${select('span', 'Срок в раундах', options([1, 2, 3, 5, 10, 100, 600]))}
       ${v.slots.some((t) => t.circle === 3) ? '<button type="button" data-area-fire>Шаблон · Огненный шар</button>' : ''}
       <button type="button" data-area-reset>Сбросить настройки</button>
      </details>

      <label data-area-risk><input type="checkbox"><span></span></label>
      <label data-area-replace><input type="checkbox"><span></span></label>
      ${dm ? '<label data-area-display><input type="checkbox">Подсветить область на общем экране</label>' : ''}
      <div data-area-reason role="status"></div>
      <button type="button" data-area-cast></button>
      <button type="button" data-area-cancel>${dm ? 'Отклонить' : 'Отозвать предложение'}</button>
      <small>По договорённости с мастером. Эффект при провале можно выбрать в настройках.</small>
    </div></div></div>`;
  }
  function bind(root, send, dm) {
    let state,
      blocked,
      prior,
      stale = false,
      expanded = false,
      actor;
    const d = root.closest('dialog'),
      get = (k) => root.querySelector('[data-area-' + k + ']');
    const box = (k) => get(k).querySelector('input');
    const show = (k, text) => {
      const node = get(k);
      if (node.innerHTML !== text) node.innerHTML = text;
      node.hidden = !text;
    };
    function toggle(on) {
      expanded = on;
      d.classList.toggle('area-edit', on);
      get('panel').hidden = !on;
      get('open').hidden = on || !state.spells;
      get('open').setAttribute('aria-expanded', String(on));
      if (d.open) d.scrollTop = 0;
    }
    function preset(c) {
      P.reset(root, state.area?.dc, c.effect?.pulse);
      get('impact').value = c.effect?.kind ?? '';
      get('span').value = String(c.effect?.span ?? 10);
      for (const k of keys) get(k).value = String(c[k] ?? -1);
      reset();
    }
    function reset() {
      box('risk').checked = box('replace').checked = false;
      if (dm) box('display').checked = false;
    }
    function defaults() {
      return { ...R.defaults, circle: state.spells.slots.find((t) => t.left)?.circle ?? 1, at: -1 };
    }
    function setup() {
      root.innerHTML = layout(state.spells ?? { slots: [] }, dm);
      get('open').onclick = () => {
        stale = false;
        toggle(true);
        draw();
        get('shape').focus({ preventScroll: true });
      };
      get('back').onclick = () => {
        toggle(false);
        draw();
        get('open').focus({ preventScroll: true });
      };
      get('grid').onclick = (e) => {
        if (blocked || state.area.pending) return;
        const i = e.target.closest('[data-cell]')?.dataset.cell;
        if (i !== undefined) {
          get('at').value = i;
          reset();
          draw();
        }
      };
      get('cast').onclick = () => {
        if (blocked || get('cast').disabled) return;
        const c = choice();
        void send(
          dm
            ? {
                key: 'areaApprove',
                choice: c,
                confirmed: box('risk').checked,
                show: state.area.live && box('display').checked,
              }
            : c,
        );
      };
      get('cancel').onclick = () => {
        if (!blocked) void send({ key: 'areaCancel' });
      };
      get('reset').onclick = () => {
        preset(defaults());
        draw();
      };
      if (get('fire'))
        get('fire').onclick = () => {
          preset({ ...R.fire, at: +get('at').value });
          draw();
        };
      root.oninput = (e) => {
        if (e.target.type !== 'checkbox') reset();
        draw();
      };
      root.onchange = (e) => {
        if (e.target.tagName === 'SELECT') draw();
      };
    }
    function choice() {
      if (state.area.pending) return state.area.pending;
      const c = { key: 'area' };
      for (const k of keys)
        c[k] = ['shape', 'name', 'pass', 'save'].includes(k) ? get(k).value.trim() : +get(k).value;
      if (R.directed(c)) c.range = 0;
      const extra = P.read(root, state.area.dc, blocked);
      if (get('impact').value || extra.pulse)
        c.effect = {
          kind: get('impact').value || 'note',
          span: c.rounds || +get('span').value,
          ...extra,
        };
      c.replace = !!state.spells.focus && !!c.rounds;
      return c;
    }
    function draw() {
      const v = state.area,
        sp = state.spells,
        review = !!v.pending;
      show(
        'summary',
        expanded
          ? ''
          : (v.notice
              ? '<p>' + esc(v.notice) + '</p>'
              : stale
                ? '<p>Предложение снято · изменились условия боя.</p>'
                : '') + results(v),
      );
      if (!expanded) return;
      const c = choice(),
        aim = R.aim(v.map, c),
        slot = sp.slots.find((t) => t.circle === c.circle);
      const directed = R.directed(c),
        list = aim.hits.filter((t) => !v.out?.[t.i]),
        friends = list.filter((t) => t.i < 3);
      const risk = friends.length
        ? 'Заденет героев · ' + friends.map((t) => label(v, t.i)).join(', ')
        : !list.length
          ? 'Нет целей · всё равно потратить ячейку'
          : '';
      const price = 'Действие · Круг ' + c.circle + ' · Ячейки ' + slot.left + '/' + slot.max;
      const target =
        c.shape === 'burst'
          ? 'центр'
          : c.shape === 'cube'
            ? 'верхний левый угол'
            : 'направление от Аси';
      get('length').textContent =
        c.shape === 'burst' ? 'Радиус' : c.shape === 'cube' ? 'Сторона' : 'Длина';
      get('hint').textContent = review
        ? R.shapes[c.shape] + ' · ' + ft(c.size) + ' · ' + target + ' · ' + cell(c.at)
        : 'Укажите ' + target + ' на поле или в списке.';
      show('grid', board(v, c, aim));
      get('grid').inert = review || blocked;
      get('scale').textContent = directed
        ? 'От Аси · ' + cell(v.map.pos[2])
        : (c.at >= 0 ? aim.ft + ' из ' : 'Дальность · ') + ft(c.range);
      for (const k of keys) get(k).disabled = review || blocked;
      get('range').disabled ||= directed;
      get('range').parentElement.hidden = directed;
      get('impact').disabled = blocked || review;
      const empty = get('impact').options[0],
        timed = get('impact').querySelector('[value=note]');
      const hint = c.effect?.pulse ? 'Без другой поправки' : 'Нет';
      if (empty.textContent !== hint) empty.textContent = hint;
      timed.hidden = !!c.effect?.pulse && get('impact').value !== 'note';
      const timerLabel = c.effect?.pulse ? hint : 'Только срок';
      if (timed.textContent !== timerLabel) timed.textContent = timerLabel;
      get('span').disabled = blocked || review;
      get('span').parentElement.hidden = !c.effect || !!c.rounds;
      get('pass').disabled ||= !c.count;
      get('die').disabled ||= !c.count;
      get('geometry').hidden = get('setup').hidden = review;
      for (const o of get('circle').options) {
        const slot = sp.slots.find((t) => t.circle === +o.value);
        const text = o.value + ' · ' + slot.left + '/' + slot.max;
        if (o.textContent !== text) o.textContent = text;
      }
      const power = c.count
        ? c.count + 'd' + c.die + ' · При успехе ' + (c.pass === 'half' ? '½ урона' : 'без урона')
        : 'Без урона';
      const replacement = c.replace ? 'Заменить «' + sp.focus.name + '»' : '';
      show('wait', review ? esc(v.notice) : '');
      show(
        'preview',
        `<strong>${esc(c.name)}</strong><div>${price}</div><div>${R.stats[c.save]} · СЛ ${v.dc} · ${power}</div>${c.rounds ? 'Концентрация · ' + S.duration({ left: c.rounds }) : ''}${c.effect ? '<div>При провале · ' + P.label(c.effect) + ' · ' + c.effect.span + ' р.</div>' : ''}`,
      );
      show('targets', targets(v, c, aim));
      get('risk').hidden = !!aim.reason || !risk;
      get('risk').querySelector('span').textContent = risk;
      get('replace').hidden = !replacement;
      get('replace').querySelector('span').textContent = replacement;
      if (dm) get('display').hidden = !v.live;
      const wait = review && !dm;
      get('cancel').hidden = !review;
      if (wait) get('risk').hidden = get('replace').hidden = true;
      get('cancel').disabled = blocked;
      get('cast').hidden = wait;
      for (const k of ['risk', 'replace']) box(k).disabled = wait || blocked;
      const reason =
        (state.tactics.occupied && R.errors.areaBusy) ||
        S.reason(state.budget, 'area') ||
        (!slot.left && 'Нет ячеек этого круга') ||
        aim.reason ||
        P.error(c.effect?.pulse) ||
        (!R.command(c) &&
          (!S.custom(c.name)
            ? 'Измените название заклинания'
            : 'Для «Огненного шара» используйте шаблон III круга без дополнительного эффекта')) ||
        (replacement && !box('replace').checked && 'Подтвердите замену концентрации') ||
        (risk && !box('risk').checked && 'Подтвердите выбор целей');
      show('reason', wait ? '' : esc(reason || ''));
      get('cast').disabled = !!(reason || blocked || wait);
      const caption = dm ? 'Бросить и применить' : 'Предложить мастеру';
      if (get('cast').textContent !== caption) get('cast').textContent = caption;
    }
    return (s, busy) => {
      const v = s.area,
        prev = state?.area;
      const start =
        actor !== s.who || !prev || state.spells?.slots.length !== s.spells?.slots.length;
      const changed =
        state?.round !== s.round ||
        state?.turn !== s.turn ||
        state?.spells?.version !== s.spells?.version;
      state = s;
      blocked = busy;
      actor = s.who;
      root.hidden = !v;
      if (!v) {
        root.replaceChildren();
        d.classList.remove('area-edit');
        expanded = false;
        return;
      }
      if (start || v.notice || v.result?.ref !== prev?.result?.ref) stale = false;
      else if (prev.pending && !v.pending) stale = true;
      if (start) {
        setup();
        if (s.spells) preset(defaults());
        toggle(false);
      }
      const current = JSON.stringify(v.pending);
      if (v.pending && (start || prior !== current)) {
        preset(v.pending);
        toggle(true);
        if (!dm) box('risk').checked = box('replace').checked = true;
      } else if (!start && prev.pending && !v.pending) {
        reset();
        toggle(false);
      } else if (!start && prev.result?.ref !== v.result?.ref) {
        reset();
        toggle(false);
      } else if (
        !start &&
        expanded &&
        (changed ||
          JSON.stringify([prev.map, prev.out, prev.dc, prev.live]) !==
            JSON.stringify([v.map, v.out, v.dc, v.live]))
      )
        reset();
      prior = current;
      draw();
    };
  }
  window.AreaView = { bind, tag };
})();
