// The desk keeps its private preview. The receiver only reports its viewport,
// the last public frame ticket and the state of the public dice overlay.
(() => {
  const { el, icon, panel } = window.AtTable;
  const kinds = {
    place: ['Сцена', 'pin'],
    map: ['Карта мира', 'map'],
    battle: ['Бой', 'swords'],
    portrait: ['Портрет', 'people'],
    event: ['Событие', 'quill'],
    interlude: ['Переход', 'compass'],
  };
  const caption = (f) =>
    f.kind === 'battle'
      ? f.title + ' · Раунд ' + f.round + ' · Ходит ' + f.pieces[f.turn].name
      : (f.title ?? 'Ожидание');

  function open(windows) {
    const tabs = Object.entries(kinds)
      .map(
        ([key, [label, symbol]]) =>
          `<button class="cast-kind" data-kind="${key}" ${key === 'interlude' ? 'data-interludes' : ''}>${icon(symbol)}${label}</button>`,
      )
      .join('');
    const dialog = panel(
      'Пульт ТВ',
      `
      <div class="cast-status">
        <div><span role="status" data-now></span><span data-display-size></span><span data-private-now hidden></span></div>
        <button class="paper-action" data-live-battle hidden>К бою</button>
        <button class="paper-action" data-live-map hidden>К карте</button>
        <button class="paper-action" data-to-field aria-label="Вернуться к полю" hidden>↑<span> К полю</span></button>
        <button class="paper-action" data-tv-window>${icon('monitor')}<span></span></button>
      </div>
      <div class="cast-kinds">${tabs}</div>
      <div id="cast-select"></div>
      <div class="cast-stage">
        <p data-next-frame></p>
        <div class="cast-preview" aria-label="Предпросмотр" id="cast-preview"></div>
        <div class="queue-actions" hidden>
          <button class="paper-action" data-previous-turn>Предыдущий ход</button>
          <button class="paper-action" data-skip>Пропустить ход</button>
          <button class="paper-action" data-rewind disabled>Отменить перемещение</button>
        </div>
        <details data-full-card hidden><summary>Прочитать целиком</summary><h3></h3><p></p></details>
      </div>
      <section data-focus-map hidden></section>
      <p class="panel-intro" id="tv-guide"></p>
      <div class="encounter-info" hidden>
        <div class="ledger" data-effects></div>
        <div data-order></div>
        <div data-battle-stats></div>
      </div>
      <button class="paper-action" data-restart hidden>Начать бой заново</button>
      <footer class="cast-actions">
        <button class="solid" data-project>${icon('monitor')}Показать на ТВ</button>
        <button class="subtle" data-private-battle hidden>Вести за ширмой</button>
        <button class="solid" data-turn hidden>Следующий ход</button>
        <button class="subtle" data-move hidden>Переместить</button>
        <button class="subtle" data-fight-dice hidden>Кубики</button>
        <button class="subtle" data-advance-tv hidden></button>
        <button class="subtle" data-idle aria-keyshortcuts="Shift+H" title="Скрыть кадр и все броски · Shift + H (Р)">Скрыть показ</button>
      </footer>`,
    );
    const find = (s) => dialog.querySelector(s);
    find('.panel-head h2').after(find('.cast-status'));
    const setup = document.createElement('div');
    setup.className = 'cast-setup';
    find('.cast-kinds').before(setup);
    setup.append(find('.cast-kinds'), el('cast-select'), find('[data-focus-map]'), el('tv-guide'));
    const roster = document.createElement('section');
    roster.dataset.roster = '';
    roster.hidden = true;
    setup.append(roster);
    dialog.append(find('.cast-actions'));
    find('[data-tv-window]').onclick = () => {
      if (windows.open('tv')) windows.focus('tv');
    };
    find('[data-advance-tv]').onclick = (e) => {
      const id = e.currentTarget.dataset.throwId;
      if (id && id === receipt?.roll) windows.send('tv', { type: 'advance', id });
    };
    return dialog;
  }

  let ticket, receipt, localDisplay, lastBattle;
  window.addEventListener('inventory-change', () => {
    if (!lastBattle || !ticket) return;
    const { windows, frame, spans } = lastBattle;
    if (JSON.stringify(window.CharmState.project(frame)) !== JSON.stringify(spans))
      send(windows, frame);
  });
  function sendWeather() {
    if (!ticket || !localDisplay || window.TableLAN?.active()) return;
    const { windows, kind } = localDisplay;
    const data = window.BookInventory.state()?.adventure;
    const value = window.WeatherRules.project(data, kind);
    if (kind === 'map')
      windows.send('tv', { type: 'road', ticket, sign: window.RoadRules.project(data, kind) });
    windows.send('tv', { type: 'weather', ticket, value });
  }
  window.addEventListener('inventory-change', sendWeather);
  function reset() {
    lastBattle = ticket = receipt = null;
  }
  function send(windows, frame, move = false) {
    ticket = window.TableWindows.nonce();
    const spans = window.CharmState.project(frame);
    lastBattle = frame.kind === 'battle' ? { windows, frame: { ...frame }, spans } : null;
    if (lastBattle) {
      delete lastBattle.frame.footsteps;
      delete lastBattle.frame.zone;
    }
    windows.send('tv', { type: 'frame', frame: spans ? { ...frame, spans } : frame, ticket, move });
    localDisplay = ['map', 'battle'].includes(frame.kind) ? { windows, kind: frame.kind } : null;
    sendWeather();
  }
  function acknowledge(p) {
    if (
      p?.type !== 'display' ||
      Object.keys(p).length !== 8 ||
      !ticket ||
      p.ticket !== ticket ||
      ![p.width, p.height].every((n) => Number.isInteger(n) && n >= 0 && n <= 100000) ||
      typeof p.full !== 'boolean' ||
      !Number.isInteger(p.waiting) ||
      p.waiting < 0 ||
      p.waiting > 12 ||
      !['clear', 'rolling', 'result'].includes(p.phase) ||
      (p.phase === 'clear'
        ? p.roll !== ''
        : typeof p.roll !== 'string' || !/^[a-f0-9]{32}$/.test(p.roll))
    )
      return false;
    receipt = p;
    return true;
  }
  function current(active, frame) {
    if (!active) return 'ТВ закрыт';
    if (!ticket || ticket !== receipt?.ticket) return 'Подключение · ' + caption(frame);
    const overlay =
      receipt.phase === 'clear' ? '' : receipt.phase === 'rolling' ? 'Бросок · ' : 'Итог броска · ';
    return 'На ТВ сейчас · ' + overlay + caption(frame);
  }
  function live(active, frame, battle) {
    const dialog = el('panel');
    const find = (s) => dialog.querySelector(s);
    const now = find('[data-now]');
    if (!now) return;
    const ready = active && ticket && receipt?.ticket === ticket;
    now.closest('header').classList.toggle('live', active);
    now.toggleAttribute('data-confirmed', !!ready);
    now.textContent = current(active, frame);
    find('[data-display-size]').textContent = ready
      ? `${receipt.width} × ${receipt.height} · ${receipt.full ? 'Во весь экран' : 'В окне'}`
      : '';
    const connect = find('[data-tv-window]');
    const label = active
      ? window.TableLAN?.active()
        ? 'ТВ по Wi-Fi'
        : 'К окну ТВ'
      : 'Подключить ТВ';
    connect.setAttribute('aria-label', label);
    connect.querySelector('span').textContent = label;
    connect.title = active
      ? 'Перейти в окно показа'
      : 'Открыть нейтральную заставку без показа кадра';
    find('[data-live-battle]').hidden =
      !active || !battle || find('[data-turn]').dataset.live === 'true';
    find('[data-live-map]').hidden =
      !active || frame.kind !== 'map' || !!find('#cast-preview .frame-map');
    const advance = find('[data-advance-tv]');
    advance.hidden = !ready || receipt.phase !== 'result';
    advance.dataset.throwId = advance.hidden ? '' : receipt.roll;
    advance.textContent = receipt?.waiting
      ? 'Следующий бросок · ' + receipt.waiting
      : 'Убрать итог';
    if (!active) find('[data-project]').hidden = false;
    const heading = find('[data-next-frame]');
    if (heading.dataset.title) {
      const same = ready && heading.dataset.same === 'true';
      const label = !same
        ? 'К показу'
        : receipt.phase !== 'clear'
          ? 'После броска'
          : frame.kind === 'map'
            ? 'Управление картой'
            : 'Уже на ТВ';
      heading.textContent = label + ' · ' + heading.dataset.title;
    }
    el('tv-guide').textContent = !active
      ? '«Подключить ТВ» откроет заставку. Перенесите окно на телевизор и нажмите «Во весь экран».'
      : ready && receipt.phase !== 'clear'
        ? 'Итог закрывает кадр. Уберите его здесь или дождитесь окончания показа. «Скрыть показ» также очистит очередь.'
        : frame.kind === 'map' && find('#cast-preview .frame-map')
          ? 'Выбор точки и масштаб сразу видны на ТВ.'
          : 'Выбирайте кадр здесь. Игроки увидят его после нажатия «Показать на ТВ». Скрыть показ можно клавишами Shift + H (Р).';
  }
  window.CastPanel = {
    open,
    send,
    acknowledge,
    reset,
    current,
    live,
    caption,
    label: (key) => kinds[key][0],
  };
})();
