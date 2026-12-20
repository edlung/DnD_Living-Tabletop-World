(() => {
  const { el, esc } = window.AtTable;
  const { people, fights, places, handouts } = window.Lighthouse;
  const frames = window.PublicFrames,
    link = window.RollLink,
    checks = window.TableSceneChecks;
  const relay = link.relay((packet) => windows.send('tv', packet));
  const screen = window.CastPanel;
  const { caption } = screen;
  const battles = new Map();
  // Use committed moves even on storage failure. Exclude untouched previews from copies.
  const committed = new Set();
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
    screen.reset();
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
    screen.send(windows, current);
    document.querySelector('[data-idle]')?.dispatchEvent(new Event('receiver-closed'));
    status();
  }
  function live() {
    screen.live(windows.active('tv'), current, currentBattle);
  }
  function describe() {
    const status = screen
      .current(windows.active('tv'), current)
      .replace('На ТВ сейчас · ', 'На ТВ · ');
    if (el('tv-status').textContent !== status) {
      el('tv-status').textContent = status;
      document.querySelector('[data-broadcast]')?.dispatchEvent(new Event('tv-change'));
    }
    live();
  }
  function status() {
    window.dispatchEvent(new Event('table-connection'));
    const active = windows.active('tv');
    windows.send('player', { type: 'display-status', active });
    const idle = document.querySelector('[data-idle]');
    if (idle) {
      idle.disabled = !active;
      if (!active) document.querySelector('[data-focus-map]').hidden = true;
      if (!active && document.querySelector('[data-turn]').dataset.live === 'true') {
        idle.dispatchEvent(new Event('receiver-closed'));
      }
    }
    describe();
    const stop = document.querySelector('[data-stop-tv]');
    if (stop) stop.hidden = !active;
  }
  const windows = window.TableWindows.host(['tv', 'player'], {
    closed: reset,
    opening: reset,
    ready(role, rebound) {
      if (rebound) checks.forget();
      if (role === 'player') windows.send('player', window.ChartBook.snapshot());
      if (role === 'player') window.NotebookBook.connect(windows);
      if (role !== 'tv') return;
      screen.send(windows, current);
      if (current.kind === 'map') resumeMap();
      relay.ready();
      document.querySelector('[data-idle]')?.dispatchEvent(new Event('receiver-ready'));
    },
    message(role, p) {
      if (role === 'tv') {
        if (screen.acknowledge(p)) return describe();
        return relay.acknowledge(p);
      }
      if (role === 'player' && p?.type === 'notebook') return window.NotebookBook.accept(p);
      if (role !== 'player' || !link.valid(p) || p.roll.actor === 'dm') return;
      if (!windows.active('tv')) return windows.send('player', { type: 'display-closed' });
      const notify = (ack) => windows.send('player', ack);
      const shown = checks.capture(p.roll);
      if ((p.roll.check && !shown) || !relay.queue(p, notify, checks.log(p.roll, shown)))
        notify(link.status(p.id, 'missed'));
    },
    changed: status,
  });
  const resumeMap = window.MapControls.connect(windows, () => current.kind === 'map');
  function show(frame, battleKey = null, move = false, step, effect) {
    if (!frames.valid(frame) || !windows.open('tv')) return false;
    if (
      (move || step || effect) &&
      !window.MoveLedger.apply(battleKey, frame, true, move?.bill, step, effect)
    )
      return false;
    const previousBattle = currentBattle;
    const previousFrame = current;
    if (frame.kind !== 'map' || current.kind !== 'map') window.MapControls.reset();
    current = frame;
    currentBattle = battleKey;
    if (battleKey) {
      committed.add(battleKey);
      battles.set(battleKey, frame);
      lastEncounter = battleKey;
    }
    if (!move && !step && !effect)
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
        if (battleKey) window.AtTable.tell('Расстановка сохранится только до перезагрузки окна.');
      }
    const shown = effect?.zone ? { ...frame, zone: effect.zone } : frame;
    screen.send(windows, move?.path ? { ...frame, footsteps: move.path } : shown, !!move);
    if (frame.kind === 'map') resumeMap();
    if (frame.kind !== 'battle' || battleKey !== previousBattle)
      window.Lantern.signal(frame.kind, frame.art);
    describe();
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
    const dialog = screen.open(windows);
    dialog.scrollTop = 0;
    const playing = () =>
      windows.active('tv') && kind === 'battle' && currentBattle === picks.battle;
    const behindScreen = () => kind === 'battle' && privateBattle === picks.battle && !playing();
    const running = () => playing() || behindScreen();
    const combat = window.CombatDesk.connect(dialog, movePiece, update, restartVisibility);
    let syncHealth;
    function restartVisibility() {
      const f = selection();
      const changed = running() && !desk.untouched(picks.battle, f);
      dialog.querySelector('[data-restart]').hidden = !changed;
      combat.refresh();
    }
    function draw({ from, preserve, path } = {}) {
      const body = dialog.querySelector('.panel-body');
      const position = preserve ? body.scrollTop : 0;
      const f = selection();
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
        ? `<label class="cast-label">${screen.label(kind)}<select>${options.map(([id, label]) => `<option value="${esc(id)}" ${picks[kind] === id ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select></label>`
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
      el('cast-preview').innerHTML = frames.markup(
        path ? { ...f, footsteps: path } : f,
        true,
        from,
      );
      window.MapControls.preview(
        dialog,
        windows,
        kind,
        () => windows.active('tv') && kind === 'map' && current.kind === 'map',
      );
      const next = dialog.querySelector('[data-next-frame]');
      next.dataset.title = running() ? '' : caption(f);
      next.dataset.same = String(
        f.kind === current.kind &&
          f.title === current.title &&
          f.art === current.art &&
          f.text === current.text,
      );
      next.textContent = running()
        ? (playing() ? 'На ТВ' : 'За ширмой') + ' · Нажмите на фигуру для перемещения'
        : 'За ширмой · ' + caption(f);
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
        previous.disabled = !running() || window.Initiative.step(picks.battle, f, -1) === f;
        restartVisibility();
      }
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
      combat.show(key, f, playing());
      syncOrder();
      live();
      el('tv-guide').hidden = running();
      dialog.querySelector('[data-idle]').disabled = !windows.active('tv');
      dialog.scrollTop = 0;
      body.scrollTop = position;
    }
    dialog.querySelectorAll('[data-kind]').forEach(
      (b) =>
        (b.onclick = () => {
          kind = b.dataset.kind;
          draw();
        }),
    );
    dialog.querySelector('[data-live-map]').onclick = () => {
      if (current.kind !== 'map' || !windows.active('tv')) return;
      kind = 'map';
      draw();
      el('cast-preview').querySelector('.frame-map').focus();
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
    dialog.querySelector('[data-idle]').onclick = hide;
    dialog.querySelector('[data-idle]').addEventListener('receiver-ready', () => {
      if (playing() || (kind === 'map' && current.kind === 'map')) draw();
    });
    dialog.querySelector('[data-idle]').addEventListener('receiver-closed', () => {
      if (dialog.querySelector('[data-turn]').dataset.live === 'true') {
        document.querySelector('.battle-editor')?.close();
        document.querySelector('.encounter-adjust')?.close();
        document.querySelector('.combat-dice')?.close();
      }
      draw();
    });
    dialog.querySelector('[data-private-battle]').onclick = () => {
      if (kind !== 'battle' || playing()) return;
      // Starting private play during an outage cancels auto-resume of this battle.
      if (currentBattle === picks.battle) reset('tv');
      privateBattle = picks.battle;
      lastEncounter = picks.battle;
      window.Lantern.signal('battle', picks.battle);
      draw();
      dialog.querySelector('[data-turn]').focus({ preventScroll: true });
    };
    function update(frame, label = 'Ход', { reset, move, by, effect } = {}) {
      if (!running()) return draw();
      const before = selection();
      if (before === frame) return;
      if (frame.grip) frame = window.GripBook.clean(picks.battle, frame);
      const done = window.TableVault.before(label);
      if (reset && !window.CombatDesk.restart(picks.battle, frame, playing())) return;
      const step =
        by && (window.ActionLedger.snapshot()?.[picks.battle] || window.SpellBook.active())
          ? { by, previous: before }
          : null;
      const failed = () => {
        if (step) window.AtTable.tell('Не удалось записать ход. Очередь осталась прежней.');
        return false;
      };
      if (playing()) {
        if (!show(frame, picks.battle, move, step, effect)) return failed();
      } else if (behindScreen()) {
        if (
          (move || step || effect) &&
          !window.MoveLedger.apply(picks.battle, frame, false, move?.bill, step, effect)
        )
          return failed();
        committed.add(picks.battle);
        battles.set(picks.battle, frame);
        if (!move && !step && !effect)
          try {
            sessionStorage.setItem(window.TableSlots.battle(picks.battle), JSON.stringify(frame));
          } catch {
            window.AtTable.tell('Расстановка сохранится только до перезагрузки окна.');
          }
      }
      if (effect || (move && before.grip !== frame.grip))
        window.Initiative.remember(picks.battle, null, null, { undo: true });
      else if (move) window.Initiative.remember(picks.battle, before.pieces, frame.pieces, move);
      if (by) window.Initiative.recordTurn(picks.battle, before, by);
      done?.();
      draw({ from: move ? before : null, preserve: !reset, path: move?.path });
      return true;
    }
    function step(by) {
      if (!running()) return draw();
      if (window.StrikeBook.pending()?.fight === picks.battle) return window.StrikeDesk.open();
      const next = window.Initiative.step(picks.battle, selection(), by);
      update(next, by < 0 ? 'Возврат хода' : 'Ход', { by });
      if (dialog.querySelector('[data-previous-turn]').disabled)
        dialog.querySelector('[data-turn]').focus({ preventScroll: true });
    }
    dialog.querySelector('[data-turn]').onclick = () => step(1);
    dialog.querySelector('[data-previous-turn]').onclick = () => step(-1);
    dialog.querySelector('[data-move]').onclick = () => movePiece();
    function movePiece(actor) {
      if (!running()) return draw();
      const shown = playing(),
        frame = selection();
      window.MoveBook.openEditor(
        frame,
        picks.battle,
        shown,
        (next, move, origin = frame) => {
          if (!running() || shown !== playing() || selection() !== origin) return false;
          const ok = update(next, move.bill ? 'Перемещение' : 'Расстановка', { move });
          if (ok) dialog.querySelector('[data-move]').focus({ preventScroll: true });
          return ok;
        },
        actor,
      );
    }
    dialog.querySelector('[data-restart]').onclick = () => {
      if (
        running() &&
        window.confirm(
          'Вернуть начальные клетки, очистить разметку, расход действий и движения, вернуть первый ход, очередь и здоровье персонажей мастера? Неподтверждённый урон, состояния, напоминания и черновик этой встречи будут сняты. Листы героев не изменятся.',
        ) &&
        running()
      ) {
        update(startingBattle(picks.battle), 'Начало боя заново', { reset: true });
      }
    };
    draw();
  }
  document.addEventListener('keydown', (e) => {
    if (
      !e.shiftKey ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.repeat ||
      e.isComposing ||
      !['H', 'Р'].includes(e.key.toUpperCase()) ||
      e.target.closest?.('textarea,input,select,[contenteditable]') ||
      !windows.active('tv')
    )
      return;
    e.preventDefault();
    const control = document.querySelector('[data-idle]');
    if (control) control.click();
    else hide();
    window.AtTable.tell('Показ скрыт');
  });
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
    savedBattle: (id) =>
      committed.has(id)
        ? battles.get(id)
        : JSON.parse(sessionStorage.getItem(window.TableSlots.battle(id))),
    roster: (key) => {
      const id = currentBattle ?? key;
      if (id && !currentBattle && id !== lastEncounter && desk.untouched(id, battle(id)))
        return null;
      return id
        ? { id, frame: battle(id), actors: fights[id].actors, ...window.Initiative.group(id) }
        : null;
    },
    sheet: () =>
      windows.bound('player') ? 'online' : windows.active('player') ? 'waiting' : 'closed',
    connected: () => window.TableLAN?.active() || windows.active('tv') || windows.active('player'),
    active: () => windows.active('tv'),
  };
})();
