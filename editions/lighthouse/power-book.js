// The combat dialog sits above the existing board and keeps the selected turn intact.
(() => {
  const { icon } = window.AtTable;
  const book = window.BookInventory;
  function mount(area, id) {
    window.PowerView.mount(area, id ?? 'finn', {
      dm: true,
      read() {
        const data = book.state();
        return data && (data.powers ?? window.PowerRules.fresh());
      },
      hint: () =>
        window.TableLAN?.active()
          ? 'Изменения видит только игрок этого героя.'
          : 'Сохранение в книге · Для связи с листами откройте «Устройства».',
      async send(key, command) {
        const error = await book.commit(key, command);
        if (!error) window.TableLAN?.refresh();
        return error;
      },
    });
  }
  function fight(id) {
    const dialog = document.createElement('dialog');
    dialog.className = 'fight-powers';
    dialog.setAttribute('aria-label', 'Способности и отдых');
    dialog.innerHTML = `<header class="panel-head"><h2>Способности и отдых</h2><button class="icon-button" aria-label="Вернуться к бою">${icon('close')}</button></header><div class="panel-body"></div>`;
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
    mount(dialog.querySelector('.panel-body'), id);
  }
  window.BookPowers = { mount, fight };
})();
