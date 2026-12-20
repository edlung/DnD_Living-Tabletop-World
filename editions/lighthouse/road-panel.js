(() => {
  const r = window.RoadRules,
    v = window.RoadView,
    book = window.RoadBook;
  const { esc, tell } = window.AtTable;
  const store = window.TableDrafts.create(
    book ? 'bookRoad' : 'sheetRoad',
    (k, a) =>
      k === 'draft' &&
      Number.isSafeInteger(a?.rev) &&
      a.rev >= 0 &&
      typeof a.sign === 'string' &&
      a.sign.length <= 100 &&
      (a.op === 'start'
        ? ['source', 'name', 'place', 'truth', 'hint', 'kind'].every(
            (key) => typeof a[key] === 'string' && a[key].length <= 320,
          ) &&
          r.skills.includes(a.skill) &&
          r.kinds.includes(a.kind) &&
          (a.dc === '' || Number.isFinite(a.dc))
        : a.op === 'finish' &&
          Number.isSafeInteger(a.id) &&
          typeof a.outcome === 'string' &&
          a.outcome.length <= 240 &&
          (a.minutes === '' || Number.isFinite(a.minutes))),
  );
  const selected = () => document.querySelector('[data-open-quests]')?.dataset.openQuests;
  function connect() {
    if (book)
      return {
        manage: true,
        ready: () => true,
        read: () => {
          const s = window.BookInventory.state();
          return s ? (s.adventure ?? window.QuestRules.fresh()) : null;
        },
        send: async (c) => {
          const err = await window.BookInventory.commit(c.hero ?? 'finn', c);
          if (!err) window.TableLAN?.refresh();
          return err;
        },
      };
    const port = window.NotebookSheet,
      id = selected(),
      local = port.standalone();
    const matches = () => id && id === selected() && local === port.standalone();
    return {
      id,
      local,
      manage: local,
      linked: !local && !window.TableLAN,
      read: () => (matches() ? window.QuestSheet.read(id) : null),
      ready: () => matches() && (local || port.ready(id)),
      lost: () => window.TableLAN && !window.SheetInventory.connected(),
      send: (c) => (local ? window.QuestSheet.save(id, c) : port.send(id, c)),
    };
  }
  function roll(k, skill) {
    const dice = window.TableRolls;
    const bonus = dice.bonus(window.GrowthStats.current(k), skill);
    return { face: dice.create(k, 20, 1, bonus, skill).faces[0], bonus };
  }
  function open() {
    if (document.querySelector('dialog.road[open]')) return;
    const io = connect(),
      dialog = document.createElement('dialog');
    dialog.className = 'road rd-dialog';
    dialog.setAttribute('aria-labelledby', 'rd-title');
    dialog.innerHTML = `<header><h2 id="rd-title">Встречи в пути</h2><button data-road-log>Журнал</button><button aria-label="Закрыть" data-road-close>×</button></header>
 <div class="rd-body"><div data-road-heading></div><div role="status" data-road-status></div><div data-road-content></div></div>`;
    document.body.append(dialog);
    const find = (s) => dialog.querySelector(s),
      root = find('[data-road-content]'),
      status = find('[data-road-status]'),
      tab = find('[data-road-log]');
    let d = io.read(),
      draft = io.manage ? store.get('draft') : null,
      history = false,
      busy = false;
    let message = draft ? 'Открыт черновик.' : '';
    const usable = () => d && io.ready() && !busy;
    const data = () => (d ? r.current(d) : null);
    function read() {
      const form = find('[data-road-form]');
      for (const field of form.elements) {
        if (!field.name) continue;
        draft[field.name] =
          field.type === 'number' && field.value !== '' ? Number(field.value) : field.value;
      }
      store.set('draft', structuredClone(draft));
      update();
    }
    const clean = (s) => s.trim().replace(/\s+/g, ' ');
    function command() {
      if (draft.op === 'finish')
        return {
          type: 'road',
          op: 'finish',
          rev: draft.rev,
          minutes: draft.minutes,
          outcome: clean(draft.outcome),
          clock: window.CalendarRules.clock(d).seq,
          quests: d.seq,
        };
      const { place, sign, skill, kind, dc, truth, hint } = draft;
      return {
        type: 'road',
        op: 'start',
        rev: draft.rev,
        scene: { place: clean(place), sign: clean(sign), skill },
        guide: book ? { kind, dc, truth: clean(truth), hint: clean(hint) } : null,
      };
    }
    function update() {
      const ok = usable();
      const offline = io.lost?.();
      status.textContent = busy
        ? offline
          ? 'Нет связи. Ожидаем ответа книги. Не повторяйте действие.'
          : 'Сохраняем…'
        : !d
          ? 'Проверьте связь или сохранение.'
          : !io.ready()
            ? 'Ждём связь с книгой. Данные могут быть устаревшими.'
            : message;
      if (busy && offline) dialog.scrollTop = 0;
      tab.hidden = !!draft;
      tab.disabled = busy || !d;
      tab.textContent = history ? 'К встрече' : 'Журнал';
      for (const el of root.querySelectorAll('button,input,select,textarea')) el.disabled = !ok;
      if (!draft || !d || !find('[data-road-form]')) return;
      const s = data(),
        changed = s.seq !== draft.rev;
      const canKeep = draft.op === 'start' ? !s.live : draft.id === s.live?.id;
      const conflict = find('[data-road-conflict]');
      const note =
        changed || !canKeep
          ? `<p>Встреча изменилась. ${s.live ? esc(s.live.sign) + ' · Действия ' + v.count(s.live) : 'Сейчас нет встречи.'}</p>${canKeep ? '<button type="button" data-road-sync>Обновить и сверить</button>' : ''}<button type="button" data-road-discard>Открыть текущее</button>`
          : '';
      if (note !== conflict.dataset.note) {
        conflict.dataset.note = note;
        conflict.innerHTML = note;
      }
      const finish = draft.op === 'finish';
      const at = finish ? v.estimate(d, draft.minutes) : true;
      if (finish) find('[data-road-time]').textContent = at ?? r.errors.roadTime;
      find('[data-road-publish]').disabled =
        !ok || changed || !canKeep || !at || !r.command(command(), true);
    }
    function draw(reset = true) {
      const top = dialog.scrollTop,
        s = data();
      const field = find('[name=action]'),
        active = field && field === document.activeElement;
      const oldId = root.dataset.live,
        same = !reset && s?.live && oldId === String(s.live.id);
      const details = same ? [...root.querySelectorAll('details')].map((el) => el.open) : [];
      const battle = find('[data-road-field]')?.value;
      root.dataset.live = s?.live?.id ?? '';
      find('[data-road-heading]').innerHTML = d ? v.heading(d, io) : '';
      root.innerHTML = !s
        ? ''
        : draft
          ? draft.op === 'start'
            ? v.edit(draft)
            : v.finish(s, draft)
          : history
            ? v.history(s)
            : s.live
              ? v.active(s, io)
              : v.overview(s, io);
      if (draft && d) find('[data-road-form]').oninput = read;
      if (same) {
        const next = find('[name=action]');
        if (field && next) {
          next.value = field.value;
          if (active) {
            next.focus({ preventScroll: true });
            next.setSelectionRange(field.selectionStart, field.selectionEnd);
          }
        }
        if (battle && find('[data-road-field]')) find('[data-road-field]').value = battle;
        root.querySelectorAll('details').forEach((el, i) => {
          if (i < details.length) el.open = details[i];
        });
      }
      update();
      dialog.scrollTop = reset ? 0 : top;
    }
    const key = (x) => x && [x.road?.seq, x.clock?.seq, x.weather?.seq, x.seq].join('/');
    function refresh() {
      if (!dialog.open) return;
      if (busy) return update();
      const next = io.read(),
        before = d,
        changed = key(d) !== key(next);
      d = next;
      if (changed) message = '';
      if (changed && (!draft || !d || !before)) draw(false);
      else {
        if (changed) find('[data-road-heading]').innerHTML = v.heading(d, io);
        update();
      }
    }
    function clear() {
      draft = null;
      store.delete('draft');
    }
    function edit(value) {
      draft = value;
      store.set('draft', structuredClone(draft));
      message = '';
      draw();
    }
    function start(value) {
      const place = book && window.SeaChart.current(window.ChartBook.snapshot())?.name;
      edit({
        op: 'start',
        rev: data().seq,
        name: 'Своя ситуация',
        source: '',
        place: place || '',
        sign: '',
        skill: 'perception',
        kind: 'Встреча',
        truth: '',
        hint: '',
        dc: 12,
        ...value,
      });
    }
    async function send(payload) {
      if (!usable()) return;
      const c = { type: 'road', rev: data().seq, ...payload };
      busy = true;
      update();
      let error;
      try {
        error = await io.send(c);
      } catch {
        error = 'localSave';
      }
      busy = false;
      d = io.read();
      if (!error && draft) clear();
      if (!dialog.open) return;
      if (error) message = window.TradeRules.errors[error] ?? r.errors.roadInput;
      else
        message = {
          start: book ? 'Описание отправлено на листы.' : 'Встреча началась.',
          reveal: 'Ситуация раскрыта команде.',
          roll: 'Бросок учтён.',
          reset: 'Можно бросить ещё раз.',
          act: c.action ? 'Действие записано.' : 'Действие отозвано.',
          finish: 'Встреча завершена. Итог в журнале.',
          screen: data()?.live?.screen
            ? 'Описание включено для карты ТВ.'
            : 'Описание снято с карты ТВ.',
        }[c.op];
      if (!error && c.op === 'act' && find('[name=action]')) find('[name=action]').value = '';
      draw(!!error || !['act', 'roll', 'reset'].includes(c.op));
    }
    function answer(op, hero, extra = {}) {
      const p = data().live;
      if (!p) return;
      void send({ op, hero, rev: p.answers[hero].rev, id: p.id, ...extra });
    }
    dialog.onsubmit = (e) => {
      e.preventDefault();
      if (!usable()) return;
      if (e.target.hasAttribute('data-road-reply')) {
        const action = find('[name=action]').value.trim();
        if (action && data().live?.answers[io.id].action !== action)
          answer('act', io.id, { action });
        return;
      }
      if (!draft || find('[data-road-publish]').disabled) return;
      const c = command();
      if (
        c.op === 'finish' &&
        !window.confirm(
          c.outcome + '\n' + v.estimate(d, c.minutes) + '\nЗавершить встречу и записать итог?',
        )
      )
        return;
      void send(c);
    };

    dialog.onclick = (e) => {
      const button = e.target.closest('button');
      if (!button || button.disabled) return;
      const a = button.dataset;
      if ('roadClose' in a && (!busy || io.lost?.())) return dialog.close();
      if (busy) return;
      if ('roadDiscard' in a) {
        clear();
        message = '';
        return draw();
      }
      if ('roadLog' in a || 'roadHistory' in a) {
        history = !history;
        message = '';
        return draw();
      }
      if (!usable()) return;
      const s = data(),
        p = s.live;
      if (draft) {
        if ('roadSync' in a) {
          draft.rev = s.seq;
          read();
          message = 'Сверьте данные перед подтверждением.';
          draw();
          return;
        }
        if ('roadSummary' in a) find('[name=outcome]').value = v.outcomes[a.roadSummary];
        else if ('roadDelay' in a) find('[name=minutes]').value = a.roadDelay;
        else return;
        read();
        return;
      }
      if (!p) {
        if ('roadNew' in a) return start();
        if (!book) return;
        if ('roadChoose' in a) return start(book.pick(Number(find('[data-road-pick]').value)));
        if ('roadDraw' in a) return start(book.draw());
        if ('roadKind' in a) return start(book.draw(Number(a.roadKind)));
        if ('roadTest' in a) {
          const n = book.die(6),
            risk = Number(find('[data-road-risk]').value);
          if (n <= risk) {
            const card = book.draw();
            card.source = 'Риск · ' + n + ' из 6 · ' + card.source;
            start(card);
          } else {
            message = 'Риск · d6 = ' + n + ' · Путь свободен. Встречи нет.';
            update();
            dialog.scrollTop = 0;
          }
        }
        return;
      }
      if ('roadAct' in a) {
        const action = v.actions[a.roadAct];
        answer('act', io.id, { action: p.answers[io.id].action === action ? '' : action });
      } else if ('roadClear' in a) answer('act', io.id, { action: '' });
      else if (a.roadRoll) answer('roll', a.roadRoll);
      else if (
        a.roadReset &&
        window.confirm(r.names[a.roadReset] + ' · Снять результат и разрешить новый бросок?')
      )
        void send({ op: 'reset', hero: a.roadReset });
      else if ('roadEnd' in a)
        edit({ op: 'finish', rev: s.seq, id: p.id, sign: p.sign, minutes: 0, outcome: '' });
      else if ('roadReveal' in a && window.confirm('Показать команде?\n' + r.disclosure(s.guide)))
        void send({ op: 'reveal' });
      else if (
        'roadScreen' in a &&
        (p.screen || window.confirm('Показывать на карте ТВ до конца встречи?\n' + p.sign))
      )
        void send({ op: 'screen' });
      else if ('roadFight' in a) {
        const id = find('[data-road-field]').value;
        dialog.close();
        window.bookBackup.fight(id);
      }
    };
    dialog.onkeydown = (e) => e.stopPropagation();
    dialog.oncancel = (e) => {
      if (busy && !io.lost?.()) e.preventDefault();
    };
    dialog.onclose = () => {
      window.removeEventListener('inventory-change', refresh);
      dialog.remove();
    };
    window.addEventListener('inventory-change', refresh);
    dialog.showModal();
    draw();
  }
  const emblem = `<svg width="30" height="34" viewBox="0 0 32 36" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M16 2 30 18 16 34 2 18Z"/><path d="M16 10v10m0 4v2" stroke-linecap="round" stroke-width="3"/></svg>`;
  class RoadLink extends HTMLElement {
    connectedCallback() {
      this.innerHTML = '<button type="button" aria-haspopup="dialog" aria-live="polite"></button>';
      const b = this.firstChild;
      b.onclick = (e) => {
        e.stopPropagation();
        open();
      };
      this.refresh = () => {
        const io = connect(),
          d = io.read(),
          s = d && r.current(d),
          p = s?.live;
        const mode = this.getAttribute('mode');
        this.hidden = (mode === 'active' && !p) || (mode === 'idle' && !!p);
        b.toggleAttribute('data-road-open', !this.hidden);
        if (this.hidden) return;
        const detail = !d
          ? 'Пока нет данных'
          : !io.ready()
            ? 'Нет связи · последние данные'
            : p
              ? p.reveal || p.sign
              : s.log.length
                ? 'Итог · ' + s.log[0].outcome
                : book
                  ? 'Случайная встреча, засада или опасность'
                  : 'Действия, проверки и итоги';
        const title = p ? 'Идёт встреча · ' + v.count(p) + ' из 3' : 'Встречи в пути';
        const caption = `${emblem}<span><strong>${title}</strong><small>${esc(detail)}</small></span><b aria-hidden="true">›</b>`;
        if (b.dataset.caption !== caption) {
          b.innerHTML = caption;
          b.dataset.caption = caption;
        }
        b.dataset.active = !!p;
        b.disabled = !d;
      };
      window.addEventListener('inventory-change', this.refresh);
      this.refresh();
    }
    disconnectedCallback() {
      window.removeEventListener('inventory-change', this.refresh);
    }
  }
  customElements.define('road-link', RoadLink);
  let last;
  window.addEventListener('inventory-change', () => {
    const io = connect();
    if (io.manage) return;
    const s = io.read()?.road;
    const banner = document.querySelector('road-link[mode=active]');
    const update = s?.live?.reveal || s?.live?.sign || s?.log[0]?.outcome;
    if (
      s &&
      s.seq !== last?.seq &&
      update !== last?.text &&
      !document.querySelector('dialog[open]') &&
      io.ready()
    )
      requestAnimationFrame(() => {
        const box = banner?.getBoundingClientRect();
        if (s.live && box?.height && box.top >= 0 && box.bottom <= window.innerHeight - 60) return;
        if (!document.querySelector('dialog[open]'))
          tell((s.live ? 'Встреча в пути · ' : 'Итог встречи · ') + update.slice(0, 92));
      });
    last = { seq: s?.seq, text: update };
  });
  const pending = () =>
    store.has('draft') && (book || window.NotebookSheet.standalone())
      ? [
          {
            label: 'Встречи в пути',
            edit: () => {
              document.getElementById('panel').close();
              open();
            },
          },
        ]
      : [];
  window.RoadPanel = { open, roll, pending };
})();
