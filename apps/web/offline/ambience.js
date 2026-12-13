// Original, locally synthesised beds. Only started by an explicit DM gesture.
(() => {
  const L = window.Lantern;
  const presets = {
    auto: 'По месту действия',
    sea: 'Море',
    harbor: 'Шум гавани',
    rain: 'Дождь',
    wind: 'Высотный ветер',
    bells: 'Колокольный город',
    quiet: 'Только музыка',
  };
  const scenes = {
    harbor: 'harbor',
    ship: 'sea',
    orchard: 'rain',
    library: 'sea',
    market: 'harbor',
    forge: 'wind',
    observatory: 'wind',
    bells: 'bells',
    winter: 'wind',
    lighthouse: 'sea',
  };
  let choice = 'auto',
    place = 'harbor',
    music = true,
    volume = 24,
    bus,
    timer;
  const notes = [0, 7, 12, 14, 16, 14, 12, 7, 9, 4, 7, 12, 7, 4, 2, 0];
  function stop() {
    clearInterval(timer);
    if (!bus) return;
    const retiring = bus;
    bus = null;
    const now = retiring.ctx.currentTime;
    retiring.output.gain.setTargetAtTime(0, now, 0.06);
    for (const source of retiring.sources) source.stop(now + 0.28);
    setTimeout(() => retiring.output.disconnect(), 350);
  }
  function start() {
    stop();
    const ctx = L.context();
    if (!ctx || !L.sound()) return;
    const kind = choice === 'auto' ? (scenes[place] ?? 'sea') : choice;
    if (!music && kind === 'quiet')
      return window.AtTable.tell('Включите музыку или выберите звуковой фон.');
    const output = ctx.createGain();
    const sources = new Set();
    bus = { ctx, sources, output };
    output.gain.value = 0;
    output.gain.setTargetAtTime(volume / 100, ctx.currentTime, 0.4);
    output.connect(ctx.destination);
    const track = (node) => {
      sources.add(node);
      node.onended = () => {
        sources.delete(node);
        node.disconnect();
      };
    };
    function wash(type, hz, strength, cycle) {
      const size = ctx.sampleRate * 4;
      const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
      const noise = buffer.getChannelData(0);
      for (let i = 0; i < size; i++) noise[i] = Math.random() * 2 - 1;
      const source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        level = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      filter.type = type;
      filter.frequency.value = hz;
      filter.Q.value = 0.55;
      level.gain.value = strength;
      source.connect(filter).connect(level).connect(output);
      if (cycle) {
        const tide = ctx.createOscillator(),
          depth = ctx.createGain();
        depth.gain.value = strength * 0.68;
        tide.frequency.value = cycle;
        tide.connect(depth).connect(level.gain);
        track(tide);
        tide.start();
      }
      track(source);
      source.start();
    }
    if (kind === 'sea' || kind === 'harbor') {
      wash('lowpass', 320, 0.45, 0.125);
      wash('bandpass', 1760, 0.092, 0.14);
    }
    if (kind === 'rain') {
      wash('highpass', 3200, 0.046, 0);
      wash('bandpass', 1160, 0.12, 0.05);
    }
    if (kind === 'wind' || kind === 'bells') wash('bandpass', 560, 0.18, 0.079);
    function note(hz, when, length, level, wave = 'sine') {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.frequency.value = hz;
      osc.type = wave;
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(level, when + 0.09);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
      osc.connect(gain).connect(output);
      track(osc);
      osc.start(when);
      osc.stop(when + length + 0.1);
    }
    let step = 0,
      at = ctx.currentTime + 0.03;
    const root = [130.81, 146.83, 164.81, 196][Math.max(0, Object.keys(scenes).indexOf(place)) % 4];
    function play() {
      if (at < ctx.currentTime) at = ctx.currentTime + 0.03;
      while (at < ctx.currentTime + 2) {
        if (music) {
          if (step % 4 === 0) note(root * (step % 16 === 8 ? 0.75 : 1), at, 5, 0.085, 'triangle');
          if (step % 8 !== 7) note(root * 2 ** (notes[step % 16] / 12), at, 2.7, 0.062);
        }
        if (kind === 'harbor' && step % 12 === 0) {
          note(164.81, at, 1.7, 0.062, 'triangle');
          note(196, at + 0.12, 1.48, 0.04);
        }
        if (kind === 'bells' && step % 6 === 0) {
          note(659.25, at, 3.1, 0.067);
          note(988, at + 0.045, 2.7, 0.032);
        }
        at += 1.32;
        step++;
      }
    }
    play();
    timer = setInterval(play, 650);
  }
  function follow(id) {
    if (id === place) return;
    place = id;
    if (bus && choice === 'auto') start();
  }
  window.addEventListener('lantern-change', () => {
    if (!L.sound()) stop();
  });
  window.addEventListener('pagehide', stop);
  function mount(area, id) {
    follow(id);
    area.innerHTML = `<summary>Музыка и звуки мест</summary>
    <label>Фон<select data-bed>${Object.entries(presets)
      .map(([k, v]) => `<option value="${k}" ${choice === k ? 'selected' : ''}>${v}</option>`)
      .join('')}</select></label>
    <label><input data-melody type="checkbox" ${music ? 'checked' : ''}> Тихая музыка</label>
    <label>Громкость фона <input type="range" data-volume value="${volume}" min="0" max="100"></label>
    <button class="subtle" data-listen></button>
    <p>Звук идёт из книги. Для чтения вслух можно оставить только тихий фон.</p>`;
    const button = area.querySelector('[data-listen]');
    const sync = () => {
      button.textContent = bus ? 'Остановить фон' : 'Включить фон';
      const sound = area.closest('.desk-board')?.querySelector('[data-sound]');
      if (sound) sound.textContent = L.sound() ? 'Выключить звук' : 'Включить звук';
    };
    button.onclick = () => {
      if (bus) stop();
      else {
        if (!L.sound()) L.audio();
        start();
      }
      sync();
    };
    area.querySelector('[data-bed]').onchange = (e) => {
      choice = e.target.value;
      if (bus) start();
      sync();
    };
    area.querySelector('[data-melody]').onchange = (e) => {
      music = e.target.checked;
      if (bus) start();
      sync();
    };
    area.querySelector('[data-volume]').oninput = (e) => {
      volume = e.target.valueAsNumber;
      if (bus) bus.output.gain.setTargetAtTime(volume / 100, bus.ctx.currentTime, 0.04);
    };
    area.onsync = sync;
    sync();
  }
  window.TableAmbience = { mount, follow };
})();
