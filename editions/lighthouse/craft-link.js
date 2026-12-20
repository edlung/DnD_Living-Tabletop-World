(() => {
  const { connect } = window.CraftConnection,
    { esc, tell } = window.AtTable,
    r = window.CraftRules;
  const icon = `<svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m3 25 13-13 4 4L7 29zm9-17 6-6 11 11-6 6zm12-4 4 4-2 2-4-4zM4 5l5 1 4 4-3 3-4-4zm15 14 2-2 8 8-4 4-8-8z"/></svg>`;
  class CraftLink extends HTMLElement {
    connectedCallback() {
      this.innerHTML =
        '<button type="button" aria-haspopup="dialog" data-craft-open aria-live="polite"></button>';
      const b = this.firstChild;
      b.onclick = (e) => {
        e.stopPropagation();
        window.CraftPanel.open();
      };
      this.refresh = () => {
        const io = connect(),
          data = io.read(io.id),
          d = data?.craft,
          p = d && r.plan(d, io.id);
        const recipes = d?.cards.filter((c) => !r.gather(c) && c.open).length;
        const stock = d?.cards.filter((c) => r.gather(c) && c.open && c.out.count).length;
        const text = !d
          ? 'Ждём данные'
          : !io.ready()
            ? 'Нет связи'
            : p
              ? 'В плане · ' + r.find(d, p.id).out.name
              : d.cards.length
                ? 'Сбор · ' + stock + ' · Рецепты · ' + recipes
                : 'Сбор и рецепты';
        if (text === b.dataset.caption) return;
        b.dataset.caption = text;
        b.dataset.active = !!p;
        b.disabled = !data;
        b.innerHTML =
          icon +
          '<span><strong>Мастерская</strong><small>' +
          esc(text) +
          '</small></span><b aria-hidden="true">›</b>';
      };
      window.addEventListener('inventory-change', this.refresh);
      this.refresh();
    }
    disconnectedCallback() {
      window.removeEventListener('inventory-change', this.refresh);
    }
  }
  customElements.define('craft-link', CraftLink);
  let last;
  window.addEventListener('inventory-change', () => {
    const io = connect();
    if (io.manage || !io.ready()) return;
    const d = io.read()?.craft;
    if (!d) return;
    if (last?.id === io.id && !document.querySelector('dialog[open]')) {
      const work = d.log.find((v) => v.by === io.id && v.id > last.seq);
      if (work) tell('Мастерская · ' + window.CraftView.receipt(work));
      else if (d.serial > last.serial) tell('Новое в мастерской · Рюкзак → Мастерская');
    }
    last = { id: io.id, serial: d.serial, seq: d.seq };
  });
})();
