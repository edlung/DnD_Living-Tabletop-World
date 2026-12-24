import { h, raw, type Html } from '../../html.ts';
import { nativeApp } from '../../native.ts';
import { sign } from '../kit.ts';

/**
 * Separate games and papers of the site (`editions/`), on a board of their own under the books. They
 * never write to this table's state, and only the site's own build has them. No address or title
 * here comes from a pack.
 */
const link = (
  href: string,
  words: string,
  more: Html = raw('target="_blank" rel="noopener"'),
): Html => h`<a class="ink" href="${href}" ${more}><span>${words}</span></a>`;

export function editions(): Html {
  if (typeof __LTW_SITE__ === 'undefined' || !__LTW_SITE__ || nativeApp()) return raw('');
  return h`<section class="case-row is-editions" data-k="editions"><h2>Отдельные издания</h2><div class="case-sheets">
    <article><h3>${sign('candle')}Маяк Между Ветрами, для троих</h3><p>Двенадцать глав для Аси, Тэс и Финна. У этого издания свои записи: если вы уже играли по книге с полки, продолжайте в ней.</p>
      <p class="words">${link('./lighthouse/index.html', 'Стол мастера')}${link('./lighthouse/player.html', 'Лист игрока')}</p>
      <details data-k="zips"><summary>Скачать для игры без сети</summary><p>Распакуйте архив целиком. Мастер открывает index.html, игроки player.html. Игрокам передавайте только их архив.</p><p class="words">${link('./downloads/lighthouse-offline.zip', 'Мастер и телевизор, ZIP', raw('download'))}${link('./downloads/lighthouse-player.zip', 'Игрок, ZIP', raw('download'))}</p></details></article>
    <article><h3>${sign('eye')}Картины всех кампаний</h3><p>Иллюстрированные материалы 55 книг. Только для мастера: в них видно, чем всё кончится.</p><p class="words">${link('./illustrated/campaigns/interface/index.html', 'Открыть')}</p></article>
  </div></section>`;
}
