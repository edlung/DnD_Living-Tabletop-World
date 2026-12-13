(() => {
  const { el, esc, icon, panel } = window.AtTable;
  const { people, fights, places, handouts } = window.Lighthouse;
  const frames = window.PublicFrames,
    link = window.RollLink,
    checks = window.TableSceneChecks;
  const relay = link.relay((packet) => windows.send('tv', packet));
  const kinds = {
    place: 'Сцена',
    map: 'Карта мира',
    battle: 'Бой',
    portrait: 'Портрет',
    event: 'Событие',
  };
  const symbols = {
    place: 'pin',
    map: 'map',
    battle: 'swords',
    portrait: 'people',
    event: 'quill',
  };
  const battles = new Map();
  let lastEncounter;
  const desk = window.TableBattle;
  const { startingBattle, matches, withPortraits } = desk;
  const health = window.EncounterHealth;
  let current = { kind: 'idle' },
    currentBattle = null;
  try {
    const saved = JSON.parse(
      sessionStorage.getItem(window.TableSlots.scope('ltw:offline:projected')),
    );
    if (frames.valid(saved)) current = saved;
    for (const key of Object.keys(fights)) {
      if (matches(key, current)) {
        current = withPortraits(key, current);
        currentBattle = key;
        battles.set(key, current);
      }
    }
  } catch {
    // With storage disabled this window still owns the selected frame.
  }
  function reset(role) {
    checks.forget();
    if (role !== 'tv') return;
    window.MapControls.reset();
    relay.clear();
    current = { kind: 'idle' };
    currentBattle = null;
    try {
      sessionStorage.removeItem(window.TableSlots.scope('ltw:offline:projected'));
    } catch {
      // A new receiver always starts on the neutral background.
    }
  }
  function hide() {
    reset('tv');
    windows.send('tv', { type: 'frame', frame: current });
    status();
  }
  function caption(f) {
    if (f.kind === 'battle')
      return f.title + ' · Раунд ' + f.round + ' · Ходит ' + f.pieces[f.turn].name;
    return f.title ?? 'Ожидание';
  }
  function live() {
    const now = document.querySelector('[data-now]');
    if (!now) return;
    const active = windows.active('tv');
    now.closest('header').classList.toggle('live', active);
    now.textContent = active ? 'На ТВ сейчас · ' + caption(current) : 'ТВ закрыт';
    document.querySelector('[data-live-battle]').hidden =
      !active || !currentBattle || document.querySelector('[data-turn]').dataset.live === 'true';
    if (!active) document.querySelector('[data-project]').hidden = false;
  }
  function status() {
    const active = windows.active('tv');
    el('tv-status').textContent = active ? 'На ТВ · ' + (current.title ?? 'Ожидание') : 'ТВ закрыт';
    document.querySelector('[data-broadcast]')?.dispatchEvent(new Event('tv-change'));
    windows.send('player', { type: 'display-status', active });
    const idle = document.querySelector('[data-idle]');
    if (idle) {
      idle.disabled = !active;
      if (!active) document.querySelector('[data-focus-map]').hidden = true;
      if (!active && document.querySelector('[data-turn]').dataset.live === 'true') {
        document.querySelector('.battle-editor')?.close();
        document.querySelector('.encounter-adjust')?.close();
        idle.dispatchEvent(new Event('receiver-closed'));
      }
    }
    live();
    const stop = document.querySelector('[data-stop-tv]');
    if (stop) stop.hidden = !active;
  }
  const windows = window.TableWindows.host(['tv', 'player'], {
    closed: reset,
    opening: reset,
    ready(role, rebound) {
      if (rebound) checks.forget();
      if (role !== 'tv') return;
      windows.send('tv', { type: 'frame', frame: current });
      if (current.kind === 'map') windows.send('tv', window.MapControls.resume());
      relay.ready();
    },
    message(role, p) {
      if (role === 'tv') return relay.acknowledge(p);
      if (role !== 'player' || !link.valid(p) || p.roll.actor === 'dm') return;
      if (!windows.active('tv')) return windows.send('player', { type: 'display-closed' });
      const notify = (ack) => windows.send('player', ack);
      const shown = checks.capture(p.roll);
      if ((p.roll.check && !shown) || !relay.queue(p, notify, checks.log(p.roll, shown)))
        notify(link.status(p.id, 'missed'));
    },
    changed: status,
  });
  function show(frame, battleKey = null) {
    if (!frames.valid(frame) || !windows.open('tv')) return false;
    const previousBattle = currentBattle;
    const previousFrame = current;
    if (frame.kind !== 'map' || current.kind !== 'map') window.MapControls.reset();
    current = frame;
    currentBattle = battleKey;
    if (battleKey) {
      battles.set(battleKey, frame);
      lastEncounter = battleKey;
    }
    try {
      // Also migrate a fight opened by an older edition before its public frame is replaced.
      if (previousBattle && previousBattle !== battleKey)
        sessionStorage.setItem(
          window.TableSlots.battle(previousBattle),
          JSON.stringify(previousFrame),
        );
      if (battleKey)
        sessionStorage.setItem(window.TableSlots.battle(battleKey), JSON.stringify(frame));
      sessionStorage.setItem(
        window.TableSlots.scope('ltw:offline:projected'),
        JSON.stringify(current),
      );
    } catch {
      // A frame selected in memory can still be shown.
    }
    windows.send('tv', { type: 'frame', frame });
    if (frame.kind === 'map') windows.send('tv', window.MapControls.resume());
    if (frame.kind !== 'battle' || battleKey !== previousBattle)
      window.Lantern.signal(frame.kind, frame.art);
    el('tv-status').textContent = 'На ТВ · ' + (frame.title ?? 'Ожидание');
    return true;
  }
  function publish(packet) {
    if (!windows.open('tv')) return false;
    if (relay.queue(packet, undefined, checks.log(packet.roll))) return 'Общий бросок';
    window.AtTable.tell('Очередь на ТВ заполнена. Повторите после показа.');
    return false;
  }
  const place = (chapter) => ({
    kind: 'place',
    art: chapter.place,
    title: places[chapter.place].name,
  });
  function battle(key) {
    if (!battles.has(key)) {
      let frame = startingBattle(key);
      try {
        const saved = JSON.parse(sessionStorage.getItem(window.TableSlots.battle(key)));
        if (matches(key, saved)) frame = withPortraits(key, saved);
      } catch {
        // A new fight can still be played in memory.
      }
      battles.set(key, frame);
    }
    return battles.get(key);
  }
  function controls(chapter, page, cue, initial = 'place', selected) {
    let kind = initial;
    let privateBattle = null;
    const plates = window.Lighthouse.plates.filter((p) => p.chapter === chapter.number);
    const picks = {
      battle: chapter.encounters[0] ?? Object.keys(fights)[0],
      portrait: chapter.people[0],
      interlude: 'victory',
      event: plates.length ? 'plate/' + plates[0].art : '',
    };
    if (selected && Object.hasOwn(picks, kind)) picks[kind] = selected;
    function selection() {
      if (kind === 'interlude') {
        const card = window.TableData.interludes.find((c) => c.id === picks.interlude);
        return { kind, art: card.id, title: card.title };
      }
      if (kind === 'map') return { kind, title: 'Архипелаг Между Ветрами' };
      if (kind === 'portrait') {
        const p = people[picks.portrait];
        return { kind, art: p.portrait, title: p.name };
      }
      if (kind === 'battle') return battle(picks.battle);
      if (kind === 'event') {
        const plate = plates.find((p) => 'plate/' + p.art === picks.event);
        if (plate) return { kind: 'illustration', title: plate.title, art: plate.art };
        const card = handouts[picks.event];
        return {
          kind,
          art: chapter.place === 'forge' ? 'moment' : chapter.place,
          title: card?.title ?? page.title,
          text: card?.text ?? cue.line,
        };
      }
      return place(chapter);
    }
    const dialog = panel(
      'Телевизор',
      `<div class="cast-status"><span role="status" data-now></span><button class="paper-action" data-live-battle hidden>К бою</button></div>
      <div class="cast-kinds">${Object.entries(kinds)
        .map(
          ([key, label]) =>
            `<button class="cast-kind" data-kind="${key}">${icon(symbols[key])}${label}</button>`,
        )
        .join('')}</div>
      <div id="cast-select"></div>
      <div class="cast-stage">
        <p data-next-frame></p>
        <div class="cast-preview" aria-label="Предпросмотр" id="cast-preview"></div>
        <details data-full-card hidden><summary>Прочитать целиком</summary><h3></h3><p></p></details>
      </div>
      <section data-focus-map hidden></section>
      <div class="cast-actions"><button class="solid" data-project>${icon('monitor')}Показать на ТВ</button><button class="subtle" data-private-battle hidden>Вести за ширмой</button>
      <button class="solid" data-turn hidden>Следующий ход</button>
      <button class="subtle" data-move hidden>Переместить</button><button class="subtle" data-idle>Скрыть показ</button></div>
      <div class="encounter-info" hidden>
        <button class="paper-action" data-previous-turn>Предыдущий ход</button>
        <div class="ledger" data-effects></div>
        <div data-order></div>
        <div data-battle-stats></div>
      </div>
      <button class="paper-action" data-restart hidden>Начать бой заново</button>
      <button class="paper-action" data-interludes>Победа, отдых, путь и конец вечера</button>
      <p class="panel-intro" id="tv-guide">Перетащите окно показа на второй экран и нажмите «Во весь экран».</p>`,
    );
    const heading = dialog.querySelector('.panel-head');
    heading.querySelector('h2').after(dialog.querySelector('.cast-status'));
    dialog.scrollTop = 0;
    const playing = () =>
      windows.active('tv') && kind === 'battle' && currentBattle === picks.battle;
    const behindScreen = () => kind === 'battle' && privateBattle === picks.battle && !playing();
    const running = () => playing() || behindScreen();
    let syncHealth;
    function restartVisibility() {
      const f = selection();
      const changed =
        running() &&
        (f.turn > 0 ||
          f.round > 1 ||
          window.RoundNotes.changed(picks.battle) ||
          window.Initiative.changed(picks.battle) ||
          health.changed(picks.battle) ||
          f.pieces.some((p, i) => {
            const start = fights[picks.battle].actors[i];
            return p.x !== start.x || p.y !== start.y;
          }));
      dialog.querySelector('[data-restart]').hidden = !changed;
    }
    function draw() {
      const f = selection();
      dialog.querySelector('[data-interludes]').hidden = kind === 'interlude';
      const options =
        kind === 'interlude'
          ? window.TableData.interludes.map((c) => [c.id, c.title])
          : kind === 'portrait'
            ? chapter.people.map((id) => [id, people[id].name])
            : kind === 'battle'
              ? Object.entries(fights).map(([id, p]) => [id, p.title])
              : kind === 'event'
                ? [
                    ['', page.title],
                    ...plates.map((p) => ['plate/' + p.art, p.title]),
                    ...chapter.handouts.map((id) => [
                      id.replace('handout-', ''),
                      handouts[id.replace('handout-', '')].title,
                    ]),
                  ]
                : [];
      el('cast-select').innerHTML = options.length
        ? `<label class="cast-label">${kinds[kind] ?? 'Переход'}<select>${options.map(([id, label]) => `<option value="${esc(id)}" ${picks[kind] === id ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select></label>`
        : '';
      const select = el('cast-select').querySelector('select');
      if (select)
        select.onchange = () => {
          picks[kind] = select.value;
          draw();
          el('cast-select').querySelector('select').focus({ preventScroll: true });
        };
      dialog
        .querySelectorAll('[data-kind]')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kind === kind)));
      el('cast-preview').innerHTML = frames.markup(f);
      const mapActive = () => windows.active('tv') && kind === 'map' && current.kind === 'map';
      window.MapControls.mount(
        dialog.querySelector('[data-focus-map]'),
        mapActive() ? el('cast-preview').querySelector('.frame-map') : null,
        (p) => mapActive() && windows.send('tv', p),
      );
      dialog.querySelector('[data-next-frame]').textContent = playing()
        ? 'Управление боем'
        : (behindScreen() ? 'За ширмой · ' : 'К показу · ') + caption(f);
      const full = dialog.querySelector('[data-full-card]');
      full.open = false;
      full.hidden = f.kind !== 'event';
      full.querySelector('h3').textContent = f.title;
      full.querySelector('p').textContent = f.text ?? '';
      dialog.querySelector('[data-project]').hidden = playing();
      const turn = dialog.querySelector('[data-turn]');
      turn.hidden = !running();
      turn.dataset.live = String(playing());
      dialog.querySelector('[data-move]').hidden = !running();
      dialog.querySelector('[data-private-battle]').hidden = kind !== 'battle' || running();
      dialog.querySelector('.encounter-info').hidden = !running();
      const previous = dialog.querySelector('[data-previous-turn]');
      function syncOrder() {
        previous.hidden = !running() || window.Initiative.step(picks.battle, f, -1) === f;
        restartVisibility();
      }
      syncOrder();
      const effects = dialog.querySelector('[data-effects]');
      if (running()) window.RoundNotes.mount(effects, picks.battle, f, restartVisibility);
      else effects.replaceChildren();
      const queue = dialog.querySelector('[data-order]');
      if (running()) window.Initiative.mount(queue, picks.battle, f, update, syncOrder);
      else queue.replaceChildren();
      const stats = dialog.querySelector('[data-battle-stats]');
      const key = running() ? picks.battle : '';
      if (stats.dataset.key !== key) {
        stats.dataset.key = key;
        stats.replaceChildren();
        syncHealth = key ? health.mount(stats, key, restartVisibility) : null;
      }
      syncHealth?.(f.turn);
      live();
      el('tv-guide').hidden = running();
      dialog.querySelector('[data-idle]').disabled = !windows.active('tv');
      dialog.scrollTop = 0;
      dialog.querySelector('.panel-body').scrollTop = 0;
    }
    dialog.querySelectorAll('[data-kind]').forEach(
      (b) =>
        (b.onclick = () => {
          kind = b.dataset.kind;
          draw();
        }),
    );
    dialog.querySelector('[data-interludes]').onclick = () => {
      kind = 'interlude';
      draw();
      el('cast-select').querySelector('select').focus();
    };
    dialog.querySelector('[data-live-battle]').onclick = () => {
      if (!currentBattle || !windows.active('tv')) return;
      picks.battle = currentBattle;
      kind = 'battle';
      draw();
      dialog.querySelector('[data-turn]').focus();
    };
    dialog.querySelector('[data-project]').onclick = () => {
      const f = selection();
      if (show(f, kind === 'battle' ? picks.battle : null)) {
        privateBattle = null;
        draw();
        if (playing()) dialog.querySelector('[data-turn]').focus({ preventScroll: true });
      }
    };
    dialog.querySelector('[data-idle]').onclick = () => {
      hide();
      draw();
    };
    dialog.querySelector('[data-idle]').addEventListener('receiver-closed', draw);
    dialog.querySelector('[data-private-battle]').onclick = () => {
      if (kind !== 'battle' || playing()) return;
      privateBattle = picks.battle;
      lastEncounter = picks.battle;
      window.Lantern.signal('battle', picks.battle);
      draw();
      dialog.querySelector('[data-turn]').focus({ preventScroll: true });
    };
    function update(frame, label = 'Ход', reset = false) {
      if (!running()) return draw();
      const done = window.TableVault.before(label);
      if (reset) {
        if (!window.RoundNotes.reset(picks.battle) || !window.Initiative.reset(picks.battle))
          return;
        health.reset(picks.battle);
      }
      if (playing()) {
        if (!show(frame, picks.battle)) return draw();
      } else if (behindScreen()) {
        battles.set(picks.battle, frame);
        try {
          sessionStorage.setItem(window.TableSlots.battle(picks.battle), JSON.stringify(frame));
        } catch {
          window.AtTable.tell('Расстановка сохранится только до перезагрузки окна.');
        }
      }
      done?.();
      draw();
    }
    function step(by) {
      if (!running()) return draw();
      update(
        window.Initiative.step(picks.battle, selection(), by),
        by < 0 ? 'Возврат хода' : 'Ход',
      );
      if (dialog.querySelector('[data-previous-turn]').hidden)
        dialog.querySelector('[data-turn]').focus({ preventScroll: true });
    }
    dialog.querySelector('[data-turn]').onclick = () => step(1);
    dialog.querySelector('[data-previous-turn]').onclick = () => step(-1);
    dialog.querySelector('[data-move]').onclick = () => {
      if (!running()) return draw();
      const shown = playing(),
        frame = selection();
      desk.open(frame, picks.battle, shown, (next) => {
        if (running() && shown === playing() && selection() === frame) {
          window.Initiative.remember(picks.battle, frame.pieces, next.pieces);
          update(next, 'Перемещение');
        } else window.AtTable.tell('Показ изменился. Выберите позицию ещё раз.');
      });
    };
    dialog.querySelector('[data-restart]').onclick = () => {
      if (
        running() &&
        window.confirm(
          'Вернуть начальные клетки, первый ход, очередь, состояния и здоровье персонажей мастера? Листы героев не изменятся.',
        ) &&
        running()
      ) {
        update(startingBattle(picks.battle), 'Начало боя заново', true);
      }
    };
    draw();
  }
  el('player-open').onclick = () => {
    if (windows.open('player')) windows.focus('player');
  };
  window.TableProjector = {
    controls,
    place,
    show,
    publish,
    hide,
    matches,
    withPortraits,
    roster: (key) => {
      const id = currentBattle ?? key;
      if (
        id &&
        !currentBattle &&
        id !== lastEncounter &&
        !health.changed(id) &&
        !window.Initiative.changed(id) &&
        !window.RoundNotes.changed(id)
      ) {
        const frame = battle(id);
        if (
          frame.round === 1 &&
          frame.turn === 0 &&
          frame.pieces.every(
            (p, i) => p.x === fights[id].actors[i].x && p.y === fights[id].actors[i].y,
          )
        )
          return null;
      }
      return id
        ? { id, frame: battle(id), actors: fights[id].actors, ...window.Initiative.group(id) }
        : null;
    },
    connected: () => windows.active('tv') || windows.active('player'),
    active: () => windows.active('tv'),
  };
})();
