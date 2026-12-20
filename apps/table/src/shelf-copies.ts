import { h } from './html.ts';
import { bringBack, stateCopies, type CopyReason } from './packs/state-copies.ts';

/**
 * The shelf's «Копии стола на этом устройстве» (offline Stage 1540): the copies the device took by
 * itself, each brought back by two presses. Drawn only when there is one.
 */
const REASON: Readonly<Record<CopyReason, string>> = {
  evening: 'перед вечером',
  load: 'перед загрузкой файла',
  restore: 'перед возвратом копии',
  group: 'перед удалением группы',
};

const when = (at: number): string =>
  new Date(at).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });

export async function copiesMarkup(): Promise<string> {
  const copies = await stateCopies();
  if (!copies.length) return '';
  return h`<details class="shelf-copies"><summary>Копии стола на этом устройстве: ${copies.length}</summary>
    <p class="muted">Стол сам запоминает себя перед каждым вечером и перед загрузкой файла — пять последних копий. Они лежат на этом же устройстве и стираются вместе с данными сайта: от этого спасает только файл.</p>
    <ul>${copies.map(
      (copy) =>
        h`<li><span><b>${when(copy.at)}</b> · ${REASON[copy.reason]} · записей: ${Object.keys(copy.state.entries).length}</span>
          <button type="button" class="cast" data-copy="${copy.at}">Вернуть стол</button></li>`,
    )}</ul></details>`.text;
}

/**
 * A press on «Вернуть стол»: the first asks, the second brings the copy back. Answers the words
 * for the shelf's note when the state was replaced, '' when the press only asked, null when the
 * press was not a copy's.
 */
export async function copyPress(target: Element): Promise<string | null> {
  const button = target.closest<HTMLElement>('[data-copy]');
  if (!button) return null;
  if (button.dataset['armed'] !== 'true') {
    button.dataset['armed'] = 'true';
    button.textContent = 'Нажмите ещё раз — стол станет таким, как был тогда';
    return '';
  }
  const at = Number(button.dataset['copy']);
  const count = await bringBack(at);
  return count === null
    ? 'Копия не нашлась.'
    : `Стол возвращён к копии от ${when(at)}. То, каким он был сейчас, тоже осталось среди копий.`;
}
