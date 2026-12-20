(() => {
  const r = window.CampRules,
    t = window.CalendarTime,
    { esc } = window.AtTable;
  const icon = `<svg aria-hidden="true" viewBox="0 0 40 40" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 33h34M5 33 20 9l15 24M17 5l3 4 3-4M13 33l7-13 7 13M20 20v13"/><path d="M29 4a6 6 0 0 0 7 8 6 6 0 1 1-7-8Z"/></svg>`;
  const btn = (attr, label, css = '', disabled = false) =>
    `<button type="button" data-camp-${attr} class="${css}" ${disabled ? 'disabled' : ''}>${label}</button>`;
  const fmt = (n) =>
    [Math.floor(n / 60) ? Math.floor(n / 60) + ' ч' : '', n % 60 ? (n % 60) + ' мин' : '']
      .filter(Boolean)
      .join(' ');
  const label = (n) =>
    !n ? 'Есть силы' : n < 3 ? 'Лёгкая усталость' : n < 5 ? 'Сильная усталость' : 'Нужен отдых';
  const answer = (k, h) => r.names[k] + ' · ' + r.replies[h.answer];
  function link(button, io) {
    const d = io.read()?.d,
      s = d && r.current(d);
    const active = s?.plan,
      asks = s && !active && r.ids.filter((k) => s.people[k].answer !== 'none').length;
    const title = active ? r.kinds[active.kind] + ' · ' + fmt(active.minutes) : 'Привалы и ночлег';
    const fatigue =
      s && (io.id ? s.people[io.id].fatigue : Math.max(...r.ids.map((k) => s.people[k].fatigue)));
    const detail = !s
      ? 'Пока нет данных'
      : !io.ready()
        ? 'Нет связи · последние данные'
        : asks
          ? 'Просят остановку · ' + asks
          : s.seq
            ? r.amount(s.food, s.water) +
              ' · ' +
              (io.id ? 'усталость ' : 'макс. усталость ') +
              fatigue +
              '/6'
            : 'Еда, вода и усталость';
    const body =
      icon +
      '<span><strong>' +
      title +
      '</strong><small>' +
      detail +
      '</small></span><b aria-hidden="true">›</b>';
    if (button.dataset.caption !== body) {
      button.innerHTML = body;
      button.dataset.caption = body;
      button.setAttribute(
        'aria-label',
        ['Привалы и ночлег', active ? title : '', detail].filter(Boolean).join(' · '),
      );
    }
    button.dataset.active = !!(active || asks);
    button.disabled = !s;
  }
  function heading({ d }, io) {
    const s = r.current(d),
      v = window.WeatherRules.current(d);
    const now = t.describe(window.CalendarRules.clock(d).now);
    const n = io.id ? s.people[io.id].fatigue : Math.max(...r.ids.map((k) => s.people[k].fatigue));
    return `<div class="cp-top"><div>${icon}<div><strong>${now}</strong>
    <small>${v ? window.WeatherRules.title(v) : io.local ? 'На этом устройстве' : 'Для всей команды'}</small></div></div>
    <div class="cp-meters"><div>Еда<strong>${s.food}</strong></div><div>Вода<strong>${s.water}</strong></div>
    <div>${io.id ? 'Усталость' : 'Макс. усталость'}<strong>${n} / 6</strong></div></div></div>`;
  }
  const requests = (s) =>
    r.ids.filter((k) => s.people[k].answer !== 'none').map((k) => answer(k, s.people[k]));
  function start(s, io) {
    const ask = requests(s);
    const request = ask.length ? `<div class="cp-notice">${ask.join('<br>')}</div>` : '';
    return `<h3>${io.manage ? 'Запланировать остановку' : 'Предложить остановку'}</h3>
      ${request}
      <div class="cp-row">${['short', 'long']
        .map((kind) =>
          btn(
            io.manage ? 'kind=' + kind : 'ask=' + kind,
            r.kinds[kind] +
              '<small>' +
              (io.manage
                ? kind === 'short'
                  ? '1 ч · настроить'
                  : '8 ч · настроить'
                : 'Предложить мастеру') +
              '</small>',
            'cp-kind',
            !io.manage && s.people[io.id].answer === kind,
          ),
        )
        .join('')}</div>
      ${!io.manage && s.people[io.id].answer !== 'none' ? btn('ask=none', 'Отозвать предложение') : ''}
      <p>${io.manage ? 'Выберите участников, время и расход. Завершение нужно будет подтвердить отдельно.' : 'После публикации плана можно подтвердить готовность или вызваться на дежурство.'}</p>
      <div class="cp-box"><h3>Припасы в пути</h3>${supplyHint(s)}${btn('go=stock', 'Учесть еду и воду')}</div>
      ${s.log.length ? `<h3>Последняя запись</h3>${record(s.log[0])}` : ''}`;
  }
  function supplyHint(s) {
    const count = Math.floor(Math.min(s.food, s.water) / r.ids.length);
    return `<p>${count ? 'Полных выдач на троих · ' + count : 'На троих не хватает ' + [s.food < 3 ? 3 - s.food + ' порц. еды' : '', s.water < 3 ? 3 - s.water + ' порц. воды' : ''].filter(Boolean).join(' и ')}.</p><small>По одной порции еды и воды каждому. Расход отмечайте вручную или при завершении остановки.</small>`;
  }
  function costs(d, p) {
    const s = r.current(d),
      e = r.estimate(d, p);
    const due = t.agenda(d).filter((x) => !x.done && x.at > e.now && x.at <= e.at);
    const deficit = (n, need) => (n < need ? 'не хватает ' + (need - n) : n + ' → ' + (n - need));
    return {
      e,
      due,
      html: `<div class="cp-box cp-estimate">
      <strong>${fmt(p.minutes)} · ${e.error === 'campTime' ? 'За пределами календаря' : t.describe(e.at)}</strong>
      <p>Еда · ${deficit(s.food, e.food)}<br>Вода · ${deficit(s.water, e.water)}</p>
      <small>За каждого · еда ${p.food}, вода ${p.water} · Всего героев ${p.members.length}</small>
      ${e.error ? `<p class="cp-notice">${r.errors[e.error]}</p>` : ''}
      ${
        due.length
          ? `<div class="cp-notice"><strong>До конца отдыха · ${due.length}</strong>${due
              .slice(0, 3)
              .map((x) => `<p>${t.stamp(x.at)} · ${esc(x.title)}</p>`)
              .join('')}</div>`
          : ''
      }</div>`,
    };
  }
  function recovery(p, data, io) {
    if (!p.recover) return '<p>Способности останутся без изменений.</p>';
    if (io.linked)
      return '<p>Мастер восстанавливает способности в книге. В этом окне личные счётчики ведите отдельно в «Силах».</p>';
    const lines = p.members
      .filter((k) => data?.[k])
      .flatMap((k) =>
        window.PowerRules.preview(data, k, false, p.kind)[0].changes.map(
          (v) => `<p>${r.names[k]} · ${esc(v.name)} · ${v.before} → ${v.left}</p>`,
        ),
      );
    const title = window.PowerRules.names[p.kind];
    if (!io.manage && !p.members.includes(io.id)) return '<p>Вы не участвуете в этом отдыхе.</p>';
    return lines.length
      ? `<details><summary>${title} · восстановить ${lines.length}</summary>${lines.join('')}</details>`
      : `<p>${title} · восстанавливать нечего.</p>`;
  }
  function responses(s, k, io) {
    const h = s.people[k],
      next = Math.max(0, h.fatigue - s.plan.ease);
    const actions = io.manage || io.id === k;
    const option = (key, text) =>
      btn(
        'reply="' + key + '" data-who="' + k + '" aria-pressed="' + (h.answer === key) + '"',
        text,
      );
    return `<article class="cp-person" aria-label="${r.names[k]}"><div><strong>${r.names[k]}${io.id === k ? ' · вы' : ''}</strong><span>Усталость ${h.fatigue} → ${next}</span></div>
    <small>${r.replies[h.answer]}</small>
    ${actions ? `<div class="cp-row">${option('ready', io.manage ? 'Отдыхает' : 'Отдыхаю')}${option('watch', io.manage ? 'Дежурит' : 'Дежурю')}</div>` : ''}</article>`;
  }
  function active(state, io) {
    const { d, data } = state,
      s = r.current(d),
      p = s.plan;
    const { e, html } = costs(d, p);
    const ready = p.members.filter((k) => s.people[k].answer !== 'none').length;
    const members = p.members.slice().sort((a, b) => Number(b === io.id) - Number(a === io.id));
    return `<h3>${esc(r.title(p))}</h3>${html}
      ${e.error === 'campEmpty' ? btn('go=stock', 'К запасам', 'cp-primary') : ''}
      <h3>Ответили · ${ready} из ${members.length}</h3>
      <small>Дежурство означает готовность. Повторное нажатие снимает ответ.</small>
      ${members.map((k) => responses(s, k, io)).join('')}
      ${e.watch.length ? `<div class="cp-box"><h3>Смены дежурных</h3>${e.watch.map((v) => `<p>${r.names[v.id]} · ${t.stamp(v.from)} → ${t.stamp(v.to)}</p>`).join('')}<small>Дежурные отдыхают на общих условиях.</small></div>` : ''}
      ${recovery(p, data, io)}
      ${
        io.manage
          ? `<p>Отсчёт идёт от текущего времени. Здоровье и маршрут ведите отдельно. «Вернуть» в календаре отменит только перевод часов.</p>
      ${btn('finish', 'Завершить и учесть отдых…', 'cp-primary', !!e.error)}
      <div class="cp-row">${btn('edit', 'Изменить план')}${btn('cancel', 'Отменить план…')}</div>`
          : '<p>Мастер подтвердит окончание отдыха.</p>'
      }`;
  }
  function fatigue(s, io) {
    const members = r.ids.slice().sort((a, b) => Number(b === io.id) - Number(a === io.id));
    return `<h3>Усталость в пути</h3><p>Шкала группы от 0 до 6. Отмечайте изменения по договорённости. Штрафы к броскам и здоровью не применяются автоматически.</p>
    ${
      io.manage
        ? btn(
            'tired=all',
            '+1 всем за переход…',
            '',
            r.ids.some((k) => s.people[k].fatigue === 6),
          )
        : ''
    }
    ${members
      .map((k) => {
        const { fatigue: n, last } = s.people[k];
        return `<article class="cp-box"><h4>${r.names[k]}${k === io.id ? ' · вы' : ''} · ${n} / 6</h4>
      <div class="cp-track" data-high="${n >= 4}" aria-hidden="true">${Array.from({ length: 6 }, (_, i) => (i < n ? '<b></b>' : '<i></i>')).join('')}</div>
      <strong>${label(n)}</strong>
      <small>${last ? r.kinds[last.kind] + ' · ' + t.stamp(last.at) : 'Отдых ещё не отмечали'}</small>
      ${io.manage || k === io.id ? `<div class="cp-row">${btn('ease=' + k, '−1 усталости', '', !n)}${btn('tired=' + k, '+1 усталости', '', n === 6)}</div>` : ''}</article>`;
      })
      .join('')}`;
  }
  const record = (v) =>
    `<article class="cp-box"><small>${t.stamp(v.at)} · ${r.names[v.by]}</small><p>${esc(v.text)}</p></article>`;
  const log = (s) =>
    `<h3>Журнал остановок и припасов</h3>${s.log.length ? '<small>Последние записи · ' + s.log.length + ' из 24</small>' + s.log.map(record).join('') : '<p>Здесь появятся изменения запасов, ответы, усталость и завершённые остановки.</p>'}`;
  function compare(s, put) {
    put('Общие припасы', r.amount(s.food, s.water));
    if (s.plan) {
      const p = s.plan;
      put(
        'План остановки',
        [
          r.title(p),
          fmt(p.minutes),
          r.actors(p.members),
          r.amount(p.food, p.water),
          'Снять усталость · ' + p.ease,
          p.recover ? 'С восстановлением' : 'Без восстановления',
        ].join(' · '),
      );
    }
    for (const k of r.ids) {
      const h = s.people[k];
      put(
        'Усталость · ' + r.names[k],
        h.fatigue +
          ' / 6 · ' +
          r.replies[h.answer] +
          (h.last ? ' · ' + r.kinds[h.last.kind] + ' · ' + t.stamp(h.last.at) : ''),
      );
    }
    s.log.forEach((v, i) =>
      put('Привалы · запись ' + (i + 1), t.stamp(v.at) + ' · ' + r.names[v.by] + ' · ' + v.text),
    );
  }
  window.CampView = {
    link,
    heading,
    start,
    active,
    fatigue,
    log,
    compare,
    btn,
    fmt,
    supplyHint,
    costs,
  };
})();
