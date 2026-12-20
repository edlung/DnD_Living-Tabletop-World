// Entry points can sit inside another open dialog without replacing it.
(() => {
  const { connect, open } = window.LootPanel;
  const { esc, tell } = window.AtTable,
    v = window.LootView;
  const chest = `<svg width="31" height="31" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 14v-3a6 6 0 0 1 6-6h14a6 6 0 0 1 6 6v3zm1 0v12h24V14M9 6v8m14-8v8M8 15v11m16-11v11"/><path d="M13 14v5l3 2 3-2v-5"/></svg>`;
  class LootLink extends HTMLElement {
    connectedCallback() {
      this.innerHTML = '<button type="button" aria-haspopup="dialog" aria-live="polite"></button>';
      const b = this.firstChild,
        mode = this.getAttribute('mode'),
        road = Number(this.getAttribute('road'));
      b.onclick = (e) => {
        e.stopPropagation();
        const last =
          road &&
          connect()
            .read()
            ?.road?.log.find((x) => x.id === road);
        const source = last
          ? ('Встреча · ' + last.sign).slice(0, 72).trim()
          : this.getAttribute('source') || '';
        open(source, last ? road : 0);
      };
      this.refresh = () => {
        const io = connect(),
          data = io.read(),
          d = data?.loot,
          p = d?.live;
        this.hidden = (mode === 'active' && !p) || (mode === 'idle' && !!p);
        b.toggleAttribute('data-loot-open', !this.hidden);
        if (this.hidden) return;
        const result = road
          ? d?.log.find((x) => x.offer.road === road && x.op !== 'cancel')
          : d?.log[0];
        const title = p ? 'Раздел добычи' : 'Добыча и награды';
        const detail = !data
          ? 'Ждём данные'
          : !io.ready()
            ? 'Нет связи · последние данные'
            : p
              ? p.offer.source +
                (p.offer.items.length ? ' · Ответили ' + v.replies(p) + ' из 3' : '')
              : d && v.count(d)
                ? 'Предложений поиска · ' + v.count(d)
                : result
                  ? v.title(result.op) + ' · ' + result.offer.source
                  : io.manage
                    ? 'Предметы, монеты и опыт'
                    : 'Предложить поиск и выбрать трофеи';
        const caption = `${chest}<span><strong>${title}</strong><small>${esc(detail)}</small></span><b aria-hidden="true">›</b>`;
        if (b.dataset.caption !== caption) {
          b.innerHTML = caption;
          b.dataset.caption = caption;
        }
        b.dataset.active = !!p;
        b.disabled = !data;
      };
      window.addEventListener('inventory-change', this.refresh);
      this.refresh();
    }
    disconnectedCallback() {
      window.removeEventListener('inventory-change', this.refresh);
    }
  }
  customElements.define('loot-link', LootLink);
  let last;
  window.addEventListener('inventory-change', () => {
    const io = connect();
    if (io.manage || !io.ready()) return;
    const d = io.read()?.loot,
      p = d?.live,
      row = d?.log[0];
    const key = [io.id, p?.id, row?.id, row?.op].join('/');
    if (last !== key && (p || row) && !document.querySelector('dialog[open]'))
      tell(p ? 'Раздел добычи · ' + p.offer.source : v.title(row.op) + ' · ' + row.offer.source);
    last = key;
  });
})();
