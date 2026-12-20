(() => {
  const { esc } = window.AtTable,
    r = window.CalendarRules,
    t = window.CalendarTime,
    form = window.CalendarForm;
  const { actor } = window.QuestForm;
  const button = (attr, label, solid = false) =>
    `<button type="button" class="${solid ? 'solid' : 'paper-action'}" ${attr}>${esc(label)}</button>`;
  const filters = {
    active: 'Ближайшие',
    today: 'Сегодня',
    late: 'Пора и просрочено',
    task: 'Сроки заданий',
    event: 'События',
    hidden: 'За ширмой',
    done: 'Завершены',
    all: 'Все записи',
  };
  function matches(v, key, now) {
    if (key === 'all') return true;
    if (key === 'done') return v.done;
    if (v.done) return false;
    if (key === 'today') return t.number(v.at) === t.number(now);
    if (key === 'task') return !!v.task;
    if (key === 'late') return v.at <= now;
    if (key === 'hidden') return v.private;
    return key !== 'event' || !v.task;
  }
  function card(v, now, io) {
    const can = !v.task && r.canEdit(v, io.by, io.local);
    const label = v.task
      ? 'Задание'
      : v.private
        ? 'Только мастер'
        : v.by === 'dm' || io.local
          ? 'Событие'
          : 'Напоминание';
    const tools = v.task
      ? button(`data-cal-task="${v.task}"`, 'К заданию') +
        (io.manage ? button(`data-cal-due="${v.task}"`, 'Изменить срок') : '')
      : can
        ? button(
            `data-cal-mark="${v.id}"`,
            v.done ? 'Вернуть' : 'Отметить',
            !v.done && v.at <= now,
          ) + button(`data-cal-edit="${v.id}"`, 'Изменить')
        : '';
    return `<article class="i-detail cal-item" ${v.task ? `data-cal-deadline="${v.task}"` : `data-cal-event="${v.id}"`}>
     <div class="i-line"><span class="i-badge" data-private="${!!v.private}">${label}</span>
     <small>${esc(actor(v.task ? v.owner : v.by))}</small></div>
     <h4>${esc(v.title)}</h4>
     ${t.timing(v.at, now, v.done)}
     ${tools ? `<div class="i-tools">${tools}</div>` : ''}
     </article>`;
  }
  function header(c, io, rows) {
    const now = c.now,
      p = t.phase(now),
      minute = now % r.day;
    const next = rows.find((v) => !v.done && v.at > now);
    const count = rows.filter((v) => !v.done && v.at <= now).length;
    const until = [6, 12, 18, 22].find((h) => h * 60 > minute) ?? 6;
    const boundary = t.next(now, until);
    return `<div class="cal-face" data-phase="${p}">
     <div class="cal-head">${t.face(now)}<span>День ${t.number(now)} · ${p}</span><strong>${t.hm(now)}</strong></div>
     <div class="cal-band" aria-hidden="true"><span style="left:${(minute / r.day) * 100}%"></span></div>
     <div class="cal-hours" aria-hidden="true"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
     ${boundary <= r.max ? `<div class="cal-transition">${t.phase(boundary)} · ${t.hm(boundary)} · ${t.remaining(boundary, now).toLowerCase()}</div>` : ''}
   </div><weather-link></weather-link><camp-link></camp-link><road-link></road-link>
   ${
     io.manage
       ? `<div class="i-tools cal-step">
     ${button('data-cal-plus="10"', '+10 мин', true)}${button('data-cal-plus="60"', '+1 ч', true)}
     ${button('data-cal-at="6"', 'К утру · 06:00')}${button('data-cal-at="22"', 'К ночи · 22:00')}
     ${button('data-cal-set', 'Установить…')}
     ${c.last !== null ? button('data-cal-undo', 'Вернуть · ' + t.stamp(c.last)) : ''}
     </div>`
       : `<p class="i-info">Часы переводит мастер. Напоминания видны всей команде.</p>`
   }
   <div class="i-tools cal-actions">${button('data-cal-add', io.manage ? '+ Событие' : '+ Напоминание', true)}
   ${io.manage ? button('data-cal-deadlines', io.read().tasks.length ? 'Срок задания' : 'К заданиям') : ''}
   ${io.manage && next ? button(`data-cal-next="${next.at}"`, 'До ' + t.hm(next.at) + ' · день ' + t.number(next.at)) : ''}</div>
   ${count ? button('data-cal-alert', 'Пора проверить · ' + count) : ''}`;
  }
  function mount(area, io, seed) {
    const dialog = area.closest('dialog');
    area.innerHTML =
      '<div class="notebook calendar"><div data-cal-status role="status"></div><div data-cal-main></div></div>';
    const box = area.firstChild,
      main = box.lastChild,
      $ = (s) => box.querySelector(s);
    let data = io.read(),
      editor,
      busy = false,
      filter = 'active',
      query = '',
      message = '';
    function reveal() {
      if (box.isConnected)
        dialog.scrollTop +=
          box.getBoundingClientRect().top -
          dialog.getBoundingClientRect().top -
          dialog.querySelector('.panel-head').offsetHeight -
          10;
    }
    function status() {
      $('[data-cal-status]').textContent = !data
        ? io.unavailable
        : busy
          ? 'Сохраняем…'
          : !io.ready()
            ? 'Нет связи с книгой. Время может отставать. Дождитесь подключения.'
            : message;
      if (!editor)
        for (const b of main.querySelectorAll('button'))
          b.disabled =
            busy ||
            (!io.ready() && !b.hasAttribute('data-cal-alert') && !b.hasAttribute('data-cal-task'));
    }
    function results(rows) {
      const now = r.clock(data).now,
        q = window.QuestRules.normalize(query);
      const list = rows.filter(
        (v) =>
          matches(v, filter, now) &&
          window.QuestRules.normalize(
            [v.title, actor(v.task ? v.owner : v.by), t.stamp(v.at)].join(' '),
          ).includes(q),
      );
      $('[data-cal-results]').innerHTML =
        list.map((v) => card(v, now, io)).join('') ||
        `<p class="i-empty">${!q && filter === 'active' ? 'Нет предстоящих событий и открытых сроков.' : 'Записей не найдено. Измените поиск или фильтр.'}</p>`;
      status();
    }
    function draw(reset = true) {
      const input = $('[data-cal-search]'),
        focus =
          input && document.activeElement === input
            ? [input.selectionStart, input.selectionEnd]
            : null;
      const top = dialog.scrollTop;
      if (!data) {
        main.innerHTML = '';
        status();
        return;
      }
      const c = r.clock(data),
        rows = t.agenda(data);
      const options = Object.entries(filters)
        .filter(([k]) => k !== 'hidden' || io.by === 'dm')
        .map(
          ([k, title]) =>
            `<option value="${k}" ${k === filter ? 'selected' : ''}>${title} · ${rows.filter((v) => matches(v, k, c.now)).length}</option>`,
        );
      main.innerHTML =
        header(c, io, rows) +
        `<div class="i-filter">
       <select data-cal-filter aria-label="Что показать в расписании">${options.join('')}</select>
       <input type="search" data-cal-search aria-label="Поиск по расписанию" placeholder="Событие, герой, срок…" value="${esc(query)}">
       </div><div class="i-list" data-cal-results></div>`;
      const search = $('[data-cal-search]');
      search.oninput = () => {
        query = search.value;
        results(rows);
      };
      $('[data-cal-filter]').onchange = (e) => {
        filter = e.target.value;
        results(rows);
      };
      results(rows);
      if (focus) {
        search.focus({ preventScroll: true });
        search.setSelectionRange(...focus);
      }
      if (reset) reveal();
      else dialog.scrollTop = top;
    }
    function begin(d) {
      message = '';
      editor = form.edit(main, io, d, {
        submit,
        move,
        cancel: () => {
          io.drafts.delete(io.by);
          editor = null;
          draw();
        },
        replace: (next) => {
          io.drafts.set(io.by, next);
          begin(next);
        },
      });
      editor(busy);
      status();
      reveal();
    }
    function move(at, undo = false) {
      const c = r.clock(data);
      if (!r.minute(at) || c.now === at) {
        message =
          c.now === at ? 'Это время уже установлено.' : 'Выберите время в пределах 9 999 дней.';
        status();
        reveal();
        return;
      }
      const crossed = t.agenda(data).filter((v) => !v.done && v.at > c.now && v.at <= at);
      if (undo || at < c.now || at - c.now >= 720 || crossed.length) {
        const notice = crossed.length
          ? '\nНаступит срок · ' +
            crossed.length +
            '\n' +
            crossed
              .slice(0, 3)
              .map((v) => t.stamp(v.at) + ' · ' + v.title.slice(0, 72))
              .join('\n')
          : '';
        if (
          !window.confirm(
            'Перевести часы?\n' +
              t.stamp(c.now) +
              ' → ' +
              t.stamp(at) +
              notice +
              '\nСостояние событий и заданий не изменится.',
          )
        )
          return;
      }
      void submit(
        undo
          ? { type: 'calendar', op: 'undo', rev: c.seq }
          : { type: 'calendar', op: 'set', rev: c.seq, at },
      );
    }
    async function submit(c) {
      if (!io.ready() || busy) return;
      const sent = io.drafts.get(io.by);
      busy = true;
      editor?.(true);
      status();
      const error = await io.send(c);
      busy = false;
      data = io.read();
      if (error) {
        message =
          error === 'offline'
            ? 'Нет подтверждения. Сверьте расписание после подключения.'
            : (window.TradeRules.errors[error] ?? r.errors.timeInput);
        if (editor) {
          editor(false);
          status();
        } else draw(false);
        reveal();
        return;
      }
      if (io.drafts.get(io.by) === sent) io.drafts.delete(io.by);
      editor = null;
      if (!box.isConnected) return;
      const moved = c.op === 'set' || c.op === 'undo';
      message = moved
        ? 'Часы переведены · ' + t.describe(r.clock(data).now)
        : c.op === 'remove'
          ? 'Событие удалено.'
          : c.op === 'mark'
            ? c.done
              ? 'Отмечено. Вернуть запись можно в «Завершены».'
              : 'Снова в расписании.'
            : c.at === null
              ? 'Срок снят.'
              : c.private
                ? 'Сохранено за ширмой.'
                : io.local
                  ? 'Сохранено на устройстве.'
                  : 'Расписание обновлено.';
      if (moved || c.op === 'event' || c.op === 'deadline') {
        filter = 'active';
        query = '';
      }
      draw(c.op !== 'mark');
    }
    main.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b || editor || busy || !data || b.disabled) return;
      const k = b.dataset,
        c = r.clock(data);
      message = '';
      if (k.calPlus) return move(c.now + Number(k.calPlus));
      if (k.calAt) return move(t.next(c.now, Number(k.calAt)));
      if (k.calNext) return move(Number(k.calNext));
      if ('calUndo' in k) return move(c.last, true);
      if ('calSet' in k) return begin(form.seed(data, 'set', io));
      if ('calAdd' in k || k.calEdit) return begin(form.seed(data, 'event', io, Number(k.calEdit)));
      if ('calDeadlines' in k || k.calDue) {
        const task =
          Number(k.calDue) ||
          data.tasks.find((v) => !window.QuestRules.done(v))?.id ||
          data.tasks[0]?.id;
        if (!task) return io.quests();
        return begin(form.seed(data, 'deadline', io, task));
      }
      if (k.calMark) {
        const row = c.events.find((v) => v.id === Number(k.calMark));
        if (row)
          void submit({ type: 'calendar', op: 'mark', id: row.id, rev: row.rev, done: !row.done });
      }
      if (k.calTask) return io.quests({ jump: Number(k.calTask) });
      if ('calAlert' in k) {
        filter = filter === 'late' ? 'active' : 'late';
        query = '';
        draw(false);
        $('[data-cal-results]').scrollIntoView({ block: 'nearest' });
      }
    };
    const refresh = () => {
      if (!box.isConnected) return window.removeEventListener('inventory-change', refresh);
      const next = io.read(),
        change = next?.seq !== data?.seq || next?.clock?.seq !== data?.clock?.seq;
      data = next;
      if (change && !busy) message = '';
      if (editor) {
        editor(busy);
        status();
      } else if (change) draw(false);
      else status();
    };
    window.addEventListener('inventory-change', refresh);
    dialog.addEventListener(
      'close',
      () => window.removeEventListener('inventory-change', refresh),
      { once: true },
    );
    const saved = io.drafts.get(io.by);
    if (data && saved) {
      begin(saved);
      message = 'Открыт незавершённый черновик.';
      status();
    } else if (data && io.manage && seed?.task && data.tasks.some((v) => v.id === seed.task))
      begin(form.seed(data, 'deadline', io, seed.task));
    else draw();
  }
  window.CalendarView = { mount };
})();
