// The book retains page references. Only explicitly disclosed names, positions and stops leave it.
(() => {
  const { pages, places } = window.Lantern;
  const world = window.TableWorld,
    chart = window.SeaChart,
    view = window.ChartView;
  const { tell, esc, watchSaved } = window.AtTable;
  const keys = Object.keys(places);
  const site = (key) => {
    const { name, x, y } = places[key];
    return { name, x, y };
  };
  function project(data) {
    return {
      ...chart.empty(),
      sites: data.opened.map(site),
      route: data.route.map((n) => data.opened.indexOf(pages[n].chapter.place)),
    };
  }
  function snapshot() {
    const data = world.current();
    return data.shared ? project(data) : chart.empty();
  }
  function download(d) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(d)], { type: 'application/json' }));
    link.download = 'lighthouse-map-' + (window.TableSlots.id + 1) + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  let active,
    last,
    proposals = [];
  const signature = (data) => JSON.stringify([data.opened, data.route, !!data.shared]);
  function refresh() {
    const data = world.current();
    const stamp = signature(data);
    if (stamp === last) return;
    last = stamp;
    document.querySelector('[data-proposed]')?.removeAttribute('data-proposed');
    proposals = [];
    window.dispatchEvent(new Event('chart-change'));
    window.TableLAN?.refresh();
    active?.(data);
  }
  function suggest(rows) {
    if (JSON.stringify(proposals) === JSON.stringify(rows)) return;
    const incoming = rows.find((r) => !proposals.some((p) => p.by === r.by && p.name === r.name));
    if (incoming && !document.querySelector('[data-chart-book]'))
      tell(
        window.LighthouseHeroes[incoming.by].name.split(' ')[0] +
          ' предлагает путь · ' +
          incoming.name +
          ' · См. «Карта мира»',
      );
    proposals = rows;
    active?.(world.current());
    const tab = document.querySelector('[data-mode="chart"]');
    if (tab) tab.toggleAttribute('data-proposed', !!rows.length);
  }
  function mount(area, page, selectedTV, chosen) {
    const here = page.chapter.place;
    let selected = chosen ?? pages[world.current().route.at(-1)]?.chapter.place ?? here;
    area.innerHTML = '<div class="chart-board" data-chart-book></div>';
    const root = area.firstElementChild;
    const find = (s) => root.querySelector(s);
    function draw(data) {
      if (!root.isConnected) return;
      const known = data.opened.length;
      const ids = [...data.opened, ...keys.filter((k) => !data.opened.includes(k))];
      const d = project(data),
        all = { ...d, sites: ids.map(site) };
      const target = selected;
      const i = ids.indexOf(target);
      const hidden = i >= known,
        visited = d.route.includes(i),
        at = d.route.at(-1) === i;
      const shared = data.shared;
      const first = !shared && !known;
      const visible = shared || first;
      const steps = data.route.length;
      const arrived = first
        ? 'Начать и показать'
        : !steps
          ? 'Начать здесь'
          : visited
            ? 'Вернуться сюда'
            : 'Переместить группу';
      const vote = proposals.filter(
        (r) => shared && d.sites[r.destination] && r.name === d.sites[r.destination].name,
      );
      const content = `<div class="chart-columns"><div>${view.title(d)}
        ${view.plot(all, i, known, true)}
        ${view.tools(d)}
        <div class="chart-key"><span>+ Скрыто</span><span>○ Открыто</span><span>● Посетили</span><span>◆ Группа</span></div>
        </div><div>
        <weather-link data-kind="map"></weather-link><camp-link mode="map"></camp-link><road-link></road-link><section class="chart-action"><small>${view.status(all, i, known)}${here === selected ? ' · Сцена книги' : ''}</small>
        <h3>${esc(places[selected].name)}</h3>
        <div class="chart-tools">
        ${hidden ? `<button type="button" class="solid" data-discover>${visible ? 'Открыть игрокам' : 'Отметить открытым'}</button>` : ''}
        ${!at ? `<button type="button" class="${hidden ? 'subtle' : 'solid'}" data-travel ${steps >= 120 ? 'disabled' : ''}>${hidden && steps ? 'Открыть и перейти' : arrived}</button>` : ''}
        ${!hidden && !visited ? '<button type="button" class="paper-action" data-conceal>Скрыть место</button>' : ''}
        ${here !== selected ? '<button type="button" class="paper-action" data-this-page>К месту сцены</button>' : ''}</div>
        <p>${steps >= 120 ? 'Уже 120 остановок. Можно отменить последнюю.' : at ? 'Перейдите к другому месту, чтобы продолжить путь.' : hidden ? 'Открытие добавит место без перехода. Прибытие откроет его и передвинет группу.' : 'Переход сохранится в маршруте. Страница книги останется на месте.'}</p></section>
        <section class="chart-share"><strong>${shared ? 'Карта открыта команде' : first ? 'Начало путешествия' : 'Только в книге'}</strong>
        <p>${visible ? 'Открытые места и маршрут увидят игроки, а при показе карты — и ТВ.' : 'Проверьте отметки перед показом. Игроки увидят все открытые места и весь путь.'}</p>
        <div class="chart-tools">
        ${!first ? `<button class="${shared ? 'paper-action' : 'solid'}" data-share-chart>${shared ? 'Скрыть отметки от всех' : 'Показать команде'}</button>` : ''}
        <button class="paper-action" data-chart-tv>Карта для ТВ</button>
        ${shared && known ? '<button class="paper-action" data-chart-file>Скачать карту</button>' : ''}</div></section>
        ${vote.length ? `<div class="chart-votes" role="status"><strong>Куда предлагают пойти</strong>${vote.map((r) => `<button type="button" data-shore="${r.destination}" class="paper-action">${esc(window.LighthouseHeroes[r.by].name.split(' ')[0])} · ${esc(r.name)}</button>`).join('')}</div>` : ''}
        ${steps ? `<button type="button" class="paper-action" data-undo-stop>Отменить остановку · ${esc(chart.current(d).name)}</button>` : ''}
        ${view.history(d)}
        </div></div><h3>Места архипелага · Открыто ${known} из ${keys.length}</h3>${view.places(all, i, known)}`;
      view.render(root, content, all, i, (n) => {
        selected = ids[n];
        draw(data);
      });
      const change = (fn) =>
        world.change(
          data,
          (next) => {
            fn(next);
            return next;
          },
          () => {
            if (root.isConnected && root.clientWidth < 680)
              find('.chart-title').scrollIntoView({ block: 'center' });
            tell('Карта сохранена');
          },
        );
      const bind = (sel, run) => {
        const b = find(sel);
        if (b) b.onclick = run;
      };
      bind('[data-this-page]', () => {
        selected = here;
        draw(data);
      });
      bind('[data-discover]', () =>
        change((next) => {
          next.opened.push(target);
          if (first) next.shared = true;
        }),
      );
      bind('[data-conceal]', () =>
        change((next) => {
          next.opened.splice(i, 1);
        }),
      );
      bind('[data-travel]', () =>
        change((next) => {
          if (hidden) next.opened.push(target);
          if (first) next.shared = true;
          next.route.push(
            here === target ? page.index : pages.find((f) => f.chapter.place === target).index,
          );
        }),
      );
      bind('[data-undo-stop]', () =>
        change((next) => {
          next.route.pop();
          selected = pages[next.route.at(-1)]?.chapter.place ?? selected;
        }),
      );
      bind('[data-share-chart]', () =>
        change((next) => {
          if (shared) delete next.shared;
          else next.shared = true;
        }),
      );
      bind('[data-chart-tv]', selectedTV);
      bind('[data-chart-file]', () => {
        const latest = snapshot();
        if (!latest.sites.length || JSON.stringify(d) !== JSON.stringify(latest))
          return tell('Карта изменилась. Сверьте её перед сохранением.');
        download(latest);
      });
    }
    active = draw;
    draw(world.current());
  }
  window.ChartBook = { mount, snapshot, suggest };
  window.addEventListener('world-change', refresh);
  watchSaved(refresh);
  last = signature(world.current());
})();
