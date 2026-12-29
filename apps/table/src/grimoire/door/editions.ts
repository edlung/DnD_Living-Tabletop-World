import { h, raw, type Html } from '../../html.ts';
import { nativeApp } from '../../native.ts';
import { sign } from '../kit.ts';

/**
 * The illustrated papers of the site (`editions/illustrated/`), on a board of their own under the
 * books. They never write to this table's state, and only the site's own build has them. No address
 * or title here comes from a pack.
 */
export function editions(): Html {
  if (typeof __LTW_SITE__ === 'undefined' || !__LTW_SITE__ || nativeApp()) return raw('');
  return h`<section class="case-row is-editions" data-k="editions"><h2>Для мастера</h2><div class="case-sheets">
    <article><h3>${sign('eye')}Картины всех кампаний</h3><p>Иллюстрированные материалы 55 книг. Только для мастера: в них видно, чем всё кончится.</p><p class="words"><a class="ink" href="./illustrated/campaigns/interface/index.html" target="_blank" rel="noopener"><span>Открыть</span></a></p></article>
  </div></section>`;
}
