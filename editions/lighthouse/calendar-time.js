// All labels and countdowns use the same integer game time on both screens.
(() => {
  const r = window.CalendarRules,
    { esc } = window.AtTable;
  const number = (t) => Math.floor(t / r.day) + 1;
  const pad = (n) => String(n).padStart(2, '0');
  const hour = (t) => Math.floor(t / 60) % 24;
  const hm = (t) => pad(hour(t)) + ':' + pad(t % 60);
  const stamp = (t) => 'День ' + number(t) + ' · ' + hm(t);
  const phase = (t) =>
    hour(t) < 6 || hour(t) >= 22 ? 'Ночь' : hour(t) < 12 ? 'Утро' : hour(t) < 18 ? 'День' : 'Вечер';
  const describe = (t) => stamp(t) + ' · ' + phase(t);
  function at(h, m = 0) {
    const [hh, mm] = String(h).split(':').map(Number);
    return (m - 1) * r.day + hh * 60 + mm;
  }
  function next(now, h) {
    const t = at(pad(h) + ':00', number(now));
    return t > now ? t : t + r.day;
  }
  function remaining(at, now) {
    const n = Math.abs(now - at),
      days = Math.floor(n / r.day),
      hours = hour(n),
      minutes = n % 60;
    const text = [
      days ? days + ' дн.' : '',
      hours ? hours + ' ч' : '',
      minutes ? minutes + ' мин' : '',
    ]
      .filter(Boolean)
      .join(' ');
    return !n ? 'Сейчас' : at < now ? 'Просрочено на ' + text : 'Через ' + text;
  }
  function agenda(d) {
    const c = r.clock(d);
    const tasks = new Map(d.tasks.map((v) => [v.id, v]));
    const due = c.due.map((v) => {
      const t = tasks.get(v.task);
      return { ...v, title: t.title, done: window.QuestRules.done(t), owner: t.owner };
    });
    return [...due, ...c.events].sort(
      (a, b) => Number(a.done) - Number(b.done) || a.at - b.at || a.rev - b.rev,
    );
  }
  function timing(at, now, done) {
    return `<span class="cal-due" data-when="${done ? 'done' : now > at ? 'late' : now === at ? 'now' : at - now <= 60 ? 'soon' : 'future'}">${stamp(at)} · ${done ? 'Готово' : remaining(at, now)}</span>`;
  }
  function face(now) {
    const night = phase(now) === 'Ночь';
    const icon = night
      ? '<path d="M19.8 15.1a8.8 8.8 0 0 1-11-11 9 9 0 1 0 11 11Z"/><path d="M17 3v6m-3-3h6"/>'
      : '<circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>';
    return `<svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">${icon}</svg>`;
  }
  function summary(d, online = true) {
    if (!d) return 'Игровое время · Ждём данные';
    const { now } = r.clock(d),
      pending = agenda(d).filter((v) => !v.done);
    const count = pending.filter((v) => v.at <= now).length;
    const next = pending[0];
    const text = !online
      ? 'Нет связи · последнее время'
      : count
        ? 'Пора проверить · ' + count
        : next
          ? remaining(next.at, now) +
            ' · ' +
            (next.task ? 'срок задания' : next.private ? 'за ширмой' : 'событие')
          : 'Время и события';
    return `${face(now)}<span><strong>${describe(now)}</strong> <small>${esc(text)}</small></span><span aria-hidden="true">›</span>`;
  }
  function update(button, d, online = true) {
    if (!button) return;
    button.disabled = !d;
    const text = summary(d, online);
    if (button.dataset.caption !== text) {
      button.innerHTML = text;
      const label = 'Время и события · ' + button.textContent.replace('›', '');
      if (d && button.closest('.guide-tools')) {
        const { now } = r.clock(d);
        button.innerHTML = face(now) + '<span>Д' + number(now) + ' · ' + hm(now) + '</span>';
        button.title = label;
      }
      button.setAttribute('aria-label', label);
      button.dataset.caption = text;
      button.dataset.phase = d ? phase(r.clock(d).now) : '';
      button.classList.toggle(
        'cal-urgent',
        !!d && agenda(d).some((v) => !v.done && v.at <= r.clock(d).now),
      );
    }
  }
  function compare(d, put) {
    if (!d.clock) return;
    put('Игровое время', describe(d.clock.now));
    if (d.clock.last !== null) put('Вернуть время', stamp(d.clock.last));
    for (const v of agenda(d))
      put(
        v.task ? 'Срок задания · ' + v.task : 'Событие · ' + v.id,
        [stamp(v.at), v.title, v.private ? 'Только мастеру' : '', v.done ? 'Готово' : '']
          .filter(Boolean)
          .join(' · '),
      );
  }
  window.CalendarTime = {
    number,
    hm,
    stamp,
    phase,
    describe,
    at,
    next,
    remaining,
    agenda,
    timing,
    face,
    summary,
    update,
    compare,
  };
})();
