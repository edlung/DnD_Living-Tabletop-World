// Private battle controls. Only the committed public frame leaves the book.
(() => {
  const { esc } = window.AtTable;
  function step(frame, delta) {
    const count = frame.pieces.length;
    let turn = frame.turn + delta,
      round = frame.round;
    if (turn < 0) {
      turn = count - 1;
      round--;
    }
    if (turn >= count) {
      turn = 0;
      round++;
    }
    if (round < 1 || !Number.isSafeInteger(round)) return frame;
    return { ...frame, turn, round };
  }
  const position = (p) => p.y * 10 + p.x;
  const label = (index) => 'АБВГДЕЖЗИК'[index % 10] + (1 + Math.floor(index / 10));
  function moved(frame, actor, square) {
    if (
      !frame.pieces[actor] ||
      !Number.isInteger(square) ||
      square < 0 ||
      square >= 80 ||
      frame.pieces.some((p) => position(p) === square)
    )
      return null;
    const pieces = frame.pieces.map((piece, i) =>
      i === actor ? { ...piece, x: square % 10, y: Math.floor(square / 10) } : piece,
    );
    return { ...frame, pieces };
  }
  function open(frame, key, live, commit) {
    const fight = window.Lighthouse.fights[key];
    const editor = document.createElement('dialog');
    editor.className = 'battle-editor';
    editor.setAttribute('aria-labelledby', 'battle-editor-title');
    editor.innerHTML = `<div class="move-desk">
        <div class="move-panel">
          <h2 id="battle-editor-title">Перемещение</h2>
          <label>Фигура<select name="piece">${frame.pieces.map((p, i) => `<option value="${i}" ${i === frame.turn ? 'selected' : ''}>${esc(p.name)} · ${label(position(p))}</option>`).join('')}</select></label>
          <p data-starting-stats></p>
          <p role="status" data-destination></p>
          <button class="solid" data-confirm-move disabled>${live ? 'Переместить на ТВ' : 'Переместить за ширмой'}</button>
          <button class="subtle" data-cancel-move>Отмена</button>
        </div>
        <div class="move-board">${window.PublicFrames.markup(frame)}</div>
      </div>`;
    document.body.append(editor);
    const select = editor.querySelector('select');
    const field = editor.querySelector('.battle-field');
    const submit = editor.querySelector('[data-confirm-move]');
    const status = editor.querySelector('[data-destination]');
    const tokens = [...field.querySelectorAll('.battle-token')];
    const occupants = new Map(frame.pieces.map((p) => [position(p), p.name]));
    const spots = [];
    let square;
    function point(index) {
      if (square !== undefined) {
        spots[square].tabIndex = -1;
        spots[square].setAttribute('aria-pressed', 'false');
      }
      square = index;
      const piece = frame.pieces[Number(select.value)];
      const here = position(piece);
      const taken = occupants.get(index);
      spots[index].tabIndex = 0;
      spots[index].setAttribute('aria-pressed', 'true');
      submit.disabled = !!taken;
      status.textContent =
        index === here
          ? `${label(here)} · Выберите свободную клетку на карте`
          : taken
            ? `${label(index)} · Клетка занята · ${taken}`
            : `${label(here)} → ${label(index)} · Ход не изменится`;
    }
    function choose() {
      const actor = Number(select.value);
      tokens.forEach((t, i) => t.classList.toggle('active', i === actor));
      const stats = fight.actors[actor];
      const hp = Object.hasOwn(window.LighthouseHeroes, stats.id)
        ? `Здоровье в начале ${stats.hp}`
        : `Здоровье ${window.EncounterHealth.value(key, stats)} / ${stats.hp}`;
      editor.querySelector('[data-starting-stats]').textContent = `Защита ${stats.ac} · ${hp}`;
      point(position(frame.pieces[actor]));
    }
    for (let i = 0; i < 80; i++) {
      const spot = document.createElement('button');
      spot.type = 'button';
      spot.tabIndex = -1;
      spot.className = 'move-square';
      spot.setAttribute(
        'aria-label',
        label(i) + (occupants.has(i) ? ' · ' + occupants.get(i) : ''),
      );
      spot.setAttribute('aria-pressed', 'false');
      spot.style.left = (i % 10) * 10 + '%';
      spot.style.top = Math.floor(i / 10) * 12.5 + '%';
      spot.onclick = () => point(i);
      spot.onkeydown = (event) => {
        const delta = { ArrowUp: -10, ArrowDown: 10, ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (!delta) return;
        event.preventDefault();
        const to = i + delta;
        if (!spots[to] || (Math.abs(delta) === 1 && Math.floor(to / 10) !== Math.floor(i / 10)))
          return;
        point(to);
        spots[to].focus();
      };
      field.append(spot);
      spots.push(spot);
    }
    select.onchange = choose;
    choose();
    editor.querySelector('[data-cancel-move]').onclick = () => editor.close();
    submit.onclick = () => {
      const frameToShow = moved(frame, Number(select.value), square);
      if (!frameToShow) return;
      editor.close();
      commit(frameToShow);
    };
    editor.onclose = () => editor.remove();
    editor.showModal();
  }
  function startingBattle(key) {
    const entry = window.Lighthouse.fights[key];
    const pieces = entry.actors.map(({ id, name, x, y }) => ({
      x,
      y,
      name,
      portrait: window.Lighthouse.people[id]?.portrait ?? window.Lighthouse.opponents[id],
    }));
    return { kind: 'battle', title: entry.title, art: entry.map, round: 1, turn: 0, pieces };
  }
  function matches(key, frame) {
    if (!window.PublicFrames.valid(frame) || frame.kind !== 'battle') return false;
    const expected = startingBattle(key);
    return (
      frame.title === expected.title &&
      frame.art === expected.art &&
      frame.pieces.length === expected.pieces.length &&
      new Set(frame.pieces.map((p) => p.y * 10 + p.x)).size === frame.pieces.length &&
      frame.pieces.every(
        (piece, i) =>
          piece.name === expected.pieces[i].name &&
          (piece.portrait === expected.pieces[i].portrait ||
            (piece.portrait === 'automaton' &&
              window.Lighthouse.opponents[window.Lighthouse.fights[key].actors[i].id] !==
                undefined)),
      )
    );
  }
  // A version-one save used the same portrait for every automaton. Keep
  // positions, turns and round, and refresh only the validated portraits.
  function withPortraits(key, saved) {
    const { pieces } = startingBattle(key);
    return {
      ...saved,
      pieces: saved.pieces.map((p, i) => ({ ...p, portrait: pieces[i].portrait })),
    };
  }
  window.TableBattle = { open, step, startingBattle, matches, withPortraits };
})();
