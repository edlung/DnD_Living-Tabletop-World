// The same visual controls invoke a local transaction, a request from the
// selected phone, or a master edit. No optimistic changes to quantities.
(() => {
  const { esc, tell } = window.AtTable;
  const rules = window.TradeRules;
  const types = { item: 'Вещи', supply: 'Расходники', ability: 'Личная способность' };
  const filter = `<label class="cargo-filter" hidden>Найти в рюкзаке<input data-search type="search" placeholder="Название вещи" maxlength="100"></label>`;
  function form(abilities = true) {
    return `<form data-new-item>
        <label>Раздел<select name="kind">${Object.entries(types)
          .filter(([k]) => abilities || k !== 'ability')
          .map(([k, v]) => `<option value="${k}">${v}</option>`)
          .join('')}</select></label>
        <label>Название<input name="title" required maxlength="100" placeholder="Например, лунная пыль"></label>
        <label>Количество<input name="amount" type="number" inputmode="numeric" min="0" max="999" value="1" required></label>
        <button class="solid">Добавить</button></form>`;
  }
  function row(item, i) {
    const name = esc(item.name);
    const equip =
      item.kind === 'item' && item.count && (window.TableLAN || !window.TableWindows.linked)
        ? `<button type="button" data-gear-item aria-label="Надеть · ${name}">Надеть</button>`
        : '';
    return `<div class="stock" data-stock="${i}"><strong>${equip}${name}</strong>
      <button data-loss aria-label="Минус один · ${name}" ${item.count ? '' : 'disabled'}>−</button>
      <button data-edit-count aria-label="Изменить количество · ${name}"><output>${item.count}</output></button>
      <button data-gain aria-label="Плюс один · ${name}" ${item.count === 999 ? 'disabled' : ''}>+</button>
      ${item.kind !== 'ability' ? `<button data-send-item class="cargo-give" aria-label="Передать · ${name}" ${item.count ? '' : 'disabled'}>Передать</button>` : '<span></span>'}
      <button data-drop aria-label="Удалить · ${name}">×</button>
      </div>`;
  }
  function bind(area, owner, current, commit, options = {}) {
    const find = (s) => area.querySelector(s);
    const search = find('[data-search]'),
      list = find('[data-items]'),
      add = find('[data-new-item]'),
      exchange = find('[data-exchange]');
    const remote = !!options.ready;
    let pending = false,
      shown,
      version,
      lastKey,
      editing;
    const busy = () => pending;
    const disabled = () => pending || (remote && !options.ready());
    function availability() {
      const offline = disabled();
      for (const region of [list, add, exchange, find('[data-bring]')])
        if (region) {
          region.inert = offline;
          region.toggleAttribute('data-frozen', offline);
        }
      const status = find('[data-stock-status]');
      if (status)
        status.textContent = !window.SheetInventory.connected()
          ? 'Нет связи. Сверьте изменения после подключения.'
          : pending
            ? 'Ждём подтверждения книги…'
            : offline
              ? window.SheetInventory.connected()
                ? 'Рюкзак недоступен. Проверьте выбор героя и связь с книгой.'
                : 'Нет связи. Изменения приостановлены до подключения.'
              : 'Вещи видит мастер. Казна общая. Личные записи только у вас.';
    }
    async function send(change, success, after) {
      if (disabled()) return;
      pending = true;
      availability();
      let error;
      try {
        error = await commit(change);
      } catch {
        error = 'save';
      } finally {
        pending = false;
      }
      if (!area.isConnected || !list.isConnected) return;
      refresh();
      if (error) return tell(rules.errors[error] ?? error);
      after?.();
      tell(success);
    }
    function draw() {
      const { items } = current();
      const term = search.value.trim().toLocaleLowerCase('ru');
      const html = Object.entries(types)
        .map(([kind, title]) => {
          const group = items
            .map((item, i) =>
              item.kind === kind && item.name.toLocaleLowerCase('ru').includes(term)
                ? row(item, i)
                : '',
            )
            .join('');
          return group
            ? `<h4>${kind === 'ability' ? 'Личные записи · без отдыха и связи с книгой' : title}</h4>${group}`
            : '';
        })
        .join('');
      list.innerHTML =
        html ||
        `<p>${term ? 'Ничего не найдено. Измените запрос.' : 'Рюкзак пуст. Добавьте первую вещь.'}</p>`;
      search.parentElement.hidden = items.length < 6 && !search.value;
    }
    function focus(index, attr) {
      find(`[data-stock="${index}"] [${attr}]`)?.focus({ preventScroll: true });
    }
    function edit(line, index, item) {
      editing?.remove();
      const editor = document.createElement('form');
      editor.className = 'cargo-editor';
      editor.innerHTML = `<label>Осталось<input name="amount" type="number" inputmode="numeric" min="0" max="999" required value="${item.count}"></label><button class="solid">Готово</button><button type="button" class="subtle">Отмена</button>`;
      line.after(editor);
      editing = editor;
      const amount = editor.elements.amount;
      amount.focus();
      amount.select();
      editor.querySelector('[type=button]').onclick = () => {
        editor.remove();
        focus(index, 'data-edit-count');
      };
      editor.onsubmit = (e) => {
        e.preventDefault();
        const count = amount.valueAsNumber;
        void send({ type: 'set', version, index, count }, item.name + ' · ' + count, () =>
          editor.remove(),
        );
      };
    }
    list.onclick = (e) => {
      const b = e.target.closest('.stock button');
      if (!b || disabled()) return;
      const line = b.closest('.stock'),
        index = Number(line.dataset.stock),
        item = current().items[index];
      if (!item) return;
      if (b.hasAttribute('data-gear-item')) return window.GearPanel.open({ index, item });
      if (b.hasAttribute('data-send-item')) return controls.pick(index);
      if (b.hasAttribute('data-edit-count')) return edit(line, index, item);
      if (b.hasAttribute('data-drop')) {
        if (window.confirm('Удалить «' + item.name + '» × ' + item.count + ' из рюкзака?'))
          void send({ type: 'drop', version, index }, 'Удалено · ' + item.name);
        return;
      }
      const loss = b.hasAttribute('data-loss');
      const count = item.count + (loss ? -1 : 1);
      void send({ type: 'set', version, index, count }, item.name + ' · ' + count, () =>
        focus(index, loss ? 'data-loss' : 'data-gain'),
      );
    };
    search.oninput = draw;
    add.onsubmit = (e) => {
      e.preventDefault();
      const { title, amount, kind } = add.elements;
      const item = { name: title.value.trim(), kind: kind.value, count: amount.valueAsNumber };
      if (!item.name) {
        title.focus();
        return tell('Укажите название вещи.');
      }
      void send(
        { type: 'add', version, item },
        'Добавлено · ' + item.name + ' × ' + item.count,
        () => {
          title.value = '';
          amount.value = '1';
          if (search.value) {
            search.value = '';
            draw();
          }
          title.focus({ preventScroll: true });
        },
      );
    };
    const controls = window.CargoExchange.mount(area, owner, current, send, options);
    function refresh() {
      const d = current();
      const key = owner(),
        signature = JSON.stringify(d.items);
      if (lastKey !== key || shown !== signature) {
        lastKey = key;
        shown = signature;
        draw();
        controls.items();
      }
      version = d.version;
      controls.money();
      availability();
    }
    return { busy, refresh, send };
  }
  window.CargoView = { bind, form, filter };
})();
