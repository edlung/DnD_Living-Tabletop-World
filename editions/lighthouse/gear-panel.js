(() => {
  const r = window.GearRules,
    v = window.GearView,
    errors = window.TradeRules.errors;
  const { esc, tell } = window.AtTable;
  window.GearConnection = window.BagConnection.create({
    prop: 'gear',
    key: 'sheetGear',
    version: r.version,
    label: 'Снаряжение и ремонт',
    r,
    valid: r.valid,
    describe: v.describe,
    mutates: () => true,
    revision: (data, id) => data.people[id]?.log[0].n ?? 0,
    rollback: 'gearRollback',
  });
  const guess = (name) =>
    /брон|доспех|кольчуг|латы|кирас|панцир|куртк/iu.test(name)
      ? 'armor'
      : /щит|факел|фонарь/iu.test(name)
        ? 'hand'
        : /амулет|кольцо|плащ|шлем|сапог|пояс|ожерел/iu.test(name)
          ? 'charm'
          : 'weapon';
  const price = (s) => (s === 'armor' || s === 'charm' ? 'Лён' : 'Медь');
  function open(start) {
    if (document.querySelector('dialog.gear[open]')) return;
    const io = window.GearConnection.connect();
    if (io.linked) return tell('Снаряжение видят мастер и владелец по коду игрока.');
    let by = io.book && r.ids.includes(start?.by) ? start.by : io.id,
      data = io.read(by),
      tab = 'on',
      page = 'main',
      slot = '',
      order,
      notice = '',
      busy = false;
    const dialog = document.createElement('dialog');
    dialog.className = 'gear rd-dialog';
    dialog.setAttribute('aria-labelledby', 'ge-title');
    dialog.innerHTML = `<header><button data-gear-back aria-label="Назад" hidden>‹</button>
 <h2 id="ge-title">Снаряжение</h2><button data-gear-close aria-label="Закрыть">×</button></header>
 <div class="rd-body"><div data-gear-status role="status"></div><div data-gear-root class="rd-deck"></div></div>`;
    document.body.append(dialog);
    const el = (k) => dialog.querySelector('[data-gear-' + k + ']');
    const root = el('root'),
      status = el('status');
    const ready = () => data && !busy && io.ready();
    let level = window.GrowthStats.level(by);
    const person = () => r.row(data?.gear, by);
    const piece = (id) => r.find(person(), id);
    // The book contains all heroes, but a preview spends only this hero's stock.
    const fingerprint = (d) => d && JSON.stringify([d.bag.version, d.bag.items, d.gear.people[by]]);
    const stale = () => order && fingerprint(data) !== order.before;
    function command() {
      const { op, id, index } = order;
      const c = { type: 'gear', op, version: data.bag.version };
      if (op === 'take') c.index = index;
      else c.id = id;
      if (op === 'effect') c.effect = window.EffectEditor.read(root, order.p);
      if (el('slot')) c.slot = el('slot').value;
      if (el('material')) {
        c.max = el('max').valueAsNumber;
        c.material = el('material').value;
      }
      if (el('hp')) c.hp = el('hp').valueAsNumber;
      if (el('qty')) c.amount = el('qty').valueAsNumber;
      return c;
    }
    function preview() {
      const c = command(),
        p = order.p,
        repair = c.op === 'repair';
      const old = r.active(person(), c.slot);
      const qty = c.amount;
      let problem = '',
        lines = [],
        action;
      if (c.op === 'equip' || c.op === 'take') {
        if (old?.id && old.id === c.id) problem = 'Вещь уже здесь. Выберите другое место.';
        if (c.op === 'take') {
          if (!r.command(c)) problem = 'Максимальная прочность от 1 до 99.';
          if (person().pieces.filter((x) => !x.base).length >= r.limit) problem = errors.gearLimit;
          const count = data.bag.items[c.index].count;
          lines.push(
            'В рюкзаке · ' + count + ' → ' + (count - 1),
            'Прочность · ' + (c.max || '—') + ' · Ремонт · ' + c.material,
          );
        }
        if (old && old.id !== c.id)
          lines.push('В запас · ' + v.tag(old) + ' · ' + old.hp + '/' + old.max);
        if (p.on && p.slot !== c.slot) lines.push('Освободится · ' + r.slots[p.slot]);
        lines.push('Надеть · ' + p.name + ' · ' + r.slots[c.slot]);
        action = old ? 'Сменить' : 'Надеть';
      } else if (c.op === 'wear' || repair) {
        const have = r.count(data.bag.items, p);
        const limit = repair ? Math.min(have, p.max - p.hp) : p.hp;
        const valid = Number.isInteger(qty) && qty > 0;
        if (el('all').textContent !== 'Макс. ' + limit) el('all').textContent = 'Макс. ' + limit;
        el('all').disabled = !ready() || !limit || qty === limit;
        el('plus').disabled = !ready() || !limit || qty >= limit;
        el('minus').disabled = !ready() || !valid || qty <= 1;
        if (!valid || qty > (repair ? p.max - p.hp : p.hp))
          problem = repair && p.hp === p.max ? 'Ремонт не нужен.' : errors.gearRange;
        else {
          const after = p.hp + (repair ? qty : -qty);
          lines.push('Прочность · ' + p.hp + ' → ' + after + ' из ' + p.max);
          if (!after)
            lines.push(
              p.on ? 'Сломается и уйдёт в запас.' : 'Сломается. Надеть можно после ремонта.',
            );
          if (repair && !p.hp) lines.push('После ремонта можно надеть из запаса.');
          if (repair && qty > have) problem = errors.gearShort;
        }
        if (repair) {
          lines.push(
            p.material +
              ' · ' +
              have +
              (valid && have >= qty ? ' → ' + (have - qty) : ' в рюкзаке'),
          );
          el('craft').hidden = have >= p.max - p.hp;
        }
        action = (repair ? 'Починить на ' : 'Списать прочность · ') + (valid ? qty : '—');
      } else if (c.op === 'effect') {
        if (!r.command(c, true)) problem = 'Проверьте поправки.';
        else if (window.EffectRules.same(p.effect, c.effect)) problem = 'Пока без изменений.';
        lines.push(window.EffectView.props(c.effect) || 'Убрать все свойства');
        action = 'Сохранить свойства';
      } else if (c.op === 'store') {
        if (!r.available(data.bag.items, p)) problem = errors.full;
        lines.push(
          'В рюкзак · ' + p.name + ' × 1',
          'Учёт прочности прекратится. Вещь можно будет передать, продать или улучшить.',
        );
        if (p.effect) lines.push('Свойства пропадут. Чтобы их сохранить, оставьте вещь в запасе.');
        action = 'Вернуть в рюкзак';
      } else if (c.op === 'stow') {
        lines.push(
          'Освободится · ' + r.slots[p.slot],
          'Вещь сохранит прочность в запасе снаряжения.',
        );
        action = 'Снять в запас';
      } else {
        if (!r.command(c, true))
          problem = 'Укажите максимум от 1 до 99 и прочность от нуля до максимума.';
        else if (c.hp === p.hp && c.max === p.max && c.material === p.material)
          problem = 'Пока без изменений.';
        lines.push(
          'Прочность · ' +
            p.hp +
            '/' +
            p.max +
            ' → ' +
            (Number.isFinite(c.hp) ? c.hp : '—') +
            '/' +
            (c.max || '—'),
          'Ремонт · ' + c.material,
        );
        if (c.hp === 0 && p.on) lines.push('Вещь будет снята.');
        action = 'Записать исправление';
      }
      if (!problem) lines.push(...window.EffectEditor.preview(by, data, c, level));
      const html =
        lines.map((t) => '<div>' + esc(t) + '</div>').join('') +
        (problem ? '<strong>' + esc(problem) + '</strong>' : '');
      if (el('summary').innerHTML !== html) el('summary').innerHTML = html;
      el('confirm').disabled = !!problem || !ready();
      if (el('confirm').textContent !== action) el('confirm').textContent = action;
    }
    function refresh() {
      status.textContent = busy
        ? io.lost?.()
          ? 'Нет связи. Дождитесь ответа книги и проверьте журнал.'
          : 'Сохраняем…'
        : !data
          ? 'Данные недоступны. Проверьте связь и сохранения.'
          : !io.ready()
            ? 'Нет связи с книгой. Показаны последние данные.'
            : notice;
      el('back').hidden = page === 'main';
      el('back').disabled = busy;
      el('close').disabled = busy && !io.lost?.();
      root.inert = !!busy;
      if (busy && io.lost?.()) dialog.scrollTop = 0;
      if (!data) return;
      for (const b of root.querySelectorAll('button,select,input'))
        b.disabled = !ready() || b.hasAttribute('data-unavailable');
      if (page === 'edit' && !stale()) preview();
    }
    function draw() {
      let content = '';
      if (data) {
        const a = person(),
          items = data.bag.items;
        if (page === 'main') content = v.main(a, by, tab, io, data.gear);
        if (page === 'stats')
          content = window.EffectView.details(window.GrowthStats.forGear(by, data.gear, level));
        if (page === 'pick') content = v.picker(a, items, slot);
        if (page === 'detail') content = v.detail(piece(order.id), io.manage);
        if (page === 'edit') {
          content = stale()
            ? `<h3>${esc(order.p.name)}</h3><p>Рюкзак или снаряжение изменились. Сверьте данные перед подтверждением.</p><button data-gear-recheck>Сверить заново</button>`
            : v.editor(order.p, items, order.op) +
              '<div class="ge-summary" data-gear-summary aria-live="polite"></div><button class="rd-main" data-gear-confirm></button>' +
              (order.op === 'repair'
                ? '<button data-gear-craft hidden>Где взять материал · Мастерская</button>'
                : '');
        }
      }
      root.innerHTML =
        (io.book && page !== 'main'
          ? '<strong>' + esc(window.LighthouseHeroes[by].name) + '</strong>'
          : '') + content;
      refresh();
      dialog.scrollTop = 0;
      if (dialog.open)
        root.querySelector('button:not(:disabled),select,input')?.focus({ preventScroll: true });
    }
    function home(text = '') {
      notice = text;
      page = 'main';
      order = null;
      slot = '';
      draw();
    }
    function edit(op, id, index) {
      const item = data.bag.items[index],
        place = slot || guess(item?.name ?? '');
      const p =
        op === 'take'
          ? { name: item.name, slot: place, material: price(place), max: 5, hp: 5 }
          : piece(id);
      if (!p) return home(errors.gearMissing);
      order = {
        op,
        id,
        index,
        p: op === 'equip' && slot && !p.on ? { ...p, slot } : p,
        before: fingerprint(data),
      };
      page = op === 'detail' ? 'detail' : 'edit';
      draw();
    }
    function update() {
      if (!dialog.open || busy) return refresh();
      const current = window.GrowthStats.level(by),
        advanced = JSON.stringify(current) !== JSON.stringify(level);
      level = current;
      const next = io.read(by),
        changed =
          (advanced && ['main', 'stats'].includes(page)) ||
          fingerprint(next) !== fingerprint(data) ||
          (io.book && page === 'main' && next?.gear.seq !== data?.gear.seq);
      data = next;
      if (!changed) return refresh();
      notice = '';
      if (page === 'detail' && (!data || !piece(order.id))) return home(errors.gearMissing);
      const offset = dialog.scrollTop;
      draw();
      if (page === 'stats') dialog.scrollTop = offset;
    }
    async function submit() {
      if (!ready() || stale() || el('confirm').disabled) return;
      const c = command();
      busy = true;
      refresh();
      let error;
      try {
        error = await io.send(by, c, data);
      } catch {
        error = io.local ? 'localSave' : 'save';
      }
      busy = false;
      if (!dialog.open) return;
      const next = io.read(by),
        changed = fingerprint(next) !== fingerprint(data);
      data = next;
      if (error || !data) {
        notice = errors[error] ?? errors.offline;
        if (changed) draw();
        else refresh();
        dialog.scrollTop = 0;
        return;
      }
      const rec = person().log[0];
      tab = rec && piece(rec.id) && !piece(rec.id).on ? 'off' : 'on';
      home(rec ? v.receipt(rec) : 'Сохранено');
    }
    dialog.oninput = (e) => {
      if (page !== 'edit' || stale()) return;
      if (e.target === el('slot') && order.op === 'take' && !order.materialChosen)
        el('material').value = price(el('slot').value);
      if (e.target === el('material')) order.materialChosen = true;
      preview();
    };
    dialog.onchange = (e) => {
      if (e.target === el('hero') && io.book && !busy) {
        by = e.target.value;
        level = window.GrowthStats.level(by);
        data = io.read(by);
        tab = 'on';
        home();
      }
    };
    dialog.onclick = (e) => {
      const button = e.target.closest('button');
      if (!button || button.disabled) return;
      const k = button.dataset;
      if ('gearClose' in k) return dialog.close();
      if ('gearBack' in k) return home();
      if (!ready()) return;
      notice = '';
      if ('gearStats' in k) {
        page = 'stats';
        return draw();
      }
      if ('effectPreset' in k) {
        window.EffectEditor.preset(root, k.effectPreset);
        return preview();
      }
      if ('gearEffect' in k && io.manage) return edit('effect', Number(k.gearEffect));
      if ('weapon' in k || 'attack' in k) {
        const prepared = window.EffectRolls.prepare(by, k);
        if (!prepared) return;
        dialog.close();
        if (io.book) window.CombatDesk.weapon(by, prepared);
        else window.SheetWeapons.open(prepared);
        return;
      }
      if ('gearTab' in k) {
        tab = k.gearTab;
        return home();
      }
      if ('gearPick' in k || 'gearBag' in k) {
        slot = k.gearPick ?? '';
        page = 'pick';
        return draw();
      }
      if ('gearRecheck' in k) {
        const { op, id, index, p } = order;
        if (
          op === 'take' &&
          (data.bag.items[index]?.name !== p.name ||
            data.bag.items[index].kind !== 'item' ||
            !data.bag.items[index].count)
        )
          return home('Вещи изменились. Выберите предмет заново.');
        const now = piece(id);
        if (
          op !== 'take' &&
          (!now ||
            now.name !== p.name ||
            (op === 'stow' && !now.on) ||
            (op === 'equip' && !now.hp) ||
            (op === 'store' && now.hp !== now.max) ||
            (op === 'wear' && !now.hp))
        )
          return home('Состояние изменилось. Проверьте вещь.');
        return edit(op, id, index);
      }
      if ('gearConfirm' in k) return void submit();
      if ('gearCraft' in k) return window.CraftPanel.open({ by, material: order.p.material });
      if ('gearTake' in k) return edit('take', null, Number(k.gearTake));
      for (const op of ['detail', 'equip', 'stow', 'store', 'repair', 'wear', 'adjust']) {
        const attr = 'gear' + op[0].toUpperCase() + op.slice(1);
        if (attr in k) return edit(op, Number(k[attr]));
      }
      if ('gearAll' in k || 'gearMinus' in k || 'gearPlus' in k) {
        const field = el('qty'),
          p = order.p;
        const max = order.op === 'wear' ? p.hp : Math.min(p.max - p.hp, r.count(data.bag.items, p));
        field.value =
          'gearAll' in k
            ? max
            : Math.max(1, Math.min(max, (field.valueAsNumber || 0) + ('gearMinus' in k ? -1 : 1)));
        preview();
      }
    };
    dialog.onkeydown = (e) => e.stopPropagation();
    dialog.oncancel = (e) => {
      if (busy && !io.lost?.()) e.preventDefault();
    };
    dialog.onclose = () => {
      window.removeEventListener('inventory-change', update);
      dialog.remove();
    };
    window.addEventListener('inventory-change', update);
    if (
      start?.item &&
      data &&
      JSON.stringify(start.item) === JSON.stringify(data.bag.items[start.index])
    )
      edit('take', null, start.index);
    else if (start?.stats) {
      page = 'stats';
      draw();
    } else home(start?.item ? errors.conflict : '');
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  window.GearPanel = { open };
})();
