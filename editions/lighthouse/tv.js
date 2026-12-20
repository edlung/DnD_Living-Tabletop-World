(() => {
  const { el, tell } = window.AtTable;
  const frames = window.PublicFrames,
    rolls = window.TableRolls,
    queue = [];
  const link = window.RollLink;
  let active, timer, ticket, board;
  const fullScreen = () => Boolean(document.fullscreenElement || document.webkitFullscreenElement);

  function report() {
    if (!ticket) return;
    host.send({
      type: 'display',
      ticket,
      width: innerWidth,
      height: innerHeight,
      full: fullScreen(),
      phase: !active ? 'clear' : active.visible ? 'result' : 'rolling',
      roll: active?.id ?? '',
      waiting: queue.length,
    });
  }
  // A TV has no reader to scroll the handout. Fit the actual typeset lines
  // again when the local typeface arrives or the window changes displays.
  function fit() {
    const card = el('frame').querySelector('.frame-event .frame-caption');
    if (!card) return;
    const body = card.querySelector('p');
    body.style.removeProperty('font-size');
    let upper = parseFloat(getComputedStyle(body).fontSize);
    let lower = Math.min(upper, 12);
    const fits = () =>
      card.scrollHeight <= card.clientHeight && card.scrollWidth <= card.clientWidth;
    if (fits()) return;
    for (let i = 0; i < 8; i++) {
      const next = (lower + upper) / 2;
      body.style.fontSize = next + 'px';
      if (fits()) lower = next;
      else upper = next;
    }
    body.style.fontSize = lower + 'px';
  }
  document.fonts.addEventListener('loadingdone', fit);
  window.addEventListener('resize', () => {
    fit();
    report();
  });
  function reset() {
    clearTimeout(timer);
    queue.length = 0;
    active = null;
    rolls.clear();
  }
  function road(sign) {
    const bar = el('road-screen');
    const text =
      el('frame').querySelector('.frame-map') && typeof sign === 'string' && sign.length <= 100
        ? sign
        : '';
    if (bar.textContent !== text) bar.textContent = text;
    bar.hidden = !text;
  }
  function weather(value) {
    const strip = el('wx-screen'),
      r = window.WeatherRules;
    const kind = board ? 'battle' : el('frame').querySelector('.frame-map') ? 'map' : '';
    if (board) window.SightView.refresh(el('frame'), board, r.validScreen(value) ? value : null);
    const text = kind && r.validScreen(value) ? r.summary(value, kind) : '';
    if (strip.textContent !== text) strip.textContent = text;
    strip.hidden = !text;
  }
  function disconnected() {
    weather(null);
    road(null);
    board = null;
    ticket = null;
    reset();
    window.MapFocus.display(null);
    el('frame').innerHTML = frames.markup({ kind: 'idle' }, false);
  }
  function signal(item, phase) {
    host.send(link.status(item.id, phase));
  }
  function finish(item) {
    if (active !== item) return;
    clearTimeout(timer);
    signal(item, 'done');
    active = null;
    rolls.clear();
    void next();
    if (!active) report();
  }
  function label() {
    const advance = el('throw').querySelector('[data-next-throw]');
    if (advance) advance.textContent = queue.length ? 'Следующий · ' + queue.length : 'Убрать итог';
  }
  async function next() {
    if (active || !queue.length) return;
    const item = queue.shift();
    active = item;
    signal(item, 'rolling');
    report();
    const completed = await rolls.play(item.roll, { tv: true });
    if (!completed || active !== item) return;
    const advance = document.createElement('button');
    advance.className = 'plate-button advance-roll';
    advance.dataset.nextThrow = '';
    advance.onclick = () => finish(item);
    el('throw').append(advance);
    label();
    item.visible = true;
    reveal();
    signal(item, 'visible');
    report();
    timer = setTimeout(() => finish(item), item.duration);
  }
  disconnected();
  const host = window.TableWindows.join(
    'tv',
    (packet) => {
      if (packet?.type === 'frame' && frames.valid(packet.frame)) {
        if (packet.frame.kind === 'idle') reset();
        window.MapFocus.display(null);
        el('frame').innerHTML = frames.markup(
          packet.frame,
          true,
          packet.move === true ? board : null,
        );
        board = packet.frame.kind === 'battle' ? packet.frame : null;
        weather(null);
        road(null);
        ticket =
          typeof packet.ticket === 'string' && /^[a-f0-9]{32}$/.test(packet.ticket)
            ? packet.ticket
            : null;
        fit();
        report();
      }
      if (
        packet?.type === 'advance' &&
        Object.keys(packet).length === 2 &&
        active?.visible &&
        packet.id === active.id
      ) {
        finish(active);
      }
      if (packet?.type === 'road' && ticket && packet.ticket === ticket) road(packet.sign);
      if (packet?.type === 'weather' && ticket && packet.ticket === ticket) weather(packet.value);
      if (window.SeaChart.valid(packet) && el('frame').querySelector('.frame-map'))
        window.MapFocus.chart(packet);
      if (window.MapFocus.valid(packet)) {
        window.MapFocus.display(el('frame').querySelector('.frame-map'), packet);
      }
      if (link.valid(packet)) {
        queue.push({ id: packet.id, roll: packet.roll, duration: packet.duration });
        signal(packet, 'queued');
        label();
        if (active) report();
        void next();
      }
    },
    disconnected,
  );
  const full = el('fullscreen');
  full.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.webkitFullscreenElement) document.webkitExitFullscreen();
      else if (document.documentElement.requestFullscreen)
        await document.documentElement.requestFullscreen();
      else if (document.documentElement.webkitRequestFullscreen)
        document.documentElement.webkitRequestFullscreen();
      else tell('Разверните окно через меню браузера «Вид → Во весь экран».');
    } catch {
      tell('Разверните окно через меню браузера «Вид → Во весь экран».');
    }
  };
  function describe() {
    const label = fullScreen() ? 'Выйти из полного экрана' : 'Во весь экран';
    full.setAttribute('aria-label', label);
    full.lastElementChild.textContent = label;
    report();
  }
  document.addEventListener('fullscreenchange', describe);
  document.addEventListener('webkitfullscreenchange', describe);
  let timeout;
  function reveal() {
    document.body.classList.remove('quiet');
    clearTimeout(timeout);
    timeout = setTimeout(() => document.body.classList.add('quiet'), 3000);
  }
  document.addEventListener('pointermove', reveal);
  document.addEventListener('pointerdown', reveal);
  document.addEventListener('keydown', reveal);
  reveal();
})();
