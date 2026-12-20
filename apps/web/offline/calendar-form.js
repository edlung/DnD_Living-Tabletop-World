(() => {
  const { esc } = window.AtTable,
    r = window.CalendarRules,
    time = window.CalendarTime;
  const drafts = (key) =>
    window.TableDrafts.create(
      key,
      (by, v) =>
        (by === 'dm' || window.QuestRules.heroes.includes(by)) &&
        v &&
        ['event', 'deadline', 'set'].includes(v.op) &&
        ['id', 'rev', 'task', 'version', 'tick'].every(
          (k) => Number.isSafeInteger(v[k]) && v[k] >= 0,
        ) &&
        ['day', 'hm', 'title'].every((k) => typeof v[k] === 'string') &&
        typeof v.private === 'boolean',
    );
  function seed(data, op, io, id = 0) {
    const c = r.clock(data);
    const task = op === 'deadline' ? data.tasks.find((t) => t.id === id) : null;
    const due = task && c.due.find((v) => v.task === id);
    const row = op === 'event' && c.events.find((v) => v.id === id);
    const at = row?.at ?? due?.at ?? (op === 'set' ? c.now : Math.min(c.now + 60, r.max));
    return {
      op,
      rev: op === 'set' ? c.seq : (row?.rev ?? due?.rev ?? 0),
      tick: c.tick,
      id: row?.id ?? 0,
      task: task?.id ?? 0,
      version: task?.rev ?? 0,
      title: row?.title ?? '',
      day: String(time.number(at)),
      hm: time.hm(at),
      private: row?.private ?? (io.by === 'dm' && op === 'event'),
    };
  }
  function edit(main, io, d, { cancel, replace, submit, move }) {
    const $ = (s) => main.querySelector(s);
    const setting = d.op === 'set',
      deadline = d.op === 'deadline',
      event = d.op === 'event';
    const label = setting
      ? 'Установить время'
      : deadline
        ? 'Срок задания'
        : d.id
          ? 'Изменить запись'
          : io.manage
            ? 'Новое событие'
            : 'Напоминание команде';
    const canHide =
      io.by === 'dm' &&
      event &&
      (!d.id || r.clock(io.read()).events.find((v) => v.id === d.id)?.by === 'dm');
    const tasks = () => io.read()?.tasks ?? [];
    const choices = () =>
      tasks()
        .map(
          (t) =>
            `<option value="${t.id}">${esc(t.title)}${window.QuestRules.done(t) ? ' · Готово' : ''}</option>`,
        )
        .join('');
    main.innerHTML = `<form class="i-editor" data-cal-form>
    <div class="i-line"><h3>${label}</h3><button type="button" data-cal-cancel class="paper-action">Отмена</button></div>
    <p data-cal-now class="i-info"></p>
    ${deadline ? `<label>Задание<select required name="task">${choices()}</select></label>` : ''}
    ${event ? `<label>Что произойдёт<input name="title" required maxlength="240" placeholder="Например, встреча у пристани"></label>` : ''}
    <div class="cal-pair">
      <label>День<input name="day" type="number" min="1" max="9999" required step="1" inputmode="numeric"></label>
      <label>Время<input name="hm" type="time" required step="60"></label>
    </div>
    <div class="i-tools cal-when"><button class="paper-action" type="button" data-cal-day="0">Сегодня</button><button class="paper-action" type="button" data-cal-day="1">Завтра</button><button class="paper-action" type="button" data-cal-hour="06:00">06:00</button><button class="paper-action" type="button" data-cal-hour="22:00">22:00</button></div>
    <p data-cal-preview></p>
    ${canHide ? '<label>Кто увидит<select name="visibility"><option value="hidden">Только мастер</option><option value="team">Вся команда</option></select></label>' : ''}
    <p class="i-info" data-cal-explain></p>
    <div role="alert" data-cal-error></div>
    <div class="i-tools"><button data-cal-save class="solid"></button>
      ${deadline && d.rev ? '<button type="button" data-cal-clear class="paper-action">Снять срок</button>' : ''}
      ${event && d.id ? '<button type="button" data-cal-remove class="paper-action">Удалить</button>' : ''}</div></form>`;
    const form = $('[data-cal-form]'),
      field = (k) => form.elements.namedItem(k);
    for (const k of ['title', 'day', 'hm', 'task']) if (field(k)) field(k).value = d[k];
    if (canHide) field('visibility').value = d.private ? 'hidden' : 'team';
    const value = () =>
      /^\d\d:\d\d$/.test(d.hm) && Number.isInteger(Number(d.day))
        ? time.at(d.hm, Number(d.day))
        : NaN;
    function preview() {
      const now = r.clock(io.read()).now,
        at = value();
      $('[data-cal-now]').textContent = 'Сейчас · ' + time.describe(now);
      $('[data-cal-preview]').textContent = r.minute(at)
        ? time.describe(at) + (setting ? '' : ' · ' + time.remaining(at, now))
        : 'Выберите день от 1 до 9999 и время.';
      $('[data-cal-explain]').textContent = io.local
        ? 'Сохранится на этом устройстве.'
        : setting
          ? 'Время изменится у всей команды. События и задания останутся под вашим контролем.'
          : d.private
            ? 'Даже когда наступит срок, событие останется за ширмой.'
            : 'Запись увидят все игроки этой партии.';
      const caption = setting
        ? 'Установить время'
        : deadline
          ? 'Сохранить срок'
          : io.local
            ? 'Сохранить'
            : d.private
              ? 'Сохранить за ширмой'
              : 'Сохранить для команды';
      const save = $('[data-cal-save]');
      if (save.textContent !== caption) save.textContent = caption;
    }
    const keep = () => io.drafts.set(io.by, { ...d });
    function input() {
      if (field('task') && Number(field('task').value) !== d.task) return;
      for (const k of ['title', 'day', 'hm'])
        if (field(k)) {
          d[k] = field(k).value;
          field(k).setCustomValidity('');
        }
      if (canHide) d.private = field('visibility').value === 'hidden';
      keep();
      preview();
    }
    form.oninput = input;
    form.onchange = (e) => {
      if (e.target.tagName === 'SELECT' || e.target.type === 'time') input();
    };
    if (deadline)
      field('task').onchange = () => {
        const id = Number(field('task').value);
        if (id !== d.task && tasks().some((t) => t.id === id))
          replace(seed(io.read(), d.op, io, id));
      };
    form.querySelectorAll('[data-cal-day]').forEach(
      (b) =>
        (b.onclick = () => {
          field('day').value = time.number(r.clock(io.read()).now) + Number(b.dataset.calDay);
          input();
        }),
    );
    form.querySelectorAll('[data-cal-hour]').forEach(
      (b) =>
        (b.onclick = () => {
          field('hm').value = b.dataset.calHour;
          input();
        }),
    );
    $('[data-cal-cancel]').onclick = cancel;
    const request = (at) => ({
      type: 'calendar',
      op: d.op,
      rev: d.rev,
      at,
      ...(event
        ? { id: d.id, title: d.title.trim().replaceAll('\t', ' '), private: d.private }
        : deadline
          ? { task: d.task, version: d.version }
          : {}),
    });
    if ($('[data-cal-clear]'))
      $('[data-cal-clear]').onclick = () => {
        if (window.confirm('Снять срок? Задание и его цели останутся.')) submit(request(null));
      };
    if ($('[data-cal-remove]'))
      $('[data-cal-remove]').onclick = () => {
        if (window.confirm('Удалить эту запись из расписания?'))
          submit({ type: 'calendar', op: 'remove', id: d.id, rev: d.rev });
      };
    form.onsubmit = (e) => {
      e.preventDefault();
      if ($('[data-cal-save]').disabled) return;
      const c = request(value());
      if (!r.command(c, io.manage)) {
        const target = field('title') || field('day');
        target.setCustomValidity(event && !c.title ? 'Введите название.' : r.errors.timeInput);
        target.reportValidity();
        return;
      }
      keep();
      if (setting) {
        move(c.at);
        return;
      }
      if (
        canHide &&
        d.id &&
        d.private &&
        !r.clock(io.read()).events.find((v) => v.id === d.id)?.private &&
        !window.confirm('Убрать из расписания игроков? Участники могли уже прочитать запись.')
      )
        return;
      submit(c);
    };
    return (busy) => {
      const data = io.read(),
        clock = r.clock(data);
      const task = data?.tasks.find((t) => t.id === d.task);
      const row = event
        ? clock.events.find((v) => v.id === d.id)
        : clock.due.find((v) => v.task === d.task);
      const gone = (deadline && !task) || (event && d.id && !row);
      const clash = setting
        ? d.rev !== clock.seq
        : (row?.rev ?? 0) !== d.rev || (deadline && task?.rev !== d.version);
      const changed = d.tick !== clock.tick;
      const err = $('[data-cal-error]');
      err.innerHTML =
        !data || busy
          ? ''
          : gone
            ? r.errors.timeMissing
            : clash
              ? `<b>${r.errors.timeStale}</b><p>${esc([task?.title, row?.title, row ? time.stamp(row.at) : ''].filter(Boolean).join(' · '))}</p><button class="paper-action" type="button" data-cal-reload>Загрузить текущую запись</button>`
              : changed
                ? '<b>Мастер изменил время. Проверьте дату.</b><div class="i-tools"><button type="button" class="paper-action" data-cal-accept>Оставить выбранное время</button></div>'
                : '';
      if ($('[data-cal-reload]'))
        $('[data-cal-reload]').onclick = () => replace(seed(data, d.op, io, d.task || d.id));
      if ($('[data-cal-accept]'))
        $('[data-cal-accept]').onclick = () => {
          d.tick = clock.tick;
          keep();
          replace(d);
        };
      for (const el of form.elements) el.disabled = !!busy;
      for (const el of form.querySelectorAll('[data-cal-save],[data-cal-clear],[data-cal-remove]'))
        el.disabled = !!(busy || !data || gone || clash || changed || !io.ready());
      preview();
    };
  }
  window.CalendarForm = { seed, drafts, edit };
})();
