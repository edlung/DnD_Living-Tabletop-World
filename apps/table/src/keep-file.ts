import { markSaved } from './keep.ts';
import { h } from './html.ts';
import { groupName, groupsOf, groupOf, bookOf } from './groups.ts';
import { saveGroupState, saveState } from './packs/state-file.ts';

/**
 * The table's state saved to a file from wherever the DM is — the shelf, and since offline Stage
 * 1540 the book itself: a download named by the day, and the reminder to save falls silent.
 */
export function saveStateToFile(now = new Date(), group?: string): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          group ? saveGroupState(localStorage, group, now) : saveState(localStorage, now),
        ),
      ],
      { type: 'application/json' },
    ),
  );
  link.download = `${group ? 'группа-' + group : 'стол'}-${now.toISOString().slice(0, 10)}.json`;
  link.click();
  window.setTimeout(() => {
    URL.revokeObjectURL(link.href);
  }, 1000);
  if (!group) markSaved(now.getTime());
}

export function chooseExport(id: string, done?: (message: string) => void): void {
  const g = groupsOf(bookOf(id)).find((x) => x.n === groupOf(id));
  const one = saveGroupState(localStorage, id);
  const all = saveState(localStorage);
  const dialog = document.createElement('dialog');
  dialog.className = 'table-export';
  dialog.setAttribute('aria-label', 'Состав файла');
  dialog.innerHTML = h`<form method="dialog"><h2>Что сохранить?</h2>
 <p><b>${g ? groupName(g) : id}</b> · записей ${Object.keys(one.entries).length}. Хиты, письма, бои, журнал и личные заметки мастера. Без кодов подключения. Храните файл у мастера.</p>
 <button type="submit" class="paper-btn is-primary" value="one" autofocus>Только эта группа</button>
 <p>Общая копия · записей ${Object.keys(all.entries).length}. Включает другие группы и коды подключения. Не пересылайте её игрокам.</p>
 <button type="submit" class="paper-btn" value="all">Все столы на устройстве</button>
 <button type="submit" class="paper-btn" value="">Отмена</button></form>`.text;
  dialog.addEventListener(
    'close',
    () => {
      dialog.remove();
      const choice = dialog.returnValue;
      if (choice !== 'one' && choice !== 'all') return;
      saveStateToFile(new Date(), choice === 'one' ? id : undefined);
      done?.(
        choice === 'one'
          ? 'В файл записана только эта группа.'
          : 'Состояние стола сохранено в файл.',
      );
    },
    { once: true },
  );
  document.body.append(dialog);
  dialog.showModal();
}
