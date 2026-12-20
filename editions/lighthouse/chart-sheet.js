// Linked charts live only in memory. The offline copy is a separate, explicit file import.
(() => {
  const { tell, esc, panel, exclusive, write, storageKey } = window.AtTable;
  const chart = window.SeaChart,
    view = window.ChartView,
    lan = window.TableLAN;
  const key = 'sheetChart';
  const linked = () => window.TableWindows.linked;
  let live,
    revision,
    proposal,
    hero,
    focusName,
    last,
    connectionState = linked() ? 'waiting' : 'solo';
  function snapshot() {
    const raw = localStorage.getItem(storageKey(key));
    if (raw === null) return null;
    const data = JSON.parse(raw);
    if (!chart.valid(data)) throw new Error(key);
    return data;
  }
  const extension = {
    key,
    version: 12,
    snapshot,
    valid: chart.valid,
    entry: (d) => window.TableBackup.entry(key, d),
    describe: chart.describe,
  };
  function saved() {
    try {
      return snapshot();
    } catch {
      return null;
    }
  }
  const get = () => (linked() ? live : saved());
  const status = (d) => {
    if (linked()) {
      if (connectionState === 'lost')
        return lan?.ended() ? 'Стол закрыт' : 'Нет связи · Ждём книгу';
      if (!d) return lan ? 'Выберите героя за столом' : 'Подключаемся к книге';
      if (!d.sites.length) return 'Мастер ещё не открыл места';
    }
    if (!d) return 'Открыть карту из файла';
    return (
      (linked() ? '' : 'С диска · ') +
      (chart.current(d)?.name ?? 'Старт не отмечен') +
      ' · Мест ' +
      d.sites.length
    );
  };
  async function upload(input, root) {
    const file = input.files?.[0];
    if (!file || linked()) return;
    try {
      if (file.size > 8192) throw new Error(key);
      const d = JSON.parse(await file.text());
      if (!chart.valid(d) || !d.sites.length) throw new Error(key);
      if (
        !root.isConnected ||
        !window.confirm('Заменить карту с диска для этой партии? ' + chart.describe(d))
      )
        return;
      await exclusive(() => {
        if (!linked() && write(key, d)) {
          focusName = null;
          refresh(true);
          tell('Карта сохранена на этом устройстве.');
        }
      });
    } catch {
      tell('Выберите файл карты из книги мастера. Карта на этом устройстве не изменилась.');
    } finally {
      input.value = '';
    }
  }
  async function suggest(b, destination) {
    b.disabled = true;
    const answer = await lan.command({
      action: 'suggest',
      chartVersion: revision,
      destination,
      hero,
    });
    b.disabled = false;
    if (answer?.error || !answer || answer.suggestion !== destination)
      tell('Не удалось предложить путь. Сверьте карту и соединение.');
  }
  function draw(root, d) {
    const local = !linked();
    const intro = local
      ? `<div class="chart-load"><p>Карта с диска обновляется вручную. Попросите мастера выбрать «Скачать карту». Для живой карты войдите по коду игрока или откройте лист из книги.</p>
      <button type="button" class="paper-action" data-chart-upload>Открыть карту из файла</button><input type="file" hidden accept=".json,application/json"></div>`
      : '';
    if (!d?.sites.length) {
      root.innerHTML = `<div class="chart-empty">${window.AtTable.icon('compass')}<h3>${local ? 'Путь команды' : esc(status(d))}</h3>
        ${intro || '<p>Здесь появятся открытые места и маршрут вашей группы.</p>'}</div>`;
    } else {
      const i = Math.max(
        0,
        d.sites.findIndex((s) => s.name === (focusName ?? chart.current(d)?.name)),
      );
      const s = d.sites[i];
      const available = lan && !local && hero && connectionState === 'online';
      const canSuggest = available && i !== d.route.at(-1) && i !== proposal;
      const current = d.route.at(-1) === i;
      const visits = d.route.reduce((n, index) => n + Number(i === index), 0);
      const info = `<section class="chart-action"><small>${view.status(d, i, d.sites.length)}${visits ? ' · Визитов ' + visits : ''}</small>
         <h3>${i + 1} · ${esc(s.name)}</h3>
         ${canSuggest ? '<button class="solid" data-suggest>Предложить путь мастеру</button>' : ''}
         ${available && d.sites[proposal] ? `<p role="status">Вы предложили · ${esc(d.sites[proposal].name)}</p><button class="paper-action" data-cancel-suggest>Отозвать предложение</button>` : ''}
         ${current && d.sites.length === 1 ? '<p>Дальше маршрут отметит мастер.</p>' : ''}</section>`;
      const content = `<div class="chart-columns"><div>
          ${local ? '<b>Копия с диска · Без связи с книгой</b>' : ''}
          ${view.title(d)}${view.plot(d, i)}${view.tools(d)}</div>
        <div>${info}${view.history(d)}<h3>Открытые места · ${d.sites.length}</h3>${view.places(d, i)}</div></div>${intro}`;
      view.render(root, content, d, i, (n) => {
        focusName = d.sites[n].name;
        draw(root, d);
      });
      const offer = root.querySelector('[data-suggest]');
      if (offer) offer.onclick = () => suggest(offer, i);
      const cancel = root.querySelector('[data-cancel-suggest]');
      if (cancel) cancel.onclick = () => suggest(cancel, null);
    }
    if (local) {
      const input = root.querySelector('input');
      input.onchange = () => upload(input, root);
      root.querySelector('[data-chart-upload]').onclick = () => input.click();
    }
  }
  function open() {
    const dialog = panel(
      'Карта мира',
      '<weather-link data-kind="map"></weather-link><camp-link mode="map"></camp-link><road-link></road-link><div class="chart-board" data-chart-sheet></div>',
    );
    focusName = null;
    draw(dialog.querySelector('[data-chart-sheet]'), get());
    dialog.scrollTop = 0;
  }
  function refresh(force = false) {
    const d = get();
    const stamp = JSON.stringify([d, hero, proposal, connectionState, linked()]);
    if (!force && stamp === last) return;
    last = stamp;
    const small = document.querySelector('[data-open-chart] small');
    if (small) small.textContent = status(d);
    const root = document.querySelector('#panel[open] [data-chart-sheet]');
    if (root) draw(root, d);
  }
  function receive(d, version, mine, seat) {
    if (!chart.valid(d)) d = null;
    if (
      hero !== seat ||
      chart.current(d)?.name !== chart.current(live)?.name ||
      !d?.sites.some((s) => s.name === focusName)
    )
      focusName = null;
    live = d;
    hero = seat;
    revision = version;
    proposal = mine;
    refresh();
  }
  function connection(next) {
    connectionState = next;
    if (next === 'lost' || next === 'solo') receive(null);
    else refresh();
  }
  function bind() {
    document.querySelector('[data-open-chart]').onclick = open;
    refresh(true);
  }
  window.AtTable.watchSaved(() => {
    if (!linked()) refresh();
  });
  window.ChartSheet = { extension, bind, open, receive, connection };
})();
