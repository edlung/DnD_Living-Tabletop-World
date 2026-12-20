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
  function open(id, section) {
    const key = storage(id);
    let data = read(key) ?? initial(id);
    if (!valid(data)) return tell('Не удалось открыть рюкзак. Проверьте копию листа.');
    const h = window.GrowthStats.current(id);
    const draft = drafts.get(id);
    const shared = !!window.TableLAN;
    const exchange = window.TableExchange;
    const controller = window.SheetInventory;
    const dialog = panel(
      'Рюкзак и заметки',
      `<section class="ledger satchel cargo">
      <div class="cargo-title"><h3>${esc(h.name)}</h3><button class="paper-action" data-coins-link></button></div>
      ${shared ? '<p class="cargo-hint" data-stock-status role="status"></p><button class="paper-action" data-bring hidden>Перенести вещи с листа в книгу</button>' : '<p class="cargo-hint">Вещи и казна на этом устройстве. Для общего стола войдите по коду мастера.</p>'}
      <camp-link mode="stock"></camp-link><loot-link></loot-link><div class="bag-services"><market-link></market-link><craft-link></craft-link></div>
      <gear-link></gear-link><details><summary>Как вести лист</summary>
      <p>Нажмите характеристику для личного броска. Для общего броска откройте «Кубики» и выберите показ. Здоровье меняйте на листе по решению мастера.</p>
      <p>Здесь хранятся личные записи о способностях. Для учёта применений и отдыха откройте «Способности» на листе или «Силы» внизу.</p>
      <div class="ledger-tools">${h.abilities.map((a) => `<button class="paper-action" data-personal="${a.key}">${rolls.abilities[a.key]} ${signed(a.modifier)} · d20</button>`).join('')}</div></details>
      ${window.CargoView.filter}
      <div data-items></div>
      ${window.CargoView.form()}
      <button class="paper-action" data-powers-link>Способности и отдых</button>
      <details data-exchange></details>
      <details data-speech></details>
      <form data-personal-notes><label>Личные заметки<textarea maxlength="4000" rows="4" placeholder="Зацепки, обещания, детали способностей"></textarea></label>
      <button class="solid">Сохранить заметки</button><button type="button" class="paper-action" data-discard hidden>Отменить правку</button><span role="status"></span></form>
      <button type="button" class="paper-action" data-q-personal>В журнал приключений…</button>
      <button class="paper-action" data-reopen hidden>Перечитать рюкзак</button>
    </section>`,
    );
    const find = (s) => dialog.querySelector(s);
    find('[data-powers-link]').onclick = () => window.SheetPowers.open(id);
    const items = find('[data-items]');
    const area = find('.satchel');
    const note = find('textarea');
    find('[data-q-personal]').onclick = () => {
      const text = note.value.trim();
      window.QuestSheet.open(id, text ? { op: 'note', text } : undefined);
    };
    const message = find('[data-personal-notes] span');
    const reload = find('[data-reopen]');
    note.value = draft?.text ?? data.notes;
    let base = draft?.base ?? data.notes;
    const discard = find('[data-discard]');
    discard.onclick = () => {
      drafts.delete(id);
      open(id, 'notes');
    };
    function typing() {
      if (note.value === data.notes) drafts.delete(id);
      else drafts.set(id, { text: note.value, base });
      discard.hidden = !drafts.has(id);
      message.textContent = drafts.has(id) ? 'Черновик этой вкладки' : 'Сохранено';
      window.PhoneSheet.draft(id);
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
    function view() {
      if (!shared) {
        const purse = exchange.money();
        return {
          items: data.items,
          purse: purse ?? exchange.blank(),
          unavailable: !purse,
          version: 0,
        };
      }
      const group = controller.current(id) ?? {
        items: [],
        version: 0,
        purse: exchange.blank(),
        unavailable: true,
      };
      return {
        ...group,
        items: [...group.items, ...data.items.filter((v) => v.kind === 'ability')],
      };
    }
    function transact(action) {
      if (shared) {
        const kit = controller.current(id);
        if (!kit || !controller.ready(id)) return 'offline';
        if (action.index >= kit.items.length) {
          const at = data.items
            .map((v, i) => (v.kind === 'ability' ? i : null))
            .filter((i) => i !== null);
          action = { ...action, index: at[action.index - kit.items.length] };
        } else if (action.item?.kind !== 'ability') return controller.send(id, action);
      }
      return exchange.transact(id, data, action, (next) => {
        data = next;
      });
    }
    const cargo = window.CargoView.bind(area, () => id, view, transact, {
      ready: shared ? () => controller.ready(id) : null,
      opening: shared ? () => exchange.money()?.coins : null,
      reveal: (node) => window.PhoneSheet.reveal(node, true),
    });
    const local = () => data.items.filter((v) => v.kind !== 'ability');
    const bring = find('[data-bring]');
    if (bring)
      bring.onclick = () => {
        if (
          !window.confirm(
            'Заменить начальные вещи героя в книге вещами с этого устройства? Мастер увидит названия и количество. Снаряжение, его запас и заметки останутся на листе.',
          )
        )
          return;
        void cargo.send({ type: 'import', version: 0, items: local() }, 'Вещи перенесены в книгу');
      };
    function render() {
      cargo.refresh();
      const sheet = window.GrowthStats.current(id);
      for (const b of dialog.querySelectorAll('[data-personal]')) {
        const key = b.dataset.personal;
        b.textContent = rolls.abilities[key] + ' ' + signed(rolls.bonus(sheet, key)) + ' · d20';
      }
      if (bring)
        bring.hidden =
          controller.current(id)?.version !== 0 ||
          JSON.stringify(local()) === JSON.stringify(initial(id).items);
    }
    window.Satchel.refresh = () => {
      if (!area.isConnected || !dialog.open) return;
      if (!shared) {
        const next = read(key) ?? initial(id);
        if (valid(next)) data = next;
      }
      render();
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
          const a = window.GrowthStats.current(id).abilities.find(
            (v) => v.key === b.dataset.personal,
          );
          dialog.close();
          void rolls.play(rolls.create(id, 20, 1, a.modifier, a.key));
        }),
    );
    render();
    dialog.scrollTop = 0;
    window.PhoneSheet.draft(id);
    window.PhoneSheet.satchel(dialog, section);
  }
  window.addEventListener('inventory-change', () => window.Satchel.refresh?.());
  window.addEventListener('storage', () => window.Satchel.refresh?.());
  window.Satchel = {
    extensions: [...extensions, window.TableExchange.extension],
    initial,
    valid,
    open,
    hasDraft: (id) => drafts.has(id),
    pending: () =>
      Array.from(drafts.keys()).map((id) => ({
        label: 'Заметки · ' + heroes[id].name,
        edit: () => open(id, 'notes'),
      })),
  };
})();
