import { h } from '../html.ts';
import { markSaved } from '../keep.ts';
import { takeCopy } from '../packs/state-copies.ts';
import { loadState, peekState, StateFileError } from '../packs/state-file.ts';
import {
  canKeepByCode,
  cleanCode,
  codeWords,
  myCode,
  putTable,
  TableCodeError,
  takeTable,
} from './table-code.ts';

/**
 * «Стол на сервере» on the shelf (offline Stage 1710, ADR 0109): the table put on the site's
 * server under a code, and taken back by the code on another device — asked first, as a state
 * file is, with the table as it was kept among the device's copies.
 */
export function codeMarkup(): string {
  if (!canKeepByCode()) return '';
  const code = myCode();
  return h`<details class="shelf-code"><summary>Стол на сервере</summary>
    <p class="muted">Копия стола хранится на сервере сайта под кодом. Сервер видит только зашифрованный файл: прочитать его можно лишь с кодом. Запишите код — без него стол не вернуть никому.</p>
    <p class="code-line" role="status" aria-live="polite">${code ? h`Код этого стола: <b class="table-code">${codeWords(code)}</b>` : 'Этот стол ещё не сохранялся на сервере.'}</p>
    <div class="code-acts"><button type="button" class="cast" data-code-put>Сохранить стол на сервере</button></div>
    <form class="code-take" data-code-form>
      <label for="table-code-text">Вернуть стол по коду</label>
      <div class="code-take-row">
        <input id="table-code-text" name="code" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX" />
        <button type="submit" class="cast">Найти</button>
      </div>
      <p class="code-answer" role="status" aria-live="polite"></p>
    </form>
  </details>`.text;
}

export function mountCode(root: HTMLElement, changed: () => void): () => void {
  let waiting: string | null = null;
  const say = (selector: string, html: string) => {
    const line = root.querySelector<HTMLElement>(selector);
    if (line) line.innerHTML = html;
  };
  const onClick = (event: MouseEvent) => {
    const target = event.target as Element;
    if (target.closest('[data-code-put]')) {
      say('.code-line', 'Сохраняем…');
      void putTable()
        .then((code) => {
          markSaved(Date.now());
          say(
            '.code-line',
            h`Стол сохранён на сервере. Код этого стола: <b class="table-code">${codeWords(code)}</b>`
              .text,
          );
          changed();
        })
        .catch((error: unknown) => {
          say(
            '.code-line',
            h`${error instanceof TableCodeError ? error.message : 'Стол не сохранился.'}`.text,
          );
        });
    } else if (target.closest('[data-code-yes]') && waiting) {
      const text = waiting;
      waiting = null;
      void takeCopy('load').then((copied) => {
        try {
          const count = loadState(localStorage, text);
          say(
            '.code-answer',
            h`Стол загружен: ${String(count)} записей.${copied ? ' Прежний остался среди копий стола.' : ''}`
              .text,
          );
        } catch (error) {
          say(
            '.code-answer',
            h`${error instanceof StateFileError ? error.message : 'Стол не прочитался.'}`.text,
          );
        }
        changed();
      });
    } else if (target.closest('[data-code-no]')) {
      waiting = null;
      say('.code-answer', 'Стол на этом устройстве остался как был.');
    }
  };
  const onSubmit = (event: SubmitEvent) => {
    const form = (event.target as Element).closest<HTMLFormElement>('[data-code-form]');
    if (!form) return;
    event.preventDefault();
    const code = cleanCode(form.querySelector<HTMLInputElement>('input[name="code"]')?.value ?? '');
    if (!code) {
      say('.code-answer', 'Код — шестнадцать знаков, как его выдал сервер.');
      return;
    }
    say('.code-answer', 'Ищем…');
    void takeTable(code)
      .then((text) => {
        const { count, saved } = peekState(text);
        waiting = text;
        const day = saved ? ` от ${new Date(saved).toLocaleDateString('ru')}` : '';
        say(
          '.code-answer',
          h`<span>Стол${day}: ${String(count)} записей. Он заменит стол на этом устройстве.</span> <button type="button" class="cast" data-code-yes>Загрузить</button> <button type="button" class="cast" data-code-no>Оставить как есть</button>`
            .text,
        );
      })
      .catch((error: unknown) => {
        say(
          '.code-answer',
          h`${error instanceof TableCodeError || error instanceof StateFileError ? error.message : 'Стол не нашёлся.'}`
            .text,
        );
      });
  };
  root.addEventListener('click', onClick);
  root.addEventListener('submit', onSubmit);
  return () => {
    root.removeEventListener('click', onClick);
    root.removeEventListener('submit', onSubmit);
  };
}
