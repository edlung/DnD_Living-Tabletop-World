// Each hero has an independent notebook. No sheet record enters a roll packet.
(() => {
  const { esc, read, write, panel, tell, exclusive, signed } = window.AtTable;
  const { entry, fields } = window.TableBackup;
  const heroes = window.LighthouseHeroes;
  const rolls = window.TableRolls;
  const drafts = window.TableDrafts.create(
    'notes',
    (id, d) =>
      Object.hasOwn(heroes, id) &&
      [d?.base, d?.text].every((s) => typeof s === 'string' && s.length <= 4000),
  );
  const types = { item: 'Вещи', supply: 'Расходники', ability: 'Способности' };
  const storage = (id) => 'kit-' + id;
  const initial = (id) => ({
    items: [{ name: heroes[id].keepsake, kind: 'item', count: 1 }],
    notes: '',
  });
  const valid = (data) =>
    fields(data, ['notes', 'items']) &&
    typeof data.notes === 'string' &&
    data.notes.length <= 4000 &&
    Array.isArray(data.items) &&
    data.items.length <= 48 &&
    data.items.every(
      (item) =>
        fields(item, ['name', 'kind', 'count']) &&
        typeof item.name === 'string' &&
        item.name.trim() &&
        item.name.length <= 100 &&
        typeof item.kind === 'string' &&
        Object.hasOwn(types, item.kind) &&
        Number.isInteger(item.count) &&
        item.count >= 0 &&
        item.count <= 999,
    );
  const extensions = Object.keys(heroes).map((id) => ({
    key: id,
    snapshot: () => read(storage(id)),
    valid,
    entry: (value) => entry(storage(id), value),
    describe: (data) =>
      heroes[id].name +
      ' · записей в рюкзаке ' +
      data.items.length +
      ' · заметки ' +
      data.notes.length +
      ' зн.',
  }));
  function open(id) {
    const key = storage(id);
    let data = read(key) ?? initial(id);
    if (!valid(data)) return tell('Не удалось открыть рюкзак. Проверьте копию листа.');
    const h = heroes[id];
    const draft = drafts.get(id);
    const dialog = panel(
      'Рюкзак и заметки',
      `<section class="ledger satchel">
      <h3>${esc(h.name)}</h3>
      <p>На этом устройстве у каждого героя свой рюкзак. На ТВ он не виден. В копию листа входят записи всей тройки.</p>
      <details><summary>Как вести лист</summary>
      <p>Нажмите характеристику для личного броска. Для общего броска откройте «Кубики» и выберите показ. Здоровье меняйте на листе по решению мастера.</p>
      <p>Укажите оставшееся количество вещей или применений способности. После отдыха верните их вручную по договорённости с мастером.</p>
      <div class="ledger-tools">${h.abilities.map((a) => `<button class="paper-action" data-personal="${a.key}">${rolls.abilities[a.key]} ${signed(a.modifier)} · d20</button>`).join('')}</div></details>
      <div data-items></div>
      <form data-new-item>
        <label>Раздел<select name="kind">${Object.entries(types)
          .map(([k, v]) => `<option value="${k}">${v}</option>`)
          .join('')}</select></label>
        <label>Название<input name="title" required maxlength="100" placeholder="Например, лунная пыль"></label>
        <label>Осталось<input name="amount" type="number" min="0" max="999" value="1" required></label>
        <button class="subtle">Добавить</button>
      </form>
      <details data-exchange></details>
      <details data-speech></details>
      <form data-personal-notes><label>Личные заметки<textarea maxlength="4000" rows="4" placeholder="Зацепки, обещания, детали способностей"></textarea></label>
      <button class="solid">Сохранить заметки</button><button type="button" class="paper-action" data-discard hidden>Отменить правку</button><span role="status"></span></form>
      <button class="paper-action" data-reopen hidden>Перечитать рюкзак</button>
    </section>`,
    );
    const find = (s) => dialog.querySelector(s);
    const items = find('[data-items]');
    const add = find('[data-new-item]');
    const note = find('textarea');
    const message = find('[data-personal-notes] span');
    const reload = find('[data-reopen]');
    note.value = draft?.text ?? data.notes;
    let base = draft?.base ?? data.notes;
    const discard = find('[data-discard]');
    discard.onclick = () => {
      drafts.delete(id);
      open(id);
    };
    function typing() {
      if (note.value === data.notes) drafts.delete(id);
      else drafts.set(id, { text: note.value, base });
      discard.hidden = !drafts.has(id);
      message.textContent = drafts.has(id) ? 'Черновик этой вкладки' : 'Сохранено';
    }
    note.oninput = typing;
    window.TableSpeech.mount(find('[data-speech]'), id, note);
    if (draft) typing();
    reload.onclick = () => open(id);
    function save(change, after) {
      void exclusive(() => {
        const current = read(key) ?? initial(id);
        if (!valid(current) || JSON.stringify(current.items) !== JSON.stringify(data.items)) {
          reload.hidden = false;
          return tell('Вещи изменились в другом окне. Перечитайте рюкзак.');
        }
        const next = change(current);
        if (!next || !valid(next) || !write(key, next)) return;
        data = next;
        if (!items.isConnected) return;
        render();
        after?.();
      });
    }
    const exchange = window.TableExchange.mount(
      find('[data-exchange]'),
      id,
      () => data,
      (next) => {
        data = next;
        render();
      },
    );
    function render() {
      exchange();
      items.innerHTML = Object.entries(types)
        .map(([kind, title]) => {
          const rows = data.items
            .map((item, index) => {
              if (item.kind !== kind) return '';
              const name = esc(item.name);
              return `<div class="stock" data-stock="${index}"><strong>${name}</strong>
          <button data-loss aria-label="Минус один · ${name}" ${item.count ? '' : 'disabled'}>−</button>
          <output>${item.count}</output>
          <button data-gain aria-label="Плюс один · ${name}" ${item.count === 999 ? 'disabled' : ''}>+</button>
          <button data-drop aria-label="Удалить · ${name}">×</button></div>`;
            })
            .join('');
          return rows
            ? `<h4>${title}${kind === 'ability' ? ' · осталось применений' : ''}</h4>${rows}`
            : '';
        })
        .join('');
      add.querySelector('button').disabled = data.items.length >= 48;
    }
    items.onclick = (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      const index = Number(button.closest('[data-stock]').dataset.stock);
      const drop = button.hasAttribute('data-drop');
      if (drop && !window.confirm('Удалить «' + data.items[index].name + '» из рюкзака?')) return;
      const delta = button.hasAttribute('data-loss') ? -1 : 1;
      save(
        (current) => {
          if (drop) current.items.splice(index, 1);
          else current.items[index].count += delta;
          return current;
        },
        () =>
          items
            .querySelector(`[data-stock="${index}"] [data-${delta < 0 ? 'loss' : 'gain'}]`)
            ?.focus({ preventScroll: true }),
      );
    };
    add.onsubmit = (e) => {
      e.preventDefault();
      const { title, amount, kind } = add.elements;
      if (!title.value.trim()) return title.focus();
      const item = { name: title.value.trim(), kind: kind.value, count: amount.valueAsNumber };
      save(
        (current) => ({ ...current, items: [...current.items, item] }),
        () => {
          title.value = '';
          amount.value = '1';
          title.focus();
          tell('Добавлено · ' + item.name);
        },
      );
    };
    note.form.onsubmit = (e) => {
      e.preventDefault();
      const text = note.value;
      save(
        (current) => {
          if (
            current.notes !== base &&
            current.notes !== text &&
            !window.confirm(
              'В другом окне сохранено «' + current.notes + '». Заменить вашим текстом?',
            )
          )
            return;
          return { ...current, notes: text };
        },
        () => {
          base = text;
          typing();
        },
      );
    };
    dialog.querySelectorAll('[data-personal]').forEach(
      (b) =>
        (b.onclick = () => {
          const a = h.abilities.find((v) => v.key === b.dataset.personal);
          dialog.close();
          void rolls.play(rolls.create(id, 20, 1, a.modifier, a.key));
        }),
    );
    render();
    dialog.scrollTop = 0;
  }
  window.Satchel = {
    extensions: [...extensions, window.TableExchange.extension],
    initial,
    valid,
    open,
    pending: () =>
      Array.from(drafts.keys()).map((id) => ({
        label: 'Заметки · ' + heroes[id].name,
        edit: () => open(id),
      })),
  };
})();
