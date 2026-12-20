(() => {
  const r = window.WeatherRules,
    t = window.CalendarTime,
    { esc } = window.AtTable;
  const shapes = {
    clear:
      '<circle cx="16" cy="16" r="7"/><path d="M16 1v4m0 22v4M1 16h4m22 0h4M5 5l3 3m16 16 3 3M5 27l3-3M24 8l3-3"/>',
    fog: '<path d="M3 10h18a4 4 0 1 0-4-4M1 16h26M6 22h17a4 4 0 1 1-4 4M4 28h8"/>',
    snow: '<path d="M16 1v30M3 9l26 14M3 23 29 9M12 4l4 4 4-4M12 28l4-4 4 4M4 14l5-2-1-5M28 18l-5 2 1 5M4 18l5 2-1 5M28 14l-5-2 1-5"/>',
    cloud: '<path d="M9 20h15a6 6 0 1 0-1-12 8 8 0 0 0-15 1A5.5 5.5 0 0 0 9 20Z"/>',
  };
  shapes.rain = shapes.cloud + '<path d="m10 24-2 5m9-5-2 5m9-5-2 5"/>';
  shapes.storm = shapes.cloud + '<path d="m18 14-5 10h6l-4 7"/>';
  function icon(k) {
    return `<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[k] ?? shapes.clear}</svg>`;
  }
  function link(button, kind, io) {
    const d = io.read(),
      v = r.current(d);
    const label = !v ? 'Погода и условия' : r.title(v);
    const hint = !d
      ? 'Нет данных'
      : !io.ready()
        ? 'Нет связи · последние условия'
        : !v
          ? io.manage
            ? 'Указать условия для пути и боя'
            : 'Мастер ещё не указал условия'
          : kind === 'battle'
            ? r.combat(v)
            : kind === 'map'
              ? r.travel(v) + ' · ' + r.visibility(v)
              : r.travel(v) + ' · ' + (v.sight ? v.sight + ' фт обзора' : 'Видно далеко');
    const html =
      icon(v?.sky ?? 'cloud') +
      `<span><strong>${label}</strong><small>${hint}</small></span><b aria-hidden="true">›</b>`;
    if (button.dataset.caption !== html) {
      button.dataset.caption = html;
      button.innerHTML = html;
      button.dataset.sky = v?.sky ?? '';
      button.setAttribute(
        'aria-label',
        ['Погода и условия', v ? label : '', hint].filter(Boolean).join(' · '),
      );
    }
    button.disabled = !d;
  }
  function hero(v, at) {
    return `<div class="wx-hero" data-sky="${v.sky}">${icon(v.sky)}<div>
   <small>Записано · ${t.stamp(at)}</small>
   <strong>${r.sky[v.sky]}</strong><span>${r.wind[v.wind]} · ${r.ground[v.ground]}</span></div></div>`;
  }
  function effects(v, io) {
    const { speed, crawl } =
      io.by === 'dm'
        ? { speed: 30 }
        : window.MoveRules.pace(
            window.GrowthStats.current(io.by).speed,
            window.LifeSheet.current(io.by),
            io.read()?.camp?.people?.[io.by]?.fatigue ?? 0,
          );
    const squares = Math.floor(speed / (v.step + (crawl ? 5 : 0)));
    return `<div class="wx-facts">
   <div><small>В пути</small><strong>${r.pace[v.pace]}</strong></div>
   <div><small>Видимость</small><strong>${v.sight ? v.sight + ' фт' : 'Без ограничения'}</strong></div>
   <div><small>Движение</small><strong>${v.step} фт за клетку</strong></div>
   <div><small>Стрельба</small><strong>${v.aim ? 'С помехой' : 'Как обычно'}</strong></div>
   </div>
   <p class="wx-hint">${io.by === 'dm' ? 'Пример' : 'Скорость героя'} · ${speed} фт хватит на ${squares} кл.${crawl ? ' ползком' : ''} без обходов и местных препятствий.${v.sight ? ' В бою за пределом видимости атака по цели недоступна.' : ''}${v.aim ? ' При стрельбе по цели книга уже учитывает помеху. При свободном броске возьмите меньший из двух d20. Урон бросайте как обычно.' : ''}</p>`;
  }
  function past(rows, manage) {
    if (rows.length <= 1) return '';
    return `<details class="wx-history"><summary>Прежние условия · ${rows.length - 1}</summary>${rows
      .slice(1)
      .map(
        ({ at, value: v }, i) => `<article>
    <small>${t.stamp(at)}</small><h4>${r.title(v)}</h4>
    <p>${r.travel(v)} · ${r.combat(v)}</p>${v.note ? `<p>${esc(v.note)}</p>` : ''}
    ${manage ? `<button type="button" data-wx-copy="${i + 1}">Взять за основу</button>` : ''}
   </article>`,
      )
      .join('')}</details>`;
  }
  function journey(manage) {
    return `<section class="wx-calc"><h3>Сколько займёт путь</h3>
    <label>Обычное время в минутах<input name="minutes" data-wx-minutes type="number" inputmode="numeric" min="1" max="10080" step="1"></label>
    <div class="wx-tools">${[30, 60, 180].map((n, i) => `<button type="button" data-wx-base="${n}">${['30 мин', '1 ч', '3 ч'][i]}</button>`).join('')}</div>
    <div data-wx-arrival role="status"></div>
    ${manage ? '<button type="button" data-wx-travel class="wx-primary">Перевести часы…</button>' : ''}
   </section>`;
  }
  function estimate(d, minutes) {
    const v = r.current(d),
      actual = r.duration(v, minutes);
    const now = window.CalendarRules.clock(d).now;
    const at = now + actual;
    if (!actual || !window.CalendarRules.minute(at)) {
      return {
        html: !v.pace
          ? 'Путь закрыт. Обсудите другой маршрут.'
          : !actual
            ? 'Введите от 1 до 10 080 минут.'
            : 'Прибытие позже последнего дня календаря.',
      };
    }
    const due = t.agenda(d).filter((v) => !v.done && v.at > now && v.at <= at);
    const span = t.remaining(at, now);
    const delay = actual - minutes;
    const warning = due.length
      ? `<div class="wx-notice">По пути · ${due.length}${due
          .slice(0, 3)
          .map((x) => `<p>${t.stamp(x.at)} · ${esc(x.title)}</p>`)
          .join('')}</div>`
      : '';
    return {
      at,
      due,
      html: `<strong>${span} · ${t.stamp(at)}</strong><small>${delay ? 'Задержка · ' + delay + ' мин' : 'Без задержки'} · ${t.phase(at).toLowerCase()}</small>${warning}`,
    };
  }
  // Geometry comes from an already displayed board. Difficult terrain affects
  // movement cost, not the physical distance to a target.
  const squares = window.SightRules.squares;
  function range(area, frame, io, v, origin) {
    if (!area) return;
    if (!frame || !v) {
      area.replaceChildren();
      area.hidden = true;
      return;
    }
    const { pieces } = frame,
      cell = window.PublicFrames.cell;
    area.hidden = false;
    const name = origin ?? window.LighthouseHeroes[io.by]?.name;
    const index = pieces.findIndex((p) => p.name === name);
    area.innerHTML = `<label>Видимость с клетки фигуры<select data-wx-origin>${pieces.map((p, i) => `<option value="${i}">${cell(p)} · ${esc(p.name)}</option>`).join('')}</select></label>
       <div data-wx-targets></div>
       <small>Клетка · 5 фт, включая диагональ. Учитываются отмеченные укрытия, стены и фигуры между клетками.</small>`;
    const select = area.querySelector('select');
    select.value = String(index < 0 ? frame.turn : index);
    function measure() {
      const from = pieces[Number(select.value)];
      area.querySelector('[data-wx-targets]').innerHTML = pieces
        .map((p) => {
          if (p === from) return '';
          const r = window.SightRules.trace(frame, pieces.indexOf(from), pieces.indexOf(p), v);
          const distance = 5 * squares(from, p),
            far = !!v.sight && distance > v.sight;
          return `<div class="wx-target" data-far="${far || r.level >= 3}"><span>${cell(p)} · ${esc(p.name)}</span><strong>${distance} фт${far ? ' · За пределом' : ''}${r.level ? ' · ' + window.SightView.cover(r) : ''}</strong></div>`;
        })
        .join('');
      area.dataset.origin = from.name;
    }
    select.onchange = measure;
    measure();
  }
  function dashboard(d, io, battle) {
    const now = window.CalendarRules.clock(d).now,
      v = r.current(d);
    const step = io.manage
      ? `<button type="button" data-wx-edit class="wx-primary">${v ? 'Изменить условия' : 'Указать погоду'}</button>`
      : '';
    if (!v)
      return `<p class="wx-now">${t.describe(now)}</p>
   <p>${io.manage ? 'Укажите погоду, поверхность и влияние на путь и бой.' : 'Мастер ещё не указал погоду. Здесь появятся условия для пути и боя.'}</p>${step}`;
    const mode = io.local
      ? 'Только на этом устройстве'
      : io.manage
        ? v.screen
          ? 'Сводка видна на ТВ при показе карты или боя'
          : 'Для игроков · без показа на ТВ'
        : 'Общие условия задаёт мастер';
    const fight = `<section><h3>${battle ? 'На поле боя' : 'Путь и бой'}</h3>${effects(v, io)}</section>`;
    const trip = v.pace
      ? journey(io.manage)
      : '<p class="wx-notice">Путь закрыт. Обсудите другой маршрут.</p>';
    return `${hero(v, d.weather.rows[0].at)}
   ${v.note ? `<p class="wx-note">${esc(v.note)}</p>` : ''}
   <div class="wx-line"><small>${mode}</small>${step}</div>
   <p class="wx-now">Сейчас · ${t.describe(now)}</p>
   ${fight}${battle ? '<div class="wx-range" hidden></div>' : ''}${trip}${past(d.weather.rows, io.manage)}`;
  }
  window.WeatherView = { icon, link, dashboard, estimate, squares, range };
})();
