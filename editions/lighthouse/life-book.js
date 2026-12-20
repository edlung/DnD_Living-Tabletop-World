// Book-only controls sit outside the projected frame, even during a live fight.
(() => {
  const rules = window.LifeRules,
    book = window.BookInventory;
  const local = (id) =>
    rules.initial(
      id,
      Math.min(rules.maximum[id], window.TableWorld.current().party[id]?.hp ?? rules.maximum[id]),
    );
  // Only a file-only book may use its historic private summary as the starting value.
  // The LAN book offers an explicit import of the number, never the private text.
  const seed = (id) => (window.TableLAN ? rules.initial(id) : local(id));
  const from = (record, id) => record && (record.life?.[id] ?? seed(id));
  const current = (id) => from(book.state(), id);
  const io = {
    dm: true,
    current,
    local,
    shared: !!window.TableLAN,
    ready: () => true,
    canUndo: (_, d) => rules.undoable(d, true),
    hint: () =>
      window.TableLAN?.active()
        ? 'Видит только игрок этого героя.'
        : 'Запись в книге · Листы с диска ведутся отдельно.',
    async send(id, command) {
      const result = await book.commit(id, command);
      if (!result) window.TableLAN?.refresh();
      return result;
    },
  };
  function refresh() {
    const nodes = document.querySelectorAll('[data-life-key]');
    if (!nodes.length) return;
    const record = book.state();
    for (const node of nodes) {
      const id = node.dataset.lifeKey;
      const d = from(record, id);
      const button = node.querySelector('[data-life-open]');
      const name = window.LighthouseHeroes[id].name;
      button.disabled = !d;
      const hp = d ? d.hp + ' / ' + rules.limit(id, d) : 'Нет данных';
      button.textContent = hp;
      button.setAttribute(
        'aria-label',
        name + ' · Здоровье ' + hp + ' · Урон, лечение и состояния',
      );
      button.onclick = () => window.LifeView.open(id, io);
      node.classList.toggle('life-zero', d?.hp === 0);
      const tags = node.querySelector('[data-life-tags]');
      const text = d
        ? [
            d.hp === 0 ? '0 здоровья' : '',
            d.temp ? 'Временные +' + d.temp : '',
            rules.summary(d.states),
          ]
            .filter(Boolean)
            .join(' · ')
        : 'Проверьте копию книги.';
      tags.hidden = !text;
      tags.textContent = text;
      const latest = node.querySelector('[data-life-last]');
      if (latest) {
        const log = d?.log[0];
        latest.textContent = log ? rules.author(log) + rules.describe(log) : 'Пока нет изменений';
      }
      const bar = node.querySelector('[data-life-progress]');
      if (bar) {
        bar.max = rules.limit(id, d);
        bar.value = d?.hp ?? 0;
      }
      const level = node.querySelector('[data-hero-level]');
      if (level) {
        const member = window.GrowthRules.row(record?.growth, id);
        level.textContent =
          ' · ур. ' +
          member.level +
          (window.GrowthRules.ready(member) ? ' · доступно повышение' : '');
      }
      const guard = node.querySelector('[data-hero-ac]');
      const gear = node.querySelector('[data-hero-gear]');
      if (guard || gear) {
        const h = window.GrowthStats.forRecord(id, record);
        if (guard) guard.textContent = h.ac;
        node
          .querySelector('[data-fight-gear]')
          ?.setAttribute('aria-label', name + ' · Защита ' + h.ac + ' · Оружие и расчёт');
        if (gear) {
          const w = window.EffectView.active(h)[0];
          gear.textContent = w
            ? 'Оружие · Атака ' +
              window.AtTable.signed(w.attack) +
              ' · Урон ' +
              window.EffectView.formula(w.damage)
            : 'Оружие и защита';
          gear.onclick = () => window.GearPanel.open({ by: id, stats: true });
        }
      }
    }
  }
  function mount(area) {
    area.innerHTML = `<section class="life-desk"><h3>Здоровье и состояния</h3>
      <p>Нажмите на число для урона, лечения, состояний и журнала. ${io.hint()}</p>
      ${Object.entries(window.LighthouseHeroes)
        .map(
          ([id, h]) => `<article data-life-key="${id}">
        <img src="art/portrait-${id}.webp" alt=""><div><strong>${window.AtTable.esc(h.name)}</strong>
        <progress data-life-progress aria-label="Здоровье · ${window.AtTable.esc(h.name)}" max="${h.hp}"></progress>
        <div data-life-tags></div><small data-life-last></small></div>
        <button data-life-open aria-haspopup="dialog"></button>
      </article>`,
        )
        .join('')}</section>`;
    refresh();
    const dialog = area.closest('dialog');
    const top = dialog.querySelector('.panel-head').getBoundingClientRect().bottom;
    const gap = area.getBoundingClientRect().top - top;
    if (gap > dialog.clientHeight / 3) dialog.scrollTop += gap - 8;
  }
  window.addEventListener('inventory-change', () => {
    refresh();
    window.dispatchEvent(new Event('life-change'));
    window.TableLAN?.refreshDesk();
  });
  window.BookLife = { refresh, mount, current, seed };
})();
