import { store } from '../html.ts';
import { unsaved } from '../keep.ts';
import { saveStateToFile } from '../keep-file.ts';
import {
  canKeepByCode,
  codeWords,
  myCode,
  putTable,
  TableCodeError,
} from '../remote/table-code.ts';

/**
 * The table saved by itself at an evening's end (offline Stage 1740, ADR 0109): a table that has a
 * code on the server (the shelf's «Стол на сервере») is put there again the moment the DM ends the
 * evening, and the book says so; a table without one is offered the file, as before.
 */
const SERVER_KEY = 'meta:server-saved';

type Toast = (text: string, action?: { label: string; run: () => void }) => void;

export function afterEvening(toast: Toast): void {
  const ended = 'Вечер закончен. Дальше книгу можно читать — в летопись это не попадёт.';
  const code = myCode();
  if (!code || !canKeepByCode()) {
    toast(
      ended,
      unsaved()
        ? {
            label: 'Сохранить в файл',
            run: () => {
              saveStateToFile();
              toast('Игра сохранена в файл.');
            },
          }
        : undefined,
    );
    return;
  }
  toast(`${ended} Сохраняем стол на сервере…`);
  void putTable()
    .then(() => {
      store.set(SERVER_KEY, Date.now());
      toast(`Стол сохранён на сервере под кодом ${codeWords(code)}.`);
    })
    .catch((error: unknown) => {
      toast(error instanceof TableCodeError ? error.message : 'Стол не сохранился на сервере.', {
        label: 'Сохранить в файл',
        run: () => {
          saveStateToFile();
          toast('Игра сохранена в файл.');
        },
      });
    });
}
