import { h, icon } from '../html.ts';
import { clearDiary, note, readDiary, saveDiaryToFile } from './diary.ts';
import { summary } from './log.ts';

/**
 * «Дневник для разбора» on the shelf (offline Stage 1660, ADR 0106): how much the device has
 * written down, the file to send after the evening, a word to add for the look, and the diary
 * cleared by two presses. Folded: it is for the evening's end, not for its middle.
 */
const when = (at: number): string =>
  new Date(at).toLocaleString('ru-RU', { day: 'numeric', month: 'long' });

function countLine(): string {
  const { count, errors, since } = summary(readDiary());
  if (!count) return 'Дневник пока пуст.';
  return `Записей: ${String(count)}${since ? ` с ${when(since)}` : ''}, сбоев: ${String(errors)}.`;
}

export function diaryMarkup(): string {
  return h`<details class="shelf-diary"><summary>Дневник для разбора</summary>
    <p class="muted">Это устройство записывает, какие страницы открывались, что нажимали и где случился сбой. Что вы печатаете в книге и карточках, не записывается — только заметки отсюда. Дневник хранится только здесь и никуда не отправляется: после вечера сохраните его в файл и перешлите тому, кто разбирает игру.</p>
    <p class="diary-count" role="status" aria-live="polite">${countLine()}</p>
    <div class="diary-acts">
      <button type="button" class="cast" data-diary-save>${icon('flag')}<span>Сохранить дневник в файл</span></button>
      <button type="button" class="cast" data-diary-clear><span>Очистить дневник</span></button>
    </div>
    <form class="diary-note" data-diary-form>
      <label for="diary-note-text">Заметка к вечеру</label>
      <div class="diary-note-row">
        <input id="diary-note-text" name="note" maxlength="300" autocomplete="off" placeholder="Что было неудобно или непонятно" />
        <button type="submit" class="cast">Добавить</button>
      </div>
    </form>
  </details>`.text;
}

/** Wires the block inside `root`; returns the function that lets it go. */
export function mountDiary(root: HTMLElement): () => void {
  const count = () => {
    const line = root.querySelector<HTMLElement>('.diary-count');
    if (line) line.textContent = countLine();
  };
  const onClick = (event: MouseEvent) => {
    const target = event.target as Element;
    if (target.closest('[data-diary-save]')) {
      saveDiaryToFile();
      count();
      return;
    }
    const clear = target.closest<HTMLElement>('[data-diary-clear]');
    if (!clear) return;
    const words = clear.querySelector('span');
    if (clear.dataset['armed'] === undefined) {
      clear.dataset['armed'] = '';
      if (words) words.textContent = 'Нажмите ещё раз — дневник сотрётся';
      window.setTimeout(() => {
        if (!clear.isConnected) return;
        delete clear.dataset['armed'];
        if (words) words.textContent = 'Очистить дневник';
      }, 5000);
      return;
    }
    delete clear.dataset['armed'];
    if (words) words.textContent = 'Очистить дневник';
    clearDiary();
    count();
  };
  const onSubmit = (event: SubmitEvent) => {
    const form = (event.target as Element).closest<HTMLFormElement>('[data-diary-form]');
    if (!form) return;
    event.preventDefault();
    const field = form.querySelector<HTMLInputElement>('input[name="note"]');
    const text = field?.value.trim() ?? '';
    if (!field || !text) return;
    note('note', text);
    field.value = '';
    count();
    const line = root.querySelector<HTMLElement>('.diary-count');
    if (line) line.textContent = `Заметка добавлена. ${countLine()}`;
  };
  root.addEventListener('click', onClick);
  root.addEventListener('submit', onSubmit);
  return () => {
    root.removeEventListener('click', onClick);
    root.removeEventListener('submit', onSubmit);
  };
}
