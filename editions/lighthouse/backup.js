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
  function decodeCopy({ role, format = () => 1, updates }, text) {
    const copy = JSON.parse(text);
    valid(fields(copy, ['campaign', 'version', 'role', 'data']));
    if (copy.campaign !== campaign)
      throw new Error('Файл другой кампании. Выберите копию «Маяка Между Ветрами».');
    if (copy.role !== role) {
      valid(['master', 'player'].includes(copy.role));
      throw new Error(
        copy.role === 'master'
          ? 'Файл мастера. Откройте его в книге.'
          : 'Файл игрока. Откройте его в листе героя.',
      );
    }
    const version = format(copy.data);
    if (copy.version !== version)
      throw new Error(
        'Файл другой версии. Для этих данных нужна копия версии ' +
          version +
          '. Выберите исходный файл из сохранений.',
      );
    return { copy, changes: updates(copy.data) };
  }
  function open(spec) {
    const {
      role,
      connected,
      explain,
      blocked,
      position,
      describe,
      back,
      latest = false,
      pending = [],
      destinations,
    } = spec;
    const player = role === 'player';
    const title = player ? 'Лист игрока' : 'Книга мастера';
    const slots = window.TableSlots;
    const local = window.TableResume;
    const dialog = panel(
      'Сохранения',
      `<section class="backup">
      <p role="status" data-backup-status tabindex="-1"></p>
      <div data-manage>
        <div class="save-identity"><span class="fine">${title}</span>
        <details class="ledger" data-profiles></details></div>
        <div data-pending hidden><strong>Незавершённые правки</strong></div>
        <h3 data-position></h3>
        <div class="save-actions">
          <button class="solid" data-save-here disabled>Сохранить здесь</button>
          <button class="subtle" data-export>Скачать файл</button>
          <label class="pick-copy"><span>Открыть файл</span><input aria-label="Восстановить из файла" type="file" accept=".json,application/json" data-import></label>
        </div>
        <p data-save-hint role="status">Проверяем сохранения…</p>
        <div data-saves></div>
        <p class="save-help">${esc(explain)}</p>
        <p class="save-info">В браузере хранятся две последние копии этой партии. Для другого устройства скачайте файл ${player ? 'игрока' : 'мастера'}. Перед заменой можно всё сверить.</p>
        <details class="recovery"><summary>История изменений этой вкладки</summary><div data-points></div></details>
        <details class="ledger"><summary>Что входит в копию</summary><p data-included></p>
        <p>Черновики, броски и показ на ТВ в копию не входят. При открытии старого файла недостающие разделы вернутся к начальным значениям.</p></details>
        <button class="paper-action" data-return>Назад</button>
      </div>
      <div data-review hidden>
        <h3 data-replace-heading tabindex="-1"></h3>
        <p data-file></p>
        <p data-save-now></p><p data-next-place></p>
        <div class="ledger" data-after></div>
        <div class="ledger" data-diff></div>
        <details class="ledger" data-full-summary>
          <summary>Сводка обеих версий</summary>
          <p data-current></p><p data-summary></p>
        </details>
        <button class="paper-action" data-preserve>Скачать текущие данные</button>
        <div class="save-confirm">
          <button class="subtle" data-cancel>Отмена</button>
          <button class="solid" data-restore>Заменить и открыть</button>
        </div>
      </div>
    </section>`,
    );
    const find = (selector) => dialog.querySelector(selector);
    slots.controls(find('[data-profiles]'), blocked, connected, spec.confirmLeave);
    const input = find('[data-import]'),
      review = find('[data-review]'),
      manage = find('[data-manage]'),
      status = find('[data-backup-status]');
    const restore = find('[data-restore]'),
      cancel = find('[data-cancel]'),
      download = find('[data-export]'),
      list = find('[data-pending]');
    const current = () => capture(spec);
    const selected = () => localStorage.getItem(storageKey(player ? 'hero' : 'last'));
    let revision = 0;
    const message = (text) => {
      if (!status.isConnected || !dialog.open) return;
      status.textContent = text;
      dialog.scrollTop = 0;
    };
    const clear = (text) => {
      revision++;
      input.value = '';
      review.hidden = true;
      manage.hidden = false;
      message(text);
      restore.onclick = null;
      if (text) status.focus({ preventScroll: true });
    };
    function summary() {
      try {
        const data = JSON.parse(current()).data;
        find('[data-position]').textContent = (spec.heading ?? position)(data);
        find('[data-included]').textContent = describe(data);
      } catch {
        find('[data-position]').textContent =
          'Не удалось прочитать данные. Оставьте вкладку открытой.';
      }
    }
    summary();
    if (pending.length) {
      list.hidden = false;
      download.disabled = input.disabled = true;
      input.closest('label').setAttribute('aria-disabled', 'true');
      message(blocked(false));
      for (const item of pending) {
        const button = document.createElement('button');
        button.className = 'paper-action';
        button.textContent = item.label;
        button.onclick = item.edit;
        list.append(button);
      }
    }
    find('[data-return]').onclick = back;
    cancel.onclick = () => clear('Восстановление отменено. Данные не изменились.');
    download.onclick = find('[data-preserve]').onclick = () => {
      const reason = blocked(false);
      if (reason) return message(reason);
      try {
        summary();
        const blob = new Blob([current()], { type: 'application/json' });
        if (blob.size > 1024 * 1024) return message('Копия больше 1 МБ. Сохраните её здесь.');
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.href = url;
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        link.download = `lighthouse-${role}-${slots.id + 1}-${stamp}.json`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 15000);
        message('Проверьте загрузки · ' + link.download);
      } catch {
        message('Не удалось прочитать сохранения для копии.');
      }
    };
    const decode = (text) => decodeCopy(spec, text);
    const active = (token) => revision === token && review.isConnected && dialog.open;
    async function reviewCopy(file) {
      clear('');
      if (!file) return;
      const reason = blocked(true);
      if (reason) return clear(reason);
      const token = revision;
      try {
        if (file.size > 1024 * 1024)
          return clear('Файл больше 1 МБ. Выберите копию стола в формате JSON.');
        const text = await file.text();
        if (!active(token)) return;
        const { copy, changes } = decode(text);
        const changed = blocked(true);
        if (changed) return clear(changed);
        let selection, before;
        try {
          selection = selected();
          before = current();
        } catch {
          return clear('Браузер не прочитал текущие данные. Восстановление остановлено.');
        }
        const now = JSON.parse(before).data;
        const heading = find('[data-replace-heading]');
        heading.textContent = title + ' · ' + slots.label();
        find('[data-save-now]').textContent = 'Сейчас · ' + position(now);
        find('[data-next-place]').textContent = 'После замены · ' + position(copy.data);
        find('[data-full-summary]').open = false;
        find('[data-file]').textContent = file.name + ' · версия ' + copy.version;
        find('[data-current]').textContent = 'Сейчас · ' + describe(now);
        find('[data-summary]').textContent = 'После замены · ' + describe(copy.data);
        window.TableComparison(find('[data-diff]'), role, now, copy.data);
        const target = destinations?.(find('[data-after]'), copy.data);
        manage.hidden = true;
        review.hidden = false;
        restore.disabled = false;
        heading.focus({ preventScroll: true });
        dialog.scrollTop = 0;
        restore.onclick = async () => {
          restore.disabled = true;
          try {
            if (file.unchanged && !(await file.unchanged())) {
              if (active(token)) clear(local.conflict);
              return;
            }
            await exclusive(() => {
              if (!active(token) || review.hidden) return;
              try {
                const reason = blocked(true);
                if (reason) return clear(reason);
                if (before !== current() || selection !== selected()) {
                  summary();
                  return clear('Данные изменились. Проверьте их и выберите копию заново.');
                }
                const done = window.TableVault.before('Восстановление копии');
                apply(changes);
                done?.(before !== JSON.stringify(copy));
                local.restored(role, target?.value);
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
            if (active(token)) clear(local.unavailable);
          } finally {
            if (active(token)) restore.disabled = false;
          }
        };
      } catch (error) {
        if (active(token))
          clear(
            error.message.startsWith('Файл ')
              ? error.message
              : 'Файл повреждён или имеет неверный формат. Выберите исходную копию JSON.',
          );
      }
    }
    input.onchange = () => reviewCopy(input.files[0]);
    const points = find('[data-points]');
    window.TableVault.list(points, reviewCopy, !!pending.length);
    local.mount({
      find,
      role,
      current,
      decode,
      position,
      blocked,
      pending: !!pending.length,
      summary,
      review: reviewCopy,
      message,
    });
    dialog.scrollTop = 0;
    if (latest && !pending.length && points.querySelector('button')) {
      points.closest('details').open = true;
      points.querySelector('button').click();
      return;
    }
    (list.querySelector('button') ?? find('[data-profiles] summary')).focus({
      preventScroll: true,
    });
  }
  window.TableBackup = { open, capture, decodeCopy, fields, valid, record, entry, apply };
})();
