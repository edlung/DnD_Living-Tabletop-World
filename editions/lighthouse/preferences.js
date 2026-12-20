(() => {
  const { read, write, storageKey, el, tell } = window.AtTable;
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let still = read('still') === true,
    sound = false,
    synth;
  const quiet = () => still || media.matches;
  const motionLabel = () =>
    media.matches
      ? 'Движение отключено системой'
      : quiet()
        ? 'Включить движение'
        : 'Остановить движение';
  const motionPath = (paused) =>
    paused
      ? 'M6 5h4v14H6zM14 5h4v14h-4z'
      : 'M2 8h10a3 3 0 1 0-3-3M4 12h15a3 3 0 1 0-3-3M2 16h11a3 3 0 1 1-3 3';
  const motionIcon = () =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="${motionPath(quiet())}"/></svg>`;
  function sync() {
    document.documentElement.classList.toggle('still', quiet());
    window.dispatchEvent(new Event('lantern-change'));
  }
  function motion() {
    if (media.matches) return tell('Движение отключено в настройках устройства.');
    still = !still;
    write('still', still);
    sync();
    tell(still ? 'Движение приостановлено' : 'Движение включено');
  }
  media.addEventListener('change', sync);
  window.addEventListener('storage', (e) => {
    if (e.key === storageKey('still') || e.key === null) {
      still = read('still') === true;
      sync();
    }
  });
  sync();
  // Brief, user-enabled notes. Silence while a person reads.
  const tones = [293.665, 329.628, 440, 392];
  function signal(kind, place) {
    if (!sound || !synth) return;
    const i = Math.max(0, Object.keys(window.Lighthouse?.places ?? {}).indexOf(place));
    if (kind === 'interlude') chime(0, [1, 1.25, 1.5, 2], 261.63, 0.18);
    else if (kind === 'battle') chime(0, [1, 0.75, 0.5], 164.81, 0.11, 'triangle');
    else if (kind === 'event' || kind === 'illustration') chime(0, [1, 1.25, 1.875], 392, 0.14);
    else if (kind === 'map') chime(0, [1, 1.5, 2, 3], 220, 0.09);
    else if (kind === 'place')
      chime(i, [1, [1.2, 1.25, 1.33][Math.floor(i / 4) % 3], 1.5], tones[i % 4], 0.105);
  }
  function chime(
    step = 0,
    factors = [1, 1.5, 2.01],
    base = tones[step % 4],
    pace = 0.067,
    wave = 'sine',
  ) {
    if (!sound || !synth) return;
    const start = synth.currentTime;
    factors.forEach((factor, i) => {
      const source = synth.createOscillator(),
        gain = synth.createGain(),
        t = start + pace * i;
      source.type = wave;
      source.frequency.value = base * factor;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.037 / (i + 1), t + 0.022);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
      source.connect(gain).connect(synth.destination);
      source.start(t);
      source.stop(t + 1.4);
    });
  }
  function audio() {
    if (!window.AudioContext) return tell('Звук в этом браузере недоступен.');
    synth ??= new AudioContext();
    sound = !sound;
    if (sound) {
      void synth.resume();
      chime();
    } else void synth.suspend();
    sync();
    tell(sound ? 'Звуки включены' : 'Звуки выключены');
  }
  const host = el('throw');
  new MutationObserver(() => {
    if (!host.hidden && sound) {
      const formula = host
        .querySelector('.throw-receipt .fine')
        ?.textContent.match(/^(2?d\d+)/)?.[1];
      if (!formula) return;
      const sample = new Audio('sounds/' + (formula.startsWith('d') ? '1' : '') + formula + '.wav');
      sample.volume = 0.45;
      void sample.play().catch(() => {});
    }
  }).observe(host, { attributes: true, attributeFilter: ['hidden'] });
  window.Lantern = {
    quiet,
    motionLabel,
    motionPath,
    motionIcon,
    motion,
    audio,
    chime,
    signal,
    sound: () => sound,
    context: () => synth,
  };
})();
