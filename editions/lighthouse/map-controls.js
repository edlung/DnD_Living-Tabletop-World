// Only the active map accepts the DM's pointer. Keep the preview at full extent.
(() => {
  const { home, fit, display } = window.MapFocus;
  let current = home();
  const { el } = window.AtTable;
  function connect(windows, isMap) {
    function pushChart() {
      const d = window.ChartBook.snapshot();
      if (!window.TableLAN?.active()) {
        windows.send('player', d);
        if (isMap()) windows.send('tv', d);
      }
      if (el('cast-preview')?.querySelector('.frame-map')) window.MapFocus.chart(d);
    }
    window.addEventListener('chart-change', pushChart);
    return () => {
      windows.send('tv', current);
      pushChart();
    };
  }
  function preview(dialog, windows, kind, mapActive) {
    mount(
      dialog.querySelector('[data-focus-map]'),
      mapActive() ? el('cast-preview').querySelector('.frame-map') : null,
      (p) => mapActive() && windows.send('tv', p),
    );
    dialog.querySelector('[data-chart-control]')?.remove();
    if (kind === 'map') {
      const preview = el('cast-preview').querySelector('.frame-map');
      if (!mapActive()) window.MapFocus.display(preview, window.MapFocus.home(), true);
      window.MapFocus.chart(window.ChartBook.snapshot());
      const tools = dialog.querySelector('[data-focus-map]');
      tools.insertAdjacentHTML(
        'afterend',
        '<button type="button" class="paper-action" data-chart-control>Места и путь команды</button>',
      );
      dialog.querySelector('[data-chart-control]').onclick = () => window.ChartBook.open();
    }
  }

  function mount(host, map, send) {
    host.hidden = !map;
    if (!map) {
      display(null);
      return;
    }
    host.innerHTML = `<div class="focus-tools">
      <button class="paper-action" data-out aria-label="Уменьшить карту">−</button>
      <output aria-live="polite"></output>
      <button class="paper-action" data-in aria-label="Увеличить карту">+</button>
      <button class="paper-action" data-unpin>Сбросить</button>
      ${window.SeaChart.current(window.ChartBook.snapshot()) ? '<button type="button" class="paper-action" data-focus-party>К группе</button>' : ''}
      </div><p>Нажатие и стрелки двигают только указку. «+» приближает карту.</p>`;
    const minus = host.querySelector('[data-out]');
    const plus = host.querySelector('[data-in]');
    const clear = host.querySelector('[data-unpin]');
    function update(next) {
      if (next && !send(next)) return;
      if (next) current = next;
      display(map, current, true);
      minus.disabled = current.zoom === 1;
      plus.disabled = current.zoom === 3;
      clear.disabled = !current.marked && current.zoom === 1;
      host.querySelector('output').textContent = 'ТВ · ' + current.zoom + '×';
    }
    const mark = (x, y) => update({ ...current, x, y, marked: true });
    minus.onclick = () => update({ ...current, zoom: current.zoom - 1 });
    plus.onclick = () => update({ ...current, zoom: current.zoom + 1 });
    clear.onclick = () => update(home());
    const party = host.querySelector('[data-focus-party]');
    if (party)
      party.onclick = () => {
        const s = window.SeaChart.current(window.ChartBook.snapshot());
        if (s)
          update({ type: 'spot', x: s.x, y: s.y, zoom: Math.max(2, current.zoom), marked: false });
      };
    map.tabIndex = 0;
    map.setAttribute('role', 'button');
    map.setAttribute('aria-label', 'Указать место на карте · Стрелки или нажатие');
    map.onclick = (e) => {
      const rect = map.getBoundingClientRect();
      const box = fit(map);
      if (!box) return;
      const x = (((e.clientX - rect.left) / rect.width - 0.5) * box.w) / box.width + 0.5;
      const y = (((e.clientY - rect.top) / rect.height - 0.5) * box.h) / box.height + 0.5;
      if (x >= 0 && x <= 1 && y >= 0 && y <= 1) mark(x, y);
    };
    map.onkeydown = (e) => {
      const delta = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowDown: [0, 1],
        ArrowUp: [0, -1],
        Enter: [0, 0],
        ' ': [0, 0],
      }[e.key];
      if (!delta) return;
      e.preventDefault();
      const clamp = (n) => Math.min(1, Math.max(0, n));
      mark(clamp(current.x + delta[0] * 0.04), clamp(current.y + delta[1] * 0.04));
    };
    update();
  }
  window.MapControls = {
    connect,
    preview,
    reset: () => {
      current = home();
    },
  };
})();
