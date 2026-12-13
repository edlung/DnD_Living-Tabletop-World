// A file contains one role's saved records. The adapter owns every writable key.
(() => {
  const { panel, esc, exclusive, storageKey } = window.AtTable;
  const campaign = 'lighthouse';
  const record = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const fields = (v, keys) =>
    record(v) && Object.keys(v).length === keys.length && keys.every((k) => Object.hasOwn(v, k));
  const entry = (key, value) => [localStorage, storageKey(key), value];
  const valid = (value) => {
    if (!value) throw new Error('Invalid copy');
  };
  function apply(updates) {
    // Read every old value before the first write. Roll back only completed writes.
    const plan = updates
      .map(([store, key, value]) => ({
        store,
        key,
        old: store.getItem(key),
        next: value === null ? null : JSON.stringify(value),
      }))
      .filter((item) => item.old !== item.next);
    const set = ({ store, key }, v) => (v === null ? store.removeItem(key) : store.setItem(key, v));
    const written = [];
    try {
      for (const item of plan) {
        set(item, item.next);
        written.push(item);
      }
    } catch (error) {
      let failed = false;
      for (const item of written.reverse()) {
        try {
          set(item, item.old);
        } catch {
          failed = true;
        }
      }
      if (failed) throw new Error('rollback', { cause: error });
      throw error;
    }
  }
  function capture({ role, snapshot, updates, format }) {
    localStorage.getItem(storageKey(role === 'player' ? 'hero' : 'last'));
    const data = snapshot();
    updates(data);
    return JSON.stringify({ campaign, version: format(data), role, data });
  }
  function open({
    role,
    connected,
    explain,
    blocked,
    snapshot,
    describe,
    updates,
    back,
    latest = false,
    pending = [],
    format = () => 1,
  }) {
    const title = role === 'player' ? 'Лист игрока' : 'Книга мастера';
    const dialog = panel(
      'Резервная копия',
      `<section class="backup">
      <span class="fine">${title} · Маяк Между Ветрами</span>
      <details class="ledger" data-profiles></details><p>${esc(explain)}</p>
      <div data-pending hidden><strong>Незавершённые правки</strong></div>
      <button class="solid" data-export>Скачать копию</button>
      <label class="pick-copy"><span>Выбрать файл для восстановления</span><input aria-label="Восстановить из файла" type="file" accept=".json,application/json" data-import></label>
      <details class="recovery"><summary>История изменений · Восстановление</summary><div data-points></div></details>
      <p role="status" data-backup-status></p>
      <div data-review hidden>
        <p data-file></p><p data-current></p>
        <p data-summary></p><div class="ledger" data-diff></div>
        <p>Текущие данные этой роли будут заменены. Сначала можно скачать их копию.</p>
        <button class="solid" data-restore>Заменить и открыть</button>
        <button class="subtle" data-cancel>Отмена</button>
      </div>
      <button class="paper-action" data-return>Назад</button>
    </section>`,
    );
    const find = (selector) => dialog.querySelector(selector);
    window.TableSlots.controls(find('[data-profiles]'), blocked, connected);
    const input = find('[data-import]'),
      review = find('[data-review]'),
      status = find('[data-backup-status]');
    const restore = find('[data-restore]'),
      cancel = find('[data-cancel]');
    const clear = (message) => {
      input.value = '';
      review.hidden = true;
      status.textContent = message;
      restore.onclick = null;
    };
    const download = find('[data-export]');
    const list = find('[data-pending]');
    if (pending.length) {
      list.hidden = false;
      download.disabled = input.disabled = true;
      input.closest('label').setAttribute('aria-disabled', 'true');
      list.before(status);
      status.textContent = blocked(false);
      for (const item of pending) {
        const button = document.createElement('button');
        button.className = 'paper-action';
        button.textContent = item.label;
        button.onclick = item.edit;
        list.append(button);
      }
    }
    find('[data-return]').onclick = back;
    cancel.onclick = () => {
      clear('Восстановление отменено');
      input.focus();
    };
    const current = () => capture({ role, snapshot, updates, format });
    download.onclick = () => {
      const reason = blocked(false);
      if (reason) {
        status.textContent = reason;
        return;
      }
      try {
        const link = document.createElement('a');
        const url = URL.createObjectURL(new Blob([current()], { type: 'application/json' }));
        link.href = url;
        link.download =
          'lighthouse-' +
          role +
          (window.TableSlots.id ? '-' + (window.TableSlots.id + 1) : '') +
          '.json';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 15000);
      } catch {
        status.textContent = 'Не удалось прочитать сохранения для копии.';
      }
    };
    const reviewCopy = async (file) => {
      clear('');
      if (!file) return;
      const reason = blocked(true);
      if (reason) return clear(reason);
      try {
        if (file.size > 1024 * 1024)
          return clear('Файл больше 1 МБ. Выберите копию стола в формате JSON.');
        input.disabled = true;
        const copy = JSON.parse(await file.text());
        valid(fields(copy, ['campaign', 'version', 'role', 'data']));
        if (copy.campaign !== campaign)
          return clear('Файл другой кампании. Выберите копию «Маяка Между Ветрами».');
        if (copy.role !== role) {
          valid(['master', 'player'].includes(copy.role));
          return clear(
            copy.role === 'master'
              ? 'Файл мастера. Откройте его в книге.'
              : 'Файл игрока. Откройте его в листе героя.',
          );
        }
        if (copy.version !== format(copy.data))
          return clear(
            role === 'player'
              ? 'Файл другой версии. Нужна копия версии 1, 3, 4 или 6.'
              : 'Файл другой версии. Нужна копия версии 1, 2, 3, 4, 5 или 6.',
          );
        const changes = updates(copy.data);
        const before = current();
        find('[data-file]').textContent = file.name + ' · версия ' + copy.version;
        find('[data-current]').textContent = 'Сейчас · ' + describe(JSON.parse(before).data);
        find('[data-summary]').textContent = 'После замены · ' + describe(copy.data);
        window.TableComparison(find('[data-diff]'), role, JSON.parse(before).data, copy.data);
        review.hidden = false;
        cancel.focus();
        restore.onclick = () =>
          void exclusive(() => {
            if (!review.isConnected || review.hidden || !dialog.open) return;
            try {
              const reason = blocked(true);
              if (reason) return clear(reason);
              if (before !== current())
                return clear('Данные изменились. Проверьте их и выберите файл заново.');
              const done = window.TableVault.before('Восстановление копии');
              apply(changes);
              done?.();
              clear('Копия восстановлена');
              location.reload();
            } catch (e) {
              clear(
                e.message === 'rollback'
                  ? 'Не удалось вернуть все значения. Проверьте данные и сохраните копию.'
                  : 'Не удалось записать копию. Прежние данные сохранены.',
              );
            }
          }, false);
      } catch {
        clear('Файл повреждён или имеет неверный формат. Выберите исходную копию JSON.');
      } finally {
        input.disabled = false;
      }
    };
    input.onchange = () => reviewCopy(input.files[0]);
    const points = find('[data-points]');
    window.TableVault.list(points, reviewCopy, !!pending.length);
    dialog.scrollTop = 0;
    if (latest && !pending.length && points.querySelector('button')) {
      points.closest('details').open = true;
      points.querySelector('button').click();
      return;
    }
    (list.querySelector('button') ?? download).focus({ preventScroll: true });
  }
  window.TableBackup = { open, capture, fields, valid, record, entry, apply };
})();
