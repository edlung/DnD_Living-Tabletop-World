// A short, window-local list, separate from the book's confirmed TV offers.
// Never stored, sent to another window or used to publish an existing receipt.
(() => {
  const { el, esc, signed } = window.AtTable;
  const lists = new Map();

  function record(roll, { name, title, formula, total, route, verdict }) {
    const owner = el('hero-card') ? roll.actor : 'book';
    const list = lists.get(owner) ?? [];
    const row = {
      roll,
      name,
      title,
      formula,
      total,
      route,
      verdict,
      calculation:
        roll.faces.join(' + ') +
        (roll.modifier || roll.check || verdict ? ' ' + signed(roll.modifier) : ''),
    };
    list.unshift(row);
    if (list.length > 8) list.pop();
    lists.set(owner, list);
    return (status) => {
      row.route = status;
      // The previous throw can leave the queue while the list is open.
      if (row.label?.isConnected) row.label.textContent = status;
    };
  }
  function attach(dialog, actor, prepare) {
    const list = lists.get(el('hero-card') ? actor : 'book');
    if (!list?.length) return;
    const form = dialog.querySelector('#roll-form');
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'plate-button';
    toggle.dataset.recentRolls = '';
    toggle.textContent = 'Недавние · ' + list.length;
    toggle.setAttribute('aria-controls', 'roll-list');
    toggle.setAttribute('aria-expanded', 'false');
    dialog.querySelector('.panel-head h2').after(toggle);
    const area = document.createElement('section');
    area.id = 'roll-list';
    area.hidden = true;
    area.innerHTML = '<p>Только в этом окне до перезагрузки. Сначала новые.</p>';
    form.before(area);
    function show(open) {
      area.hidden = !open;
      form.hidden = open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'К броску' : 'Недавние · ' + list.length;
      dialog.scrollTop = 0;
    }
    toggle.onclick = () => show(area.hidden);
    for (const row of list) {
      const { roll, name, title, formula, total, route, verdict, calculation } = row;
      const item = document.createElement('article');
      const comparison = verdict ? ' · ' + esc(verdict) : '';
      item.innerHTML = `<div><b>${esc(title)}</b>
        <span>${esc(name)} · ${esc(formula)}</span>
        <strong>${esc(calculation)} = ${total}${comparison}</strong>
        <small>${esc(route)}</small></div>`;
      const label = item.querySelector('small');
      row.label = label;
      dialog.addEventListener(
        'close',
        () => {
          if (row.label === label) row.label = null;
        },
        { once: true },
      );
      if (prepare && !comparison && roll.actor === actor) {
        const action = document.createElement('button');
        action.className = 'paper-action';
        action.textContent = 'Подготовить';
        action.setAttribute('aria-label', 'Подготовить новый бросок · ' + title + ' · ' + formula);
        action.onclick = () => {
          show(false);
          prepare(roll, title);
          toggle.focus({ preventScroll: true });
        };
        item.append(action);
      }
      area.append(item);
    }
  }
  window.RollRecords = { record, attach };
})();
