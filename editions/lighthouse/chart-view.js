// One geometry for the book, the ship's chart and the confirmed TV frame.
(() => {
  const { esc, icon } = window.AtTable;
  const { current } = window.SeaChart;
  const status = (d, i, count) =>
    i >= count
      ? 'Скрыто'
      : i === d.route.at(-1)
        ? 'Группа здесь'
        : d.route.includes(i)
          ? 'Посетили'
          : 'Открыто';
  function lines(d) {
    const routes = new Map();
    d.route.slice(1).forEach((to, n) => {
      const from = d.route[n];
      if (from === to) return;
      const a = d.sites[from],
        b = d.sites[to];
      const dx = (b.x - a.x) * 400,
        dy = (b.y - a.y) * 300;
      const curve = Math.min(0.21, 40 / Math.hypot(dx, dy));
      const path = `M${a.x * 400} ${a.y * 300} q${dx / 2 - dy * curve} ${dy / 2 + dx * curve} ${dx} ${dy}`;
      routes.delete(path);
      routes.set(path, n === d.route.length - 2 ? 'last' : '');
    });
    return `<svg aria-hidden="true" viewBox="0 0 400 300" preserveAspectRatio="none" class="chart-lines">${[...routes].map(([path, k]) => `<g class="${k}"><path d="${path}"/><path d="${path}"/></g>`).join('')}</svg>`;
  }
  function marks(d, selected, count = d.sites.length, interactive = true) {
    return (
      lines(d) +
      d.sites
        .map((s, i) => {
          const here = i === d.route.at(-1);
          const css = `class="chart-pin ${i >= count ? 'unknown' : here ? 'here' : d.route.includes(i) ? 'visited' : 'known'}" style="left:${100 * s.x}%;top:${100 * s.y}%"`;
          const number = `<b>${i >= count ? '+' : i + 1}</b>`;
          return interactive
            ? `<button type="button" ${css} data-pin="${i}" aria-pressed="${i === selected}" aria-label="${esc(s.name)} · ${status(d, i, count)}">${number}</button>`
            : `<span ${css} aria-label="${esc(s.name)} · ${status(d, i, count)}">${number}<span class="chart-label ${s.y > 0.7 ? 'above' : ''}">${esc(s.name)}</span></span>`;
        })
        .join('')
    );
  }
  function title(d) {
    const here = current(d);
    const prev = d.sites[d.route.at(-2)];
    return `<div class="chart-title" role="status"><div><small>${here ? 'Группа здесь' : 'Путь команды'}</small>
     <strong data-chart-current>${esc(here?.name ?? 'Старт не отмечен')}</strong>
     ${prev ? `<span>Раньше · ${esc(prev.name)}</span>` : ''}</div>${here ? `<b aria-label="На карте ${d.route.at(-1) + 1}">◆ ${d.route.at(-1) + 1}</b>` : ''}</div>`;
  }
  // Only discovered coasts are drawn on the player's chart.
  function coasts(d) {
    const coast =
      'M-40 6l8-9 5 1 3-9 12 3 5-9 14-5 7 7 10-2 6 9-2 5 10 9-15 7-8-3-7 9-13-3-11 4-9-9-7 2Z';
    return `<svg class="chart-coasts" aria-hidden="true" viewBox="0 0 400 300">
      ${d.sites
        .map(
          (
            s,
            i,
          ) => `<g transform="translate(${s.x * 400} ${s.y * 300}) rotate(${((i % 3) - 1) * 25})">
       <path d="${coast}" fill="none" stroke="#88c1b4" opacity=".42" stroke-width="7"/>
       <path d="${coast}" fill="#ad9866" stroke="#ffe5b5" stroke-width="1.6"/>
       <path d="${coast}" transform="scale(.88 .77)" fill="#56795b"/>
       <path d="M-32 0l6-9 6 9M18-2l6-9 5 8M-29 2l5-6 4 6" stroke="#d2cea0" fill="#8b9c76"/>
       <path d="M-42 22l6-4 6 4 6-4 6 4m38 2 4-3 4 3 4-3 4 3" stroke="#baf1df" fill="none"/>
      </g>`,
        )
        .join('')}</svg>`;
  }
  function plot(d, selected, count = d.sites.length, painted = false) {
    return `<div class="chart-view"><div class="chart-canvas ${painted ? 'painted' : ''}">
      ${painted ? '' : `<div class="chart-compass" aria-hidden="true">С${icon('compass')}</div>${coasts(d)}`}
      ${marks(d, selected, count)}</div></div>`;
  }
  function places(d, selected, count = d.sites.length) {
    return `<div class="chart-places">${d.sites.map((s, i) => `<button type="button" data-shore="${i}" aria-pressed="${i === selected}"><b>${i < count ? i + 1 : '+'}</b><span>${esc(s.name)}<small>${status(d, i, count)}</small></span></button>`).join('')}</div>`;
  }
  const history = (d) =>
    d.route.length
      ? `<details class="chart-history"><summary>Все остановки · ${d.route.length}</summary>
  <ol reversed>${[...d.route]
    .reverse()
    .map(
      (i, n) =>
        `<li><button type="button" data-track="${i}">${esc(d.sites[i].name)}${n === 0 ? ' · Здесь' : ''}</button></li>`,
    )
    .join('')}</ol></details>`
      : '';
  const tools = (
    d,
  ) => `<div class="chart-tools"><button type="button" class="paper-action" data-chart-zoom aria-pressed="false">Увеличить</button>
    <button type="button" class="paper-action" data-locate ${current(d) ? '' : 'disabled'}>${icon('pin')} К группе</button></div>`;
  function render(root, content, d, selected, choose) {
    const expanded = root.querySelector('.chart-history')?.open;
    const prior = root.querySelector('[data-chart-current]')?.textContent;
    const zoom = root.querySelector('.chart-canvas')?.classList.contains('wide');
    const before = root.querySelector('.chart-view');
    const pos = [before?.scrollLeft ?? 0, before?.scrollTop ?? 0];
    const focus = document.activeElement;
    const key = root.contains(focus)
      ? focus.getAttributeNames().find((k) => k.startsWith('data-'))
      : null;
    const page = root.closest('dialog');
    const top = page?.scrollTop;
    root.innerHTML = content;
    const view = root.querySelector('.chart-view'),
      canvas = root.querySelector('.chart-canvas');
    const history = root.querySelector('.chart-history');
    if (history) history.open = !!expanded;
    const zoomButton = root.querySelector('[data-chart-zoom]');
    function scale(large, reset) {
      canvas.classList.toggle('wide', large);
      zoomButton.textContent = large ? 'Вся карта' : 'Увеличить';
      zoomButton.setAttribute('aria-pressed', String(large));
      const site = d.sites[selected];
      if (reset && site) {
        view.scrollLeft = site.x * canvas.clientWidth - view.clientWidth / 2;
        view.scrollTop = site.y * canvas.clientHeight - view.clientHeight / 2;
      } else [view.scrollLeft, view.scrollTop] = pos;
    }
    if (zoomButton) {
      scale(!!zoom, !!zoom && prior !== current(d)?.name && selected === d.route.at(-1));
      zoomButton.onclick = () => scale(!canvas.classList.contains('wide'), true);
    }
    if (key)
      root
        .querySelector(`[${key}="${CSS.escape(focus.getAttribute(key))}"]`)
        ?.focus({ preventScroll: true });
    if (page) page.scrollTop = top;
    root
      .querySelectorAll('[data-pin],[data-shore],[data-track],[data-locate]')
      .forEach((button) => {
        button.onclick = () => {
          const { pin, shore, track } = button.dataset;
          const i = Number(pin ?? shore ?? track ?? d.route.at(-1));
          if (!d.sites[i]) return;
          choose(i);
          const marker = root.querySelector(`[data-pin="${i}"]`);
          if (pin === undefined) {
            marker?.focus({ preventScroll: true });
            marker?.scrollIntoView({ block: 'center', inline: 'center' });
          }
          if (root.clientWidth < 680 && !button.hasAttribute('data-locate'))
            root.querySelector('.chart-action')?.scrollIntoView({ block: 'nearest' });
        };
      });
  }
  // The overlay occupies the actual painted rectangle, including the TV pan and zoom.
  function overlay(map, box, d) {
    const layer = map.querySelector('.chart-overlay');
    const id = d?.sites.length ? JSON.stringify(d) : '';
    if (!id || map.dataset.chart !== id) {
      layer?.remove();
      map.querySelector('.chart-position')?.remove();
      delete map.dataset.chart;
      if (!id) return;
      map.dataset.chart = id;
      const place = current(d);
      map.insertAdjacentHTML(
        'beforeend',
        `<div class="chart-overlay">${marks(d, null, d.sites.length, false)}</div>
      <div class="chart-position">${place ? `Группа здесь · ${d.route.at(-1) + 1} · ${esc(place.name)}` : `Открыто мест · ${d.sites.length}`}</div>`,
      );
    }
    const node = map.querySelector('.chart-overlay');
    Object.assign(node.style, box);
    node.style.setProperty('--label-w', parseFloat(box.width) * 0.205 + 'px');
  }
  window.ChartView = { plot, places, title, history, tools, render, status, overlay };
})();
