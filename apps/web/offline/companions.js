(() => {
  const { el, icon } = window.AtTable;
  const L = window.Lantern;
  const card = el('hero-card'),
    frame = el('frame');
  const tool = document.createElement('button');
  tool.className = 'plate-button motion-choice';
  tool.onclick = L.motion;
  function preferences() {
    tool.setAttribute('aria-pressed', String(!L.quiet()));
    tool.innerHTML = L.motionIcon();
    tool.title = L.motionLabel();
    tool.setAttribute('aria-label', tool.title);
  }
  function crew() {
    const bar = document.querySelector('.mast nav');
    const sound = document.createElement('button');
    sound.className = 'plate-button motion-choice';
    sound.onclick = L.audio;
    function announce() {
      sound.title = L.sound() ? 'Выключить звук' : 'Включить звук';
      sound.setAttribute('aria-label', sound.title);
      sound.setAttribute('aria-pressed', String(L.sound()));
      sound.innerHTML = icon('volume');
    }
    bar.prepend(sound, tool);
    window.addEventListener('lantern-change', announce);
    announce();
    function decorate() {
      const hp = el('hero-hp');
      if (!hp) return;
      const meter = document.createElement('div');
      meter.className = 'health-thread';
      meter.setAttribute('aria-hidden', 'true');
      hp.setAttribute('aria-live', 'polite');
      card.querySelector('.hp-stat').append(meter);
      const update = () => {
        const [now, total] = hp.textContent.split('/').map(Number);
        meter.style.setProperty('--fraction', String(now / total));
        if (!L.quiet())
          hp.animate?.(
            [
              { color: '#fff8cc', scale: '1.1' },
              { color: '#fff3d9', scale: '1' },
            ],
            { duration: 300 },
          );
      };
      update();
      new MutationObserver(update).observe(hp, { childList: true });
      const rolls = card.querySelector('.ability-heading span');
      rolls.innerHTML = icon('dice') + 'Лично · d20';
      card
        .querySelectorAll('.abilities button')
        .forEach((b, i) => b.style.setProperty('--i', String(i)));
      card.querySelectorAll('details').forEach((detail) =>
        detail.addEventListener('toggle', () => {
          if (detail.open && !L.quiet())
            detail.querySelectorAll('p,ul,.sheet-rolls').forEach((v) =>
              v.animate?.(
                [
                  { opacity: 0, transform: 'translateY(-4px)' },
                  { opacity: 1, transform: 'none' },
                ],
                { duration: 190 },
              ),
            );
        }),
      );
    }
    decorate();
    new MutationObserver(decorate).observe(card, { childList: true });
  }
  if (card) crew();
  if (frame) {
    document.body.append(tool);
    // No previous picture survives a hide request. Animate only the newly received public frame.
    const show = () => {
      const place = frame.querySelector('.frame-place');
      if (!place) return;
      const motes = document.createElement('div');
      motes.className = 'drift';
      motes.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 22; i++) {
        const speck = document.createElement('i');
        speck.style.cssText =
          'left:' +
          (3 + ((i * 41) % 94)) +
          '%;animation-delay:-' +
          i * 1.73 +
          's;animation-duration:' +
          (7 + (i % 8)) +
          's';
        motes.append(speck);
      }
      place.append(motes);
    };
    new MutationObserver(show).observe(frame, { childList: true });
  }
  preferences();
  window.addEventListener('lantern-change', preferences);
})();
