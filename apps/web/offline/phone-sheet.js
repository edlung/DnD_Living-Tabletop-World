// The phone buttons lead to the same sheet controls and private drafts as the full view.
(() => {
  const { el, icon } = window.AtTable;

  function actions() {
    return `<div class="sheet-shortcuts">
      <button class="plate-button" data-vitals aria-label="Лист · К здоровью">
        <span class="phone-only pocket-life"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21 3.8 13A6.1 6.1 0 0 1 12 4a6.1 6.1 0 0 1 8.2 9Z"/></svg><span data-pocket-hp></span></span>
        <span class="phone-only">Лист</span><span class="full-label">К здоровью</span>
      </button>
      <button class="phone-only" data-phone-skills aria-controls="skills">${icon('list')}<span class="visually-hidden">К разделу </span>Навыки</button>
      <button class="plate-button" data-sheet-dice aria-haspopup="dialog">${icon('dice')}К броску</button>
      <button class="phone-only" data-phone-powers aria-label="Силы · Способности и отдых" aria-haspopup="dialog"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m14 2-11 12h8l-1 8 11-13h-8z"/></svg>Силы</button>
      <button class="phone-only" data-phone-kit aria-haspopup="dialog"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M9 5V4a3 3 0 0 1 6 0v1M4 11a8 7 0 0 1 16 0v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM7 22v-7a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v7m-9-6h8M9 9h6"/></svg>Рюкзак</button>
      <button class="phone-only" data-phone-notes aria-haspopup="dialog">${icon('quill')}Заметки</button>
    </div>`;
  }
  function bind(card, id, dice) {
    const pick = (s) => card.querySelector(s);
    pick('[data-vitals]').onclick = () => {
      const vitals = pick('.vitals');
      vitals.focus({ preventScroll: true });
      if (pick('[data-phone-skills]').offsetWidth) window.scrollTo(0, 0);
      else vitals.scrollIntoView({ block: 'center' });
    };
    pick('[data-sheet-dice]').onclick = () => dice();
    pick('[data-phone-kit]').onclick = () => window.Satchel.open(id, 'items');
    pick('[data-phone-notes]').onclick = () => window.Satchel.open(id, 'notes');
    function section(selector) {
      const target = pick(selector);
      target.open = true;
      target.querySelector('summary').focus({ preventScroll: true });
      target.scrollIntoView({ block: 'start' });
    }
    pick('[data-phone-skills]').onclick = () => section('#skills');
    pick('[data-open-weapons]').onclick = () => section('#weapons');
    for (const detail of card.querySelectorAll('#skills, #weapons')) {
      detail.addEventListener('toggle', () => {
        if (detail.open && pick('[data-phone-skills]').offsetWidth)
          detail.scrollIntoView({ block: 'start' });
      });
    }
    draft(id);
  }

  function draft(id) {
    const button = document.querySelector('[data-phone-notes]');
    if (!button || document.querySelector('[data-my-path]')?.dataset.myPath !== id) return;
    const dirty = window.Satchel.hasDraft(id);
    button.toggleAttribute('data-draft', dirty);
    button.setAttribute('aria-label', dirty ? 'Заметки · есть черновик' : 'Заметки');
  }

  // Scroll only the dialog. Changing the sheet's own offset loses the player's place.
  function reveal(node, align = false) {
    const dialog = el('panel');
    const top = dialog.querySelector('.panel-head').getBoundingClientRect().bottom + 6;
    const bottom = dialog.getBoundingClientRect().bottom - 10;
    const box = node.getBoundingClientRect();
    if (align || box.top < top || box.height > bottom - top) dialog.scrollTop += box.top - top;
    else if (box.bottom > bottom) dialog.scrollTop += box.bottom - bottom;
  }

  function satchel(dialog, start) {
    const nav = document.createElement('nav');
    nav.className = 'pocket-sections phone-only';
    nav.setAttribute('aria-label', 'Разделы рюкзака');
    nav.innerHTML = `<button data-section="items">Вещи</button><button data-section="new">Добавить</button>
       <button data-section="trade">Обмен</button><button data-section="coins">Казна</button><button data-section="notes">Заметки</button>`;
    dialog.querySelector('.panel-head').append(nav);
    const find = (s) => dialog.querySelector(s);
    const status = find('.panel-feedback');
    const title = find('#panel-title');
    const heading = document.createElement('div');
    heading.className = 'pocket-heading';
    title.before(heading);
    heading.append(title, status);
    // Opening Items can scroll the service cards above the sticky header.
    // Keep equipment reachable even when the last item left the bag.
    const gear = find('gear-link');
    if (gear && !window.GearConnection.connect().linked) {
      title.innerHTML = 'Рюкзак<span class="ge-wide"> и заметки</span>';
      const quick = document.createElement('button');
      quick.className = 'phone-only';
      quick.dataset.gearQuick = '';
      quick.setAttribute('aria-haspopup', 'dialog');
      quick.innerHTML = window.GearView.icon('hand') + 'Снаряжение';
      quick.onclick = () => gear.querySelector('button').click();
      heading.after(quick);
      gear.refresh();
    }
    function show(section) {
      status.textContent = '';
      const writing = section === 'notes';
      const speech = find('[data-speech]');
      const notes = find('[data-personal-notes]');
      find('.satchel').toggleAttribute('data-writing', writing);
      nav
        .querySelectorAll('button')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.section === section)));
      if (writing) speech.before(notes);
      else speech.after(notes);
      if (section === 'items') {
        const list = find('[data-items]');
        const first = list.querySelector('[data-stock]');
        if (!first) return reveal(find('[data-new-item]'), true);
        dialog.scrollTop = 0;
        if (first.getBoundingClientRect().bottom > dialog.getBoundingClientRect().bottom)
          reveal(list, true);
        return;
      }
      if (section === 'coins') {
        find('[data-coins-link]').click();
        return;
      }
      if (section === 'trade') {
        const exchange = find('[data-exchange]');
        exchange.open = true;
        exchange.querySelector('summary').focus({ preventScroll: true });
        return reveal(exchange, true);
      }
      const field = find(section === 'new' ? '[data-new-item] [name=title]' : 'textarea');
      field.focus({ preventScroll: true });
      if (writing) dialog.scrollTop = 0;
      else reveal(field.form, true);
    }
    nav.onclick = (e) => {
      const key = e.target.closest('button')?.dataset.section;
      if (key) show(key);
    };
    if (start) show(start);
  }

  // Some mobile keyboards reduce the visual viewport only. Keep the active
  // field and the confirmation below it reachable on rotation and resize.
  const panel = el('panel');
  const viewport = window.visualViewport;
  let frame;
  function resize() {
    if (!panel.open) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!panel.open) return;
      const height = viewport?.height ?? innerHeight;
      const reduced = viewport?.scale === 1 && height + 60 < innerHeight;
      panel.toggleAttribute('data-keyboard', !!reduced);
      panel.toggleAttribute('data-low', height < 280 && viewport?.scale === 1);
      if (reduced) {
        panel.style.setProperty('--keyboard-space', height + 'px');
        panel.style.setProperty('--keyboard-top', viewport.offsetTop + 'px');
      }
      const field = document.activeElement;
      if (!panel.contains(field) || !field.matches('input, textarea, select')) return;
      const submit = field.form?.querySelector('button:not([type=button])');
      if (submit && field.matches('textarea') && field.closest('[data-personal-notes]'))
        reveal(submit);
      if (submit && field.closest('.life-view,.quest-form') && reduced) reveal(submit);
      reveal(field);
    });
  }
  window.addEventListener('resize', resize);
  viewport?.addEventListener('resize', resize);
  viewport?.addEventListener('scroll', resize);
  panel.addEventListener('focusin', resize);
  panel.addEventListener('close', () => {
    if (!panel.open) {
      panel.removeAttribute('data-keyboard');
      panel.removeAttribute('data-low');
    }
  });
  window.PhoneSheet = { actions, bind, draft, satchel, reveal };
})();
