(() => {
  const { el, tell } = window.AtTable;
  const frames = window.PublicFrames,
    rolls = window.TableRolls,
    queue = [];
  const link = window.RollLink;
  let active, timer;
  function reset() {
    clearTimeout(timer);
    queue.length = 0;
    active = null;
    rolls.clear();
  }
  function disconnected() {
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
    const completed = await rolls.play(item.roll, { tv: true });
    if (!completed || active !== item) return;
    const advance = document.createElement('button');
    advance.className = 'plate-button advance-roll';
    advance.dataset.nextThrow = '';
    advance.onclick = () => finish(item);
    el('throw').append(advance);
    label();
    signal(item, 'visible');
    timer = setTimeout(() => finish(item), item.duration);
  }
  disconnected();
  const host = window.TableWindows.join(
    'tv',
    (packet) => {
      if (packet?.type === 'frame' && frames.valid(packet.frame)) {
        if (packet.frame.kind === 'idle') reset();
        window.MapFocus.display(null);
        el('frame').innerHTML = frames.markup(packet.frame);
      }
      if (window.MapFocus.valid(packet)) {
        window.MapFocus.display(el('frame').querySelector('.frame-map'), packet);
      }
      if (link.valid(packet)) {
        queue.push(packet);
        signal(packet, 'queued');
        label();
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
    const label =
      document.fullscreenElement || document.webkitFullscreenElement
        ? 'Выйти из полного экрана'
        : 'Во весь экран';
    full.setAttribute('aria-label', label);
    full.lastElementChild.textContent = label;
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
  reveal();
})();
