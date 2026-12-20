// The book, council and TV previews share one native dialog. Restore the exact
// previous surface, even when the DM previews a public card inside the council.
(() => {
  const { el, panel } = window.AtTable;
  const L = window.Lantern;

  function panels(dialog, current) {
    const stack = [];
    function wait() {
      dialog.addEventListener(
        'close',
        () => {
          const tray = el('throw');
          if (tray.hidden) restore();
          else tray.addEventListener('throw-end', restore, { capture: true, once: true });
        },
        { capture: true, once: true },
      );
    }
    function restore() {
      if (dialog.open || !current()) return;
      const previous = stack.pop();
      dialog.replaceChildren(...previous.nodes);
      dialog.showModal();
      dialog.scrollTop = previous.top;
      previous.button.focus({ preventScroll: true });
      if (stack.length) wait();
      previous.resume?.();
    }
    return (button, launch, resume) => {
      const nodes = [...dialog.children];
      const top = dialog.scrollTop;
      launch();
      if (nodes[0].isConnected) return;
      stack.push({ nodes, top, button, resume });
      if (stack.length === 1) wait();
    };
  }

  function reference(frame, council, visit, preview) {
    const dialog = panel(
      council ? 'Совет островов' : 'Поиск в книге',
      '<div class="ledger desk-board" data-reference></div>',
    );
    dialog.scrollTop = 0;
    const target = dialog.querySelector('[data-reference]');
    if (council) {
      window.CouncilView.mount(target, frame, visit, (id) =>
        preview(target.querySelector('[data-offer-tv="' + id + '"]'), id),
      );
      dialog.querySelector('[data-dismiss]').focus({ preventScroll: true });
    } else window.TableCatalog.mount(target, frame, visit);
  }

  function addSearch(dialog, lookup) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.readerSearch = '';
    button.title = 'Поиск в книге';
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-haspopup', 'dialog');
    button.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></svg><span>Поиск</span>';
    dialog.querySelector('[data-dismiss]').before(button);
    button.onclick = () => lookup(button);
  }

  function materialLinks(area) {
    window.TableReading.filterNotes(area);
    const groups = [...area.querySelectorAll(':scope > .read-block, :scope > details')];
    const nav = document.createElement('nav');
    nav.className = 'material-tools';
    nav.setAttribute('aria-label', 'Группы материалов');
    nav.innerHTML = `<label>К разделу<select>
      <option value="">Все разделы</option>
      ${groups.map((item, i) => `<option value="${i}">${window.AtTable.esc(item.firstElementChild.textContent)}</option>`).join('')}
      </select></label><button class="paper-action">Свернуть всё</button>`;
    area.prepend(nav);
    const select = nav.querySelector('select');
    select.onchange = () => {
      if (!select.value) return;
      revealGroup(area, groups[Number(select.value)]);
      select.value = '';
    };
    nav.querySelector('button').onclick = () => {
      area.querySelectorAll('details[open]').forEach((item) => (item.open = false));
      area.scrollTop = 0;
    };
  }

  function revealGroup(area, item) {
    if (item.matches('details')) item.open = true;
    const title = item.firstElementChild;
    if (title.matches('h3')) title.tabIndex = -1;
    title.focus({ preventScroll: true });
    area.scrollTop +=
      item.getBoundingClientRect().top -
      area.querySelector('.material-tools,.guide-tools').getBoundingClientRect().bottom -
      8;
  }

  // The footer follows the handout the DM actually opened. Restoring several
  // expanded cards via a tab change is ambiguous, so keep the generic TV control.
  function handouts(area, button) {
    let opening;
    function sync() {
      const cards = [...area.querySelectorAll('details[open] [data-cast=event]')];
      const selected =
        cards.length === 1
          ? cards[0]
          : cards.find((card) => card.dataset.id === button.dataset.handout);
      button.dataset.handout = selected?.dataset.id ?? '';
      button.title = selected
        ? 'Подготовить показ · ' + selected.closest('details').querySelector('summary').textContent
        : 'Пульт ТВ';
      button.setAttribute('aria-label', button.title);
      button.querySelector('span').textContent = selected ? 'Раздатка' : 'Пульт ТВ';
    }
    area.addEventListener('click', (event) => {
      opening = event.target.closest('summary')?.parentElement;
    });
    area.addEventListener(
      'toggle',
      (event) => {
        const card = event.target;
        const action = card.querySelector('[data-cast=event]');
        if (!action || !area.contains(card)) return;
        if (card.open && opening === card) {
          opening = null;
          button.dataset.handout = action.dataset.id;
          revealGroup(area, card);
        }
        sync();
      },
      true,
    );
    return sync;
  }

  L.readerTools = { panels, reference, addSearch, materialLinks, revealGroup, handouts };
})();
