import { h, icon } from './html.ts';

/** Separate games never write to the shelf's state. No pack-supplied URLs or titles here. */
export function editions() {
  return h`<section class="site-editions" aria-labelledby="edition-heading">
    <div>
      <h2 id="edition-heading">Маяк Между Ветрами · для троих</h2>
      <p>12 глав для Аси, Тэс и Финна. У этого издания свои записи. Если вы уже играли по книге с полки, продолжайте в ней.</p>
    </div>
    <div class="shelf-actions">
      <a class="primary" href="./lighthouse/index.html" target="_blank" rel="noopener">${icon('book')}<span>Стол мастера</span></a>
      <a class="cast is-wide" href="./lighthouse/player.html" target="_blank" rel="noopener">${icon('people')}<span>Лист игрока</span></a>
    </div>
    <details>
      <summary>Скачать «Маяк» для игры без сети</summary>
      <p>Распакуйте архив целиком. Мастер открывает index.html, игроки — player.html. Передавайте игрокам только их архив.</p>
      <div class="shelf-actions">
        <a class="cast is-wide" href="./downloads/lighthouse-offline.zip" download>Мастер и ТВ · ZIP</a>
        <a class="cast is-wide" href="./downloads/lighthouse-player.zip" download>Игрок · ZIP</a>
      </div>
    </details>
    <a class="edition-library" href="./illustrated/campaigns/interface/index.html" target="_blank" rel="noopener">Иллюстрированные материалы 55 кампаний для мастера</a>
  </section>`;
}
