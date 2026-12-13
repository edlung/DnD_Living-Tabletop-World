# Маяк Между Ветрами · Проверка концепта

Запрос от 11 декабря 2026. [Ограничения](../work-orders/MOTION_FIRST_CONCEPT_2026-12-11.md) и [демонстрация](../docs/design/lighthouse-shelf/motion-first/README.md). Изолированный вариант локального издания. Стадии 940 и 950, сервер, права на игру, обычная сборка, слияние и публикация за пределами работы. Решение о принятии дизайна остаётся за владельцем.

Основа — рабочее дерево ветки `claude/campaign-text-dnd` при HEAD `559d0ec723c122b34a8732133678f146d2082d61`. В нём уже были изменения самого издания, данных и движка. Для сборки использованы локальные версии. Из ранее изменённых документов в рамках концепта дополнен только `docs/AI_CONTEXT_MAP.md`. После исключения двух добавленных строк исходный SHA-256 сохранён.

## Что проверено

- Сборка из текущего `edition.mjs` с проверкой SHA-256 и времени открытия десяти иллюстраций. Контроль ZIP по списку разрешённых имён, целостность, ссылки HTML и сравнение с собранными файлами. В полном архиве 101 файл, в переносимом архиве игрока 42. Приватные данные книги и ведущего во второй комплект не входят. Пакет мастера предназначен только для ведущего.
- В симуляции DOM из распакованной сборки пройдены 36 сцен и по три панели на сцену, чтение, проверка с модификатором, навигация по главам и карте, возврат к закладке, клавиатура, жест, выбор героя, здоровье, 6 характеристик и 18 навыков. Проверена личная аудитория по умолчанию. В имитации окна показа выбор карты до подтверждения оставил предыдущий кадр, переключение между боем и картой сохранило очередь, скрытие перевело ТВ в ожидание.
- При попытке вставить HTML в запись журнала отображается текст. Неверные кадры и неполные записи броска отклонены. Скрипты книги отсутствуют на экранах игрока и ТВ, на ТВ также отсутствуют данные героев. Новые записи не меняют ключи основного издания. На крайних сценах недоступна навигация за границы книги.
- В отрисовке самого интерфейса измерены 1380 композиций на 23 размерах, от 320 до 2560 пикселей по ширине. Исправлены пересечения кнопок на планшете, тесные подписи глав и отступы для римских цифр. Повторный прогон не выявил пересечений зон нажатия или выхода подписей за внешнюю границу. Сравнение пикселей подтверждает неподвижность сцены при уменьшенном движении и изменение кадров при обычном режиме. Отдельно проверено раскрытие из карточки.
- В локальном движке проверены неподвижные d4, d6, d8, d20 и анимированный d20. Видеопример смонтирован из отрисовки сцен и слоя физики с заранее выбранным результатом 17. Проверены декодирование и кадры переходов, 630 кадров H.264, 1920 × 1080, 30 кадров/с, 21 секунда, звук AAC. Кнопки и подпись результата броска в видео воспроизведены отдельно.
- ESLint и Prettier для новых исходников, проверка размера контекста и 20 тестов в пяти файлах из набора Lighthouse прошли.

## Ограничения и воспроизведение

`pnpm validate` при первой попытке остановился на несовпадении настройки pnpm с установленной папкой зависимостей. Зависимости не переустанавливались. С `pnpm_config_verify_deps_before_run=warn pnpm validate` проверка остановилась на форматировании ранее существовавшего `output/playtest-21c57d4e-lighthouse/REPORT.md`. В заключительном прогоне Prettier отметил тот же файл и ещё три файла в `output/playtest-2026-12-11/` — `JOURNAL.md`, `REPORT.md` и `results.json`. Эти материалы других проверок оставлены без изменений. Общего результата PASS нет.

Chromium и WebKit не удалось запустить в изолированной среде macOS. Реальная раскладка DOM, обмен данными между окнами браузера, системное разрешение всплывающих окон, скорость на физических устройствах и второй дисплей остаются непроверенными. Моделирование DOM и отрисовка Canvas не заменяют приёмку игры за столом. До внедрения стоит проверить их на устройствах владельца, включая переключения «показать → скрыть» в момент броска и чтение длинных страниц в Safari.

Для повторения локальных проверок из корня проекта нужны зависимости, указанные в описании демонстрации.

```sh
node docs/design/lighthouse-shelf/motion-first.mjs --zip
node docs/design/lighthouse-shelf/motion-check.mjs
node docs/design/lighthouse-shelf/motion-layout.mjs
node_modules/.bin/eslint docs/design/lighthouse-shelf/motion-*.mjs docs/design/lighthouse-shelf/motion-first/*.js --max-warnings=0
node scripts/context-budget/cli.ts
node_modules/.bin/vitest run --project unit scripts/lighthouse tests/ui-kit/lighthouse-dice-recordings.test.ts
```

## SHA-256

Снимок затронутых файлов и локальных входных данных. Контрольные суммы относятся к версии демонстрации, которую проверяли.

```text
bcd8070db372df7e776f2f2ca13f01815a19945022d08f0612d50d0a8283d572  docs/AI_CONTEXT_MAP.md
e70390f67aa3c452f3ed5b56df25adfa7e8d967102fdd49d315191b0b549b407  docs/design/lighthouse-shelf/motion-check.mjs
94deff862cac5d0c2e2d8610162100a79f6ace65e1942a78205b9a19f78f597d  docs/design/lighthouse-shelf/motion-first/AGENTS.md
a8d60000417148aa762f348f8d3660c0b502695fe36edf2ee8974b0c9b776329  docs/design/lighthouse-shelf/motion-first/README.md
3fa3d58a649c1b1e3363c63ef0eeb686c48c13b4384d51b7c227ea17c903a2d6  docs/design/lighthouse-shelf/motion-first/air.js
e588047b68f6e369ab8c7dcc1e807d74cb41551467ef9be59b34358739fc69ac  docs/design/lighthouse-shelf/motion-first/atlas.js
88576f6bdf3cf187ca9306f08c8f62c07a9b09babd0a94b2bf2995a54e8b7a4e  docs/design/lighthouse-shelf/motion-first/companions.js
fd8ce059e0f926f3db6114d08fcfc8134525b6e0e00b8417bf3d157b2192da7c  docs/design/lighthouse-shelf/motion-first/crew.css
750215e2d6c047200523665365fc303c5edc5075f49301d98e7b743a8186963e  docs/design/lighthouse-shelf/motion-first/desk.js
c51ff35cce8c48a790a5d1956e1c1e4d1bed0b875677d7275b134638bfaeaeaf  docs/design/lighthouse-shelf/motion-first/index.html
5ff1893dfe2a8be9cb64308cac0a740f6e5b01ddf427fb7f9719daec74b7d606  docs/design/lighthouse-shelf/motion-first/lighthouse-motion-first.zip
3f57c453ef71bd5655c86b495abaab7f02f8501772424deaf0a725bdd34c3b98  docs/design/lighthouse-shelf/motion-first/lighthouse-player-motion.zip
cc10ad3ac66087e23828b10dd50fd2ddfc49cd27d534898e0337fffc34c39df1  docs/design/lighthouse-shelf/motion-first/mobile.webp
6cd98bcc29bb32dc89cd1ddfc0d975d13eea33d6aa63481b8a81f267070b0e64  docs/design/lighthouse-shelf/motion-first/motion-first.mp4
1b4734c37a67c4f545db182f087cab46c278724ff1a8c5f263be8a49f5690b12  docs/design/lighthouse-shelf/motion-first/package.py
4f183739d6e46938a27d7f00864b501d7e468b8cd0f83cd3b7df7ac432b225c3  docs/design/lighthouse-shelf/motion-first/paint.js
831813d6e9871194eb33d563aa1317344a9970cbd8c1d6f3ff839cc07fc7c071  docs/design/lighthouse-shelf/motion-first/paper.css
2220b2dd10da67f745e55d9a26ce4ac0d1a4f502aed327cde8e7657fe3354334  docs/design/lighthouse-shelf/motion-first/preferences.js
9444ac598683bc9422e9d644de9ebaa10f2b9d2a83672101721681631d62c405  docs/design/lighthouse-shelf/motion-first/reader.js
d4d7e163bcac2d6239f71e0c9abcba91c2ce7682d1bc14a15cc1de3909ab758a  docs/design/lighthouse-shelf/motion-first/scene.webp
ecb06672b12513b2be78bfe179a67b68a42ca5e07d9782e19bd466b11dec2472  docs/design/lighthouse-shelf/motion-first/stage.css
d6ac45394d001f86e7e70bdb593b706304cddef450e68f0ad7c22d3ea6cde460  docs/design/lighthouse-shelf/motion-first/stage.js
1af0c12f856cf549174141121ebdfc0393f1ce216e2c0d95661da36dffb9252e  docs/design/lighthouse-shelf/motion-first/storyboard.js
70cde3f6be907994e005af5aabae4f05853c86978a5f612e07337740968e7a7d  docs/design/lighthouse-shelf/motion-first.mjs
30c09cf3210b1cefe21275ef302dd8c963daee85446a761f544c803229649c30  docs/design/lighthouse-shelf/motion-layout.mjs
365b8f19b8042f83ebac0d91c7d93a3c5bd37c84b9dcd8f202f8e1b705e42954  docs/design/lighthouse-shelf/motion-preview.mjs
40c79af93bc9c0ba0bb0a7d7348a749ee3a3231ab36ed1ac8ccfa4eb3b376bec  work-orders/MOTION_FIRST_CONCEPT_2026-12-11.md
```

Изменённые ранее входные файлы

```text
f2d23282e45dc298afb76bbe561b4674b37f560f890744f93d1ba3011aa98781  apps/web/offline/scene-checks.js
0a1fcd9863d9f807ec93de9f7d9bb7934dcc8e57bf96869de5501540ddba5de5  apps/web/src/dice/samples/1d20.wav
82dba7ba90afc4958341ae075857fb31cede43cb195060ac17f4ac448cd3f308  apps/web/src/dice/samples/1d4.wav
db61c5e1bed3c6bfc7875645883b750afc9dd6e220f3a902ddb1e6671b3ae88f  apps/web/src/dice/samples/1d6.wav
0b9c885674174a6da3b1de0a24cce37dc6037e9a48a179e84c761a3ed155f44b  apps/web/src/dice/samples/1d8.wav
754415aec679934acd6680fd286229c79bdbd4ecf62b271854e0350ee892826d  apps/web/src/dice/samples/2d6.wav
caaca34f7674c7797512227a114f0fb7a34205ee968aff52c333b9706248cc46  apps/web/src/dice/samples/CREDITS.md
3828522a143a18404e14e1eab61f1d2f2c4973ee8fce4ee25d1385edf64ecb75  apps/web/index.html
43db08dd549962adb112fad73b9545c82f4f016ac8675b512896522d82ee0847  apps/web/offline/book.css
29e7313c3f3b1298087521ed1fc8c995e5ece7ce8da8d7415628b1b22ac9506f  apps/web/offline/dice.css
5cb62f49a9f6b525e672152a7d77efe5617553d287eb5579b6ffeffadf640ab0  apps/web/offline/player.css
7fb3894a35337379ead4fb140632577be5b4c31f1c366cdb9c4cf7305bbb8b22  apps/web/offline/player.js
29bc88785c1378576a3cd9d9bf19980b1f30a1dd3f975e55b644d02c68d82323  apps/web/offline/projector.js
16e8fa9ef3682fae77859afdb1f3aabefe01bdb091453ca3a4056598980e8dfa  apps/web/offline/reading.js
a168f9b3988a1b008dda2f11b714626ad7ca14f53c0acd0eb75f0487c1bab9dc  apps/web/offline/rolls.js
cecc92dc922907fa566b7c6b6c987230403358f54378240cafa82f2ef546e97c  docs/design/lighthouse-shelf/data/cast.generated.js
c308f269f206ec01a0d2541470152df33fe8368cfc61848bff1b243aacb9488d  docs/design/lighthouse-shelf/data/player-heroes.generated.js
ab53ca287f4bc1f61415cd5effb8021d721fda5e98dc8b9e09ff9f9f577389c0  docs/design/lighthouse-shelf/dice-assets.js
2d9367ac6986fd253435a677401f53297fce83d07214b01bf90cd4766579aa2d  docs/design/lighthouse-shelf/runtime/dice3d.min.js
e7dae76c7c638ff2e7afbb8399488e8e3ef51b07a031ee77a3e444966a7ef564  scripts/offline-table/edition.mjs
652cd7c6f44d4418d8bada9cc4b761ae72ce6026f13b6142a034fe295d673f33  scripts/offline-table/package.py
```
