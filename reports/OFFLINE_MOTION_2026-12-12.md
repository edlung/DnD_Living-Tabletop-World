# Маяк Между Ветрами · Основное офлайн-издание от 12 декабря 2026 года

[Сборка, архивы и снимки экранов](../docs/design/offline-table/README.md) · [Задание владельца](../work-orders/OFFLINE_TABLE_DEMO_2026-11-29.md)

Интерфейс из [демонстрации](../docs/design/lighthouse-shelf/motion-first/README.md) перенесён в основную книгу, лист героя и экран стола. Обновлены обычная сборка, оба режима локального предпросмотра и переносимые архивы. Правила, данные кампании и серверный клиент не менялись. Публикации и развёртывания не было.

## Что изменилось

- Шаблон стола перенесён в `apps/web/index.html`, контроллер `desk.js` объединён с `apps/web/offline/book.js`. Общие исходники отрисовки, чтения, оформления и настроек теперь находятся в `apps/web/offline/`. Для сборки не требуются файлы из `dist/` эскиза. Его отдельная сборка использует те же исходники и свой префикс хранения. Исходные архивы демонстрации оставлены без изменений.
- Оглавление всех сцен доступно из «Глав». Закладка по-прежнему имеет приоритет над последней просмотренной сценой. При закрытии настройки показа или результата проверки восстанавливается открытая страница с её текстом, развёрнутыми подсказками и прокруткой.
- Основная сборка проверяет контрольные суммы и момент раскрытия десяти иллюстраций мест. Сохранены исходные варианты для средних сцен глав. Звук выключен при открытии. Системная настройка уменьшенного движения действует во всех трёх окнах.
- Во время проверки обнаружены перекрытие радиокнопки 2d6 анимированной подписью, перекрытие меню уведомлением о закладке на телефоне, потеря страницы при возврате из инструментов и отсутствие перелистывания стрелками в открытой книге. Для этих случаев добавлены проверки, исправления прошли повторный прогон.

## Проверки

| Проверка                                                  | Результат                                                                                                                                                                                                                                                                                                             |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm --filter @ltw/web run build` и `pnpm offline:check` | Оба браузера прошли все 36 сцен, чтение и материалы, оглавление, карту, журнал, лист героя, действия у причала, поражение, эпилог, показ и броски.                                                                                                                                                                    |
| Переносимые файлы                                         | `python3 scripts/offline-table/package.py`. В архиве мастера 101 файл, в архиве игрока 42. Проверены CRC, ссылки HTML, состав и побайтовое совпадение с веб-сборкой за исключением добавленных инструкций. Оба архива распакованы по отдельности, сценарии повторены с диска с отключённой сетью в Chromium и WebKit. |
| Прежние сохранения                                        | В каждом браузере в копии предыдущего архива поставлена закладка, сохранено решение, выбран Финн, здоровье уменьшено до 30 из 31. После замены файлов по тому же пути открылась отмеченная сцена, сохранились запись и состояние героя. Запись в изолированной сборке эскиза не изменила основной журнал.             |
| Разметка и движение                                       | В каждом браузере 1 380 композиций на 23 размерах от 320 до 2 560 пикселей. Проверены границы подписей, размеров и пересечений кнопок. Снимки сцены в спокойном режиме совпали, с движением менялись. В узких окнах проверены прокрутка книги и доступ к меню.                                                        |
| Предпросмотр                                              | Для режимов Vite `development` и `lighthouse` на локальном адресе проверены запуск, смена сцены, ширма, запрос звука и бросок d20. Сверены байты десяти ресурсов каждого режима с веб-сборкой.                                                                                                                        |
| Код                                                       | Проверки ESLint и Prettier для затронутых файлов, `pnpm typecheck`, `pnpm context-budget`, 20 тестов в 5 файлах Lighthouse и `git diff --check` по области работы прошли.                                                                                                                                             |

## Проверка границ

Текст с HTML-разметкой в журнале остался текстом. В окнах игрока и ТВ не загружались книга, подсказки сцены и данные ведущего. Выбор кадра до подтверждения и перелистывание сцены не меняли текущий показ. Возвращение к бою после карты и перезагрузки сохранило раунд и ход. Личный бросок оставался на своём экране, общий показал те же грани и итог без сложности и вердикта мастера. Скрытие показа во время результата возвращало окно ТВ в ожидание. Отдельный лист из архива игрока мог открыть собственный экран. Попыток сети при работе с диска и необработанных ошибок страниц в проверенных сценариях не было.

## Ограничения

Общий `pnpm validate` остановился на проверке форматирования 22 существовавших файлов в `output/playtest-*/`. Материалы других прогонов не изменялись. Полного результата по репозиторию нет. Телевизор проверялся отдельным окном, телефон — узким окном браузера. Физические устройства и партия за столом не проверены. Доступ к прежним сохранениям зависит от браузера, профиля и пути к локальному файлу.

## Состав проверенной версии

Основа — ветка `claude/campaign-text-dnd`, HEAD `559d0ec723c122b34a8732133678f146d2082d61`. В рабочем дереве уже были незакоммиченные правки. Ниже приведены SHA-256 затронутых исходников, документов и поставляемых файлов. Состав архивов соответствует локальным версиям входных данных.

<details>
<summary>Контрольные суммы SHA-256</summary>

```text
142d1983f6561122d6676a49b8bd1d4e72a005ab0aa28b9dcaa75244e74e40fa  README.md
310d47ba165beef169d045b051161de9b76ba09b79b975eddbde4a44029ca9e6  apps/web/index.html
0176f63d44353cbce7b6963071043ed016eeefe4a8a5cb9639212eb37b84bf8a  apps/web/offline/AGENTS.md
3fa3d58a649c1b1e3363c63ef0eeb686c48c13b4384d51b7c227ea17c903a2d6  apps/web/offline/air.js
d39c9f0c823468cd3c8cdfd3c536dc00432f715ba447d26733b1df4eda80694f  apps/web/offline/atlas.js
7134cfbea8488daaf4a903ee847b41d735990707b7ce865d2fcb9edb24f7bf88  apps/web/offline/book.css
a05cd37a2a894887580aee4ccf77493b4da68a3a5db5b7e9f7d2a21e129f185a  apps/web/offline/book.js
519d9bd205b1693bb742ac39ceb306ead0b18ee1e18a8167b531c691fa61e1ec  apps/web/offline/common.js
88576f6bdf3cf187ca9306f08c8f62c07a9b09babd0a94b2bf2995a54e8b7a4e  apps/web/offline/companions.js
fd8ce059e0f926f3db6114d08fcfc8134525b6e0e00b8417bf3d157b2192da7c  apps/web/offline/crew.css
9ed812381d0e0cbd6217344244c30c83fd204bdb71b70e5f150413028728e009  apps/web/offline/dice.css
1503b12201fa382581fdd57e71ea051eb76d179e97e9538a8d29795e7071ddde  apps/web/offline/paint.js
831813d6e9871194eb33d563aa1317344a9970cbd8c1d6f3ff839cc07fc7c071  apps/web/offline/paper.css
3f0dfcfc67cf38993247daf2c76e4b440a4849bdd8407b989254437e5544f419  apps/web/offline/player.html
2b60e129f04fef02744817f4ce4809973dd2222ae227cc4e114433eca3c5fb90  apps/web/offline/preferences.js
f65a82c316a1e6faa760b40936e1524b0a0da094cdf19baf2c6c2061dda028be  apps/web/offline/reader.js
5a28aedfbdaf8f176dedfb846ce6364cafb78cfdac699919614f3934d872c647  apps/web/offline/rolls.js
ddd3361e1514775d7209296c7c5ed205fa590c2bbaa9b6a5fa759b02a1cc3cd3  apps/web/offline/stage.css
d6ac45394d001f86e7e70bdb593b706304cddef450e68f0ad7c22d3ea6cde460  apps/web/offline/stage.js
1af0c12f856cf549174141121ebdfc0393f1ce216e2c0d95661da36dffb9252e  apps/web/offline/storyboard.js
d4cf5380478814ff6d179768028d10f394339325f8e0b6e266c790db57852191  apps/web/offline/tv.html
b0fbe815e5410af45c3280e7487dc9647feaf7e1352a482ffdc3a4155f6b4a9d  apps/web/vite.config.mjs
041126c06197a0810f62f30ff768257cb1347d8aadc6f4e5488dc383fd114c4c  docs/AI_CONTEXT_MAP.md
bd6af08b2e649a3db210b77124fdf75cdbe50281acbb34108ae2e2dcfebdfe78  docs/PROJECT_WORKFLOW.md
0372c121ba4f3330a7af8234696ccb2518ab461d458a100d5db57a1e22c1f5ae  docs/design/lighthouse-shelf/motion-check.mjs
71d8e09b7ec1804788917dbebcff35877ea94cdce14af1b1fc9160a89d3c6950  docs/design/lighthouse-shelf/motion-first/AGENTS.md
ea5d40b90130b327c533a7d7b526d584c987cc781ba28922b72491591f8fee32  docs/design/lighthouse-shelf/motion-first/README.md
fa28f26b92af612eb26bbea776d58f7410d8eb98bf77e2ed23144830ad6fcc57  docs/design/lighthouse-shelf/motion-first/package.py
25a2eaff40cb87039a2faac6e14415098c5b355a2e95e5cd8206e16b897a6bf9  docs/design/lighthouse-shelf/motion-first.mjs
b85deca1aa3f03d2ca3cb0a800fd3f82d226c6c8ba8b4367e0e8506f8afc5682  docs/design/lighthouse-shelf/motion-layout.mjs
001740dd298551daa69e2384ef3509afe607876e7d8838f8eb30c0da231e40a7  docs/design/offline-table/README.md
f24771c0e3c45ebd4830827603d627ed4914eaa6144db681a2f41b99de5c96f2  docs/design/offline-table/lighthouse-offline.zip
fbcf10ae69beffe73dd5069e18af31a2d715575144b649cade4b91f6b882bcbe  docs/design/offline-table/lighthouse-player.zip
3751525ddb639c541ab46ebeebc88f86537ebbec1a05221aa024a794e7e88b54  docs/design/offline-table/mobile.webp
af2bfb7d1d349fed5dd57c39abb6a8e39c1675f3496409b8814e955c18be9ebb  docs/design/offline-table/player.webp
c275fba9ff86f257dcc34843763735d779f1c943dde4c0b46ad9be96f458253e  docs/design/offline-table/preview.webp
e531edc77d2e25c3af62d30c5649c42389c5a10e099af910b65a9c49325bf9aa  docs/design/offline-table/tv.webp
f3780deaa28c568f21734d7dcd7d1c91c8be5c450717f60343e928e92eef54a6  scripts/offline-table/edition.mjs
c664ae3bd14fa9c88063b27bc5143b46f73702a54d2e5698652b6f898800b9ae  scripts/offline-table/package.py
b92e82598cb0e170ec9ed14126988d42b52e0ddf9ee02e6fdc645c40e9967adb  scripts/offline-table/verify-layout.mjs
21d8299b9980ea408c86d310262d66045e507c6277a1fa154090e565be6d6cb7  scripts/offline-table/verify-mechanics.mjs
28cd850f57cc47def1394f710b85992df016271ff4af10cf57796e2bba8ce679  scripts/offline-table/verify-stage.mjs
a729b0822ded9fa0242f531093245de3424a6ccdbf57d9fb92018ccdb9a11cdf  scripts/offline-table/verify-views.mjs
b4f5354754943cfb95fef0b28c3e3f76080b0e1d7375c1b0ba811a020b9d78c9  scripts/offline-table/verify.mjs
c4629f18253241d19b3dfb1675b23b97c658b676e8816fd0d600b61afde687ec  work-orders/OFFLINE_TABLE_DEMO_2026-11-29.md
```

</details>
