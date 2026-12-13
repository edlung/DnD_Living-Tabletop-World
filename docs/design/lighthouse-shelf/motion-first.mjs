// Standalone companions for the design study. The installed edition is never written to.
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { edition } from '../../../scripts/offline-table/edition.mjs';

const dir = new URL('motion-first/', import.meta.url);
const output = new URL('dist/', dir);
// The three production entry points now share the stage. Only the saved table
// and the window invitations are isolated when previewing the design study.
const files = await edition();
const encoder = (s) => Buffer.from(s);
for (const name of ['common.js', 'windows.js', 'projector.js']) {
  const src = files.get(name).toString();
  if (!src.includes('ltw:offline:')) throw new Error('Review changed edition input ' + name);
  files.set(name, encoder(src.replaceAll('ltw:offline:', 'ltw:motion-first:v1:')));
}
files.set(
  'Начать.txt',
  encoder(`Маяк Между Ветрами · Интерактивный эскиз

Распакуйте папку целиком и откройте index.html в браузере.
Стрелки ← и → меняют сцену. Книга и ширма открываются кнопками на сцене.
Золотые метки ведут к персонажу и материалам. Клавиша Esc возвращает на шаг назад.
Главы и атлас позволяют перейти к другому острову. В журнале остаются решения группы.
Значок ветра останавливает эффекты. Звук включается отдельно.

«Лист игрока» откроет второе окно. Выберите героя, нажмите на характеристику для личной
проверки. Для общего броска откройте «Экран стола», выберите кадр и нажмите «Показать на ТВ».
В «Кубиках» выберите «Всем на ТВ». Окна связаны на одном компьютере.
Файл player.html можно открыть и отдельно. Не передавайте игрокам папку с книгой мастера.

Сохранения эскиза отделены от обычного издания. Проверка концепта не меняет живую игру.
`),
);
for (const [key, data] of files) {
  const path = fileURLToPath(new URL(key, output));
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, data);
}
if (process.argv.includes('--zip')) {
  execFileSync('python3', [fileURLToPath(new URL('package.py', dir))], {
    input: JSON.stringify([...files.keys()]),
    stdio: ['pipe', 'inherit', 'inherit'],
  });
}
process.stdout.write(`Motion study · ${files.size} files · ${fileURLToPath(output)}\n`);
