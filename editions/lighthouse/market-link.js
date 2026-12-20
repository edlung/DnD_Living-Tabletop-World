(() => {
  const { connect } = window.MarketConnection;
  const icon = `<svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 12l3-8h20l3 8a3.25 3.25 0 0 1-6.5 0 3.25 3.25 0 0 1-6.5 0 3.25 3.25 0 0 1-6.5 0A3.25 3.25 0 0 1 3 12Zm6.5 0L11 4m5 8V4m6.5 8L21 4M5 15v12h22V15M4 27h24M10 27v-8h7v8m3-6h4"/></svg>`;
  class MarketLink extends HTMLElement {
    connectedCallback() {
      this.innerHTML =
        '<button type="button" aria-haspopup="dialog" data-market-open aria-live="polite"></button>';
      const button = this.firstChild;
      button.onclick = (e) => {
        e.stopPropagation();
        window.MarketPanel.open();
      };
      this.refresh = () => {
        const io = connect(),
          data = io.read(io.id),
          d = data?.market;
        const count = d?.shops.filter((s) => s.open).length;
        const label = !data
          ? 'Ждём данные'
          : !io.ready()
            ? 'Нет связи · последние цены'
            : d.asks.length
              ? io.book
                ? 'Просят оценить · ' + d.asks.length
                : 'Ждём оценки мастера'
              : d.shops.length
                ? 'Открыто · ' +
                  count +
                  ' из ' +
                  d.shops.length +
                  (data.purse ? ' · Казна · ' + data.purse.coins : '')
                : io.linked
                  ? 'Ассортимент и цены'
                  : 'Покупка, продажа и цены';
        if (button.dataset.caption === label) return;
        button.innerHTML =
          icon +
          '<span><strong>Купцы</strong><small>' +
          label +
          '</small></span><b aria-hidden="true">›</b>';
        button.dataset.caption = label;
        button.disabled = !data;
        button.dataset.active = !!d?.asks.length;
      };
      window.addEventListener('inventory-change', this.refresh);
      this.refresh();
    }
    disconnectedCallback() {
      window.removeEventListener('inventory-change', this.refresh);
    }
  }
  customElements.define('market-link', MarketLink);
  let last;
  window.addEventListener('inventory-change', () => {
    const io = connect();
    if (io.manage || !io.ready()) return;
    const d = io.read()?.market;
    if (!d) return;
    const open = d.shops.filter((s) => s.open).map((s) => s.id);
    if (last?.id === io.id && !document.querySelector('dialog[open]')) {
      if (open.some((k) => !last.open.includes(k)))
        window.AtTable.tell('Открылась лавка · Рюкзак → Купцы');
      else if (last.ask && !d.asks.length)
        window.AtTable.tell('Мастер ответил · Проверьте цены выкупа у купца');
    }
    last = { id: io.id, open, ask: d.asks.length };
  });
})();
