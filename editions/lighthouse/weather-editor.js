(() => {
  const r = window.WeatherRules,
    view = window.WeatherView,
    { esc } = window.AtTable;
  const revision = (d) => ({ rev: d.weather?.seq ?? 0, tick: window.CalendarRules.clock(d).tick });
  const start = (d, io, i = 0) => ({
    ...revision(d),
    value: {
      ...(d.weather?.rows[i]?.value ?? r.preset('clear')),
      screen: i ? false : (r.current(d)?.screen ?? false),
    },
    local: !!io.local,
  });
  const valid = (key, v) =>
    key === 'weather' &&
    v &&
    typeof v.local === 'boolean' &&
    r.command({
      type: 'weather',
      op: 'set',
      rev: v.rev,
      tick: v.tick,
      value: { ...v.value, note: v.value?.note?.trim?.() },
    });
  const select = (label, name, options) =>
    `<label>${label}<select name="${name}">${Object.entries(options)
      .map(([k, v]) => `<option value="${k}">${v}</option>`)
      .join('')}</select></label>`;
  function open(root, io, draft, actions) {
    const v = draft.value;
    const hints = Object.fromEntries(r.views.map((n) => [n, n ? n + ' фт' : 'Без ограничения']));
    root.innerHTML = `<form data-wx-form>
   <div class="wx-line"><h3>Условия для группы</h3><button type="button" data-wx-cancel>Отмена</button></div>
   <p class="wx-hint">Выберите погоду. Значения ниже можно менять под вашу игру.</p>
   <div class="wx-presets">${Object.entries(r.sky)
     .map(
       ([k, label]) => `<button type="button" data-wx-sky="${k}">${view.icon(k)}${label}</button>`,
     )
     .join('')}</div>
   <div class="wx-pairs">
    ${select('Ветер', 'wind', r.wind)}${select('Под ногами', 'ground', r.ground)}
    ${select('Время пути', 'pace', r.pace)}${select('Видимость', 'sight', hints)}
    ${select('За клетку', 'step', { 5: '5 фт · обычно', 10: '10 фт · трудно' })}
    ${select('Стрельба', 'aim', { no: 'Как обычно', yes: 'С помехой' })}
   </div>
   <label>${io.local ? 'Описание' : 'Для игроков'} · необязательно<input maxlength="240" name="note" placeholder="Например, по мосту идём по одному"></label>
   ${io.local ? '' : `<label class="wx-check"><input type="checkbox" name="screen">Показывать сводку на ТВ при показе карты или боя</label>`}
   <div data-wx-preview></div>
   <p class="wx-hint">${io.local ? 'Сохранится в этой партии на устройстве.' : 'Игроки увидят условия и описание. На ТВ передаются только выбранные условия, без текста и истории.'} Часы, позиции и броски не изменятся.</p>
   <div data-wx-conflict role="alert"></div>
   <button data-wx-save class="wx-primary">${io.local ? 'Сохранить на листе' : 'Применить для команды'}</button>
   </form>`;
    const $ = (s) => root.querySelector(s),
      form = $('[data-wx-form]'),
      field = (k) => form.elements.namedItem(k);
    const keys = ['wind', 'ground', 'pace', 'sight', 'step'];
    function preview() {
      for (const b of form.querySelectorAll('[data-wx-sky]'))
        b.setAttribute('aria-pressed', String(b.dataset.wxSky === v.sky));
      $('[data-wx-preview]').textContent = r.summary(v, 'battle') + ' · ' + r.travel(v);
    }
    function load() {
      for (const k of keys) field(k).value = String(v[k]);
      field('aim').value = v.aim ? 'yes' : 'no';
      field('note').value = v.note;
      if (!io.local) field('screen').checked = v.screen;
      preview();
    }
    function input() {
      for (const k of keys)
        v[k] = ['pace', 'sight', 'step'].includes(k) ? Number(field(k).value) : field(k).value;
      v.note = field('note').value.replaceAll('\t', ' ');
      v.aim = field('aim').value === 'yes';
      v.screen = !io.local && field('screen').checked;
      actions.keep(draft);
      preview();
    }
    form.oninput = input;
    form.onchange = (e) => {
      if (e.target !== field('note')) input();
    };
    for (const b of form.querySelectorAll('[data-wx-sky]'))
      b.onclick = () => {
        Object.assign(v, r.preset(b.dataset.wxSky), { note: v.note, screen: v.screen });
        load();
        actions.keep(draft);
      };
    $('[data-wx-cancel]').onclick = actions.cancel;
    form.onsubmit = (e) => {
      e.preventDefault();
      if ($('[data-wx-save]').disabled) return;
      input();
      actions.send({
        type: 'weather',
        op: 'set',
        rev: draft.rev,
        tick: draft.tick,
        value: { ...v, note: v.note.trim() },
      });
    };
    load();
    return (busy) => {
      const d = io.read(),
        c = d && revision(d);
      const changed = c && (c.rev !== draft.rev || c.tick !== draft.tick);
      const msg = $('[data-wx-conflict]');
      if (changed && !busy) {
        const current = r.current(d);
        msg.innerHTML = `<div class="wx-notice"><strong>${r.errors.weatherStale}</strong>
     <p>${window.CalendarTime.describe(window.CalendarRules.clock(d).now)}${current ? ' · ' + esc(r.title(current)) : ''}</p>
     <div class="wx-tools"><button type="button" data-wx-keep>Оставить мои правки</button>
     <button type="button" data-wx-reload>Загрузить текущие</button></div></div>`;
        $('[data-wx-keep]').onclick = () => actions.replace({ ...draft, ...c });
        $('[data-wx-reload]').onclick = () => actions.replace(start(d, io));
      } else msg.replaceChildren();
      for (const el of form.elements) el.disabled = !!busy;
      $('[data-wx-save]').disabled = !!(busy || changed || !d || !io.ready());
    };
  }
  window.WeatherEditor = { open, start, valid };
})();
