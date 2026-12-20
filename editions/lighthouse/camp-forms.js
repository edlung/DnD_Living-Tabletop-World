(() => {
  const { esc } = window.AtTable,
    r = window.CampRules,
    v = window.CampView,
    btn = v.btn;
  const input = (key, label, max, n, min = 0) =>
    `<label>${label}<input name="${key}" type="number" inputmode="numeric" min="${min}" max="${max}" step="1" required value="${n}"></label>`;
  const check = (key, label, checked) =>
    `<label class="cp-check"><input type="checkbox" name="${key}" ${checked ? 'checked' : ''}>${label}</label>`;
  function start(d, kind, io) {
    const s = r.current(d),
      night = kind === 'long';
    const p = s.plan ?? {
      kind,
      minutes: night ? 480 : 60,
      place: '',
      members: io.local ? [io.id] : r.ids,
      food: night ? 1 : 0,
      water: night ? 1 : 0,
      ease: night ? 1 : 0,
      recover: true,
    };
    return { cycle: s.cycle, value: structuredClone(p) };
  }
  // Retain unfinished number fields or a temporarily empty participant list.
  function valid(k, draft) {
    const p = draft?.value;
    return (
      k === 'plan' &&
      Number.isSafeInteger(draft.cycle) &&
      draft.cycle >= 0 &&
      p &&
      typeof p.place === 'string' &&
      p.place.length <= 100 &&
      Array.isArray(p.members) &&
      p.members.every((k) => r.ids.includes(k)) &&
      ['minutes', 'food', 'water', 'ease'].every((k) => Number.isFinite(p[k]) || p[k] === '') &&
      r.plan({ ...p, place: '', members: ['finn'], minutes: 1, food: 1, water: 1, ease: 1 })
    );
  }
  const number = (field) => (field.value === '' ? '' : Number(field.value));
  function plan(root, draft, io, keep) {
    const p = draft.value;
    root.innerHTML = `<form data-camp-form>
      <div class="cp-line"><h3>${r.kinds[p.kind]}</h3>${btn('discard', 'Отмена')}</div>
      <label>Место для команды · необязательно<input autocomplete="off" name="place" maxlength="100" value="${esc(p.place)}" placeholder="Например, на берегу под соснами"></label>
      ${input('minutes', 'Длительность в минутах', 1440, p.minutes, 1)}
      <div class="cp-row">${btn('time=60', '1 ч')}${btn('time=480', '8 ч')}${btn('time=dawn', 'До утра')}</div>
      <fieldset><legend>Кто отдыхает</legend><div class="cp-group">${r.ids.map((k) => check(k, r.names[k], p.members.includes(k))).join('')}</div></fieldset>
      <div class="cp-line"><h4>На каждого, порций</h4>${btn('free', 'Без расхода')}</div>
      <div class="cp-pair">${input('food', 'Еда', 9, p.food)}${input('water', 'Вода', 9, p.water)}</div>
      ${input('ease', 'Снять усталость · от 0 до 6', 6, p.ease)}
      ${check('recover', 'Восстановить способности · ' + (p.kind === 'short' ? 'короткий отдых' : 'долгий отдых'), p.recover)}
      <div data-camp-preview aria-live="polite"></div>
      <small>${io.local ? 'План остаётся на устройстве.' : 'Команда увидит план и место. При замене плана участники отвечают заново.'} Время и запасы изменятся только после завершения.</small>
      <div data-camp-conflict role="alert"></div>
      <button class="cp-primary" data-camp-publish>${io.local ? 'Сохранить план' : 'Предложить команде'}</button>
    </form>`;
    const form = root.querySelector('form'),
      field = (k) => form.elements.namedItem(k);
    const preview = root.querySelector('[data-camp-preview]'),
      notice = root.querySelector('[data-camp-conflict]');
    function read() {
      p.place = field('place').value.replaceAll('\t', ' ');
      p.members = r.ids.filter((k) => field(k).checked);
      p.recover = field('recover').checked;
      for (const k of ['food', 'water', 'minutes', 'ease']) p[k] = number(field(k));
      keep(draft);
    }
    const value = () => ({ ...p, place: p.place.trim() });
    form.oninput = read;

    return {
      update(state, ready) {
        const s = r.current(state.d),
          current = draft.cycle === s.cycle;
        const ok = r.plan(value());
        preview.innerHTML = ok
          ? v.costs(state.d, value()).html
          : '<p class="cp-notice">Выберите участников и проверьте числа.</p>';
        const save = root.querySelector('[data-camp-publish]');
        save.disabled =
          !ready ||
          !current ||
          !ok ||
          !window.CalendarRules.minute(window.CalendarRules.clock(state.d).now + p.minutes);
        notice.innerHTML = current
          ? ''
          : `<div class="cp-notice">План уже изменён. ${s.plan ? esc(r.title(s.plan)) : 'Сейчас остановка не запланирована.'}${btn('keep', 'Оставить мои правки')}${btn('discard', 'Открыть текущее')}</div>`;
      },
      click(a, d) {
        if (a.campTime) {
          const now = window.CalendarRules.clock(d).now;
          field('minutes').value =
            a.campTime === 'dawn' ? window.CalendarTime.next(now, 6) - now : Number(a.campTime);
        } else if ('campFree' in a) field('food').value = field('water').value = 0;
        else if ('campKeep' in a) draft.cycle = r.current(d).cycle;
        else return;
        read();
      },
      command: () => ({ op: 'plan', value: value() }),
    };
  }

  function supplies(state) {
    return Object.entries(state.bags).flatMap(([id, bag]) =>
      bag.items.flatMap((row, item) =>
        row.kind === 'supply' && row.count
          ? [
              {
                id,
                item,
                version: bag.version,
                count: row.count,
                label: r.names[id] + ' · ' + row.name + ' × ' + row.count,
              },
            ]
          : [],
      ),
    );
  }
  function stock(root, state, io) {
    const choices = supplies(state);
    root.innerHTML = `<h3>Общие припасы</h3><div data-camp-hint></div>
    <form data-camp-stock>
      <div class="cp-row">${btn('operation=add', 'Пополнить')}${btn('operation=take', 'Списать')}</div>
      <div class="cp-pair">${input('food', 'Еда, порций', 9999, 0)}${input('water', 'Вода, порций', 9999, 0)}</div>
      <div class="cp-row">${btn('amount=1', 'По 1')}${btn('amount=3', 'На троих')}${btn('amount=0', 'Сбросить')}</div>
      <div data-camp-total role="status"></div>
      <button class="cp-primary" data-camp-apply></button>
    </form>
    <div class="cp-box"><h3>Из рюкзака</h3>${
      io.linked
        ? '<p>Рюкзак в этом окне отдельный. Для переноса из общего рюкзака войдите по коду.</p>'
        : !choices.length
          ? '<p>Нет доступных расходников. Добавьте в рюкзак предмет типа «Расходники».</p>'
          : `<form data-camp-pack><label>Расходник<select name="item">${choices.map((v, i) => `<option value="${i}">${esc(v.label)}</option>`).join('')}</select></label>
       <div class="cp-pair"><label>Записать как<select name="resource"><option value="food">Еда</option><option value="water">Вода</option></select></label>${input('count', 'Количество', 999, 1, 1)}</div>
       <small>1 предмет = 1 порция. Выбранное количество уйдёт из рюкзака. Название останется личным.</small>
       <button data-camp-transfer>Переложить в запас…</button></form>`
    }</div>
       <div data-camp-restock></div>`;
    const field = (k) => root.querySelector('[name=' + k + ']');
    let add = true;
    const amount = () => ({
      op: 'stock',
      food: number(field('food')),
      water: number(field('water')),
      add,
    });
    return {
      update(next, ready) {
        const s = r.current(next.d),
          c = amount();
        root.querySelector('[data-camp-hint]').innerHTML = v.supplyHint(s);
        const apply = root.querySelector('[data-camp-apply]');
        const valid = r.command({ ...c, type: 'camp', rev: s.seq });
        const a = s.food + (add ? 1 : -1) * c.food,
          b = s.water + (add ? 1 : -1) * c.water;
        const error = !valid
          ? 'Укажите количество порций.'
          : a < 0 || b < 0
            ? r.errors.campEmpty
            : a > 9999 || b > 9999
              ? r.errors.campLimit
              : '';
        root.querySelector('[data-camp-total]').textContent =
          error || 'После записи · ' + r.amount(a, b);
        apply.disabled = !ready || !!error;
        // Keep the text node stable during a press. Replacing it between
        // pointerdown and pointerup can suppress the click in WebKit.
        const caption = add ? 'Добавить в запас' : 'Списать из запаса';
        if (apply.textContent !== caption) apply.textContent = caption;
        for (const b of root.querySelectorAll('[data-camp-operation]'))
          b.setAttribute('aria-pressed', String((b.dataset.campOperation === 'add') === add));
        const stale = JSON.stringify(choices) !== JSON.stringify(supplies(next));
        if (field('item')) {
          const choice = choices[Number(field('item').value)];
          field('count').max = choice.count;
          root.querySelector('[data-camp-transfer]').disabled =
            !ready || stale || !field('count').validity.valid;
        }
        root.querySelector('[data-camp-restock]').innerHTML = stale
          ? '<p>Рюкзак изменился.</p>' + btn('go=stock', 'Обновить список')
          : '';
      },
      click(a) {
        if (a.campOperation) add = a.campOperation === 'add';
        if (a.campAmount) field('food').value = field('water').value = a.campAmount;
      },
      amount,
      pack() {
        const choice = choices[Number(field('item').value)];
        return {
          ...choice,
          command: {
            op: 'pack',
            item: choice.item,
            version: choice.version,
            count: number(field('count')),
            resource: field('resource').value,
          },
        };
      },
    };
  }
  window.CampForms = { start, valid, plan, stock };
})();
