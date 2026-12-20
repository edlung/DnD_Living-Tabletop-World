// Only the confirmed line and terrain are rendered on a public board.
(() => {
  const R = window.SightRules;
  function line(path) {
    if (!path) return '';
    const points = path
      .map((i) => {
        const { x, y } = R.point(i);
        return [x * 10 + 5, y * 10 + 5].join(',');
      })
      .join(' ');
    return `<svg class="walk-line" viewBox="0 0 100 80" preserveAspectRatio="none" aria-hidden="true">
   <polyline points="${points}"/><polyline points="${points}"/>
   ${path
     .slice(1)
     .map((i) => `<circle cx="${(i % 10) * 10 + 5}" cy="${Math.floor(i / 10) * 10 + 5}" r="1.32"/>`)
     .join('')}</svg>`;
  }
  function terrain(f) {
    return [...(f.ground ?? '')]
      .map((v, i) =>
        v === '1'
          ? `<i class="walk-rough" style="left:${(i % 10) * 10}%;top:${Math.floor(i / 10) * 12.5}%" aria-label="Трудная местность">×2</i>`
          : '',
      )
      .join('');
  }
  function describe(cell, frame) {
    if (cell.wall) return 'Стена';
    if (cell.n !== undefined) return 'Клетка занята · ' + frame.pieces[cell.n].name;
    if (!Number.isFinite(cell.cost)) return 'Нет прохода';
    return cell.cost + ' фт' + (cell.hard ? ' · Трудная местность' : '');
  }
  const cell = (i) => window.SightView.cell(i);
  function board(host, f, onPoint) {
    const view = { ...f };
    delete view.footsteps;
    if (f.sight) view.sight = { ...f.sight, ray: null };
    host.innerHTML = window.PublicFrames.markup(view);
    const field = host.querySelector('.battle-field');
    const route = document.createElement('div');
    field.append(route);
    const squares = Array.from({ length: 80 }, (_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.tabIndex = -1;
      b.className = 'move-square';
      b.style.left = (i % 10) * 10 + '%';
      b.style.top = Math.floor(i / 10) * 12.5 + '%';
      b.onclick = () => onPoint(i);
      b.onkeydown = (e) => {
        const delta = { ArrowUp: -10, ArrowDown: 10, ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (!delta) return;
        e.preventDefault();
        const j = i + delta;
        if (!squares[j] || R.distance(i, j) !== 5) return;
        onPoint(j);
        squares[j].focus();
      };
      field.append(b);
      return b;
    });
    return (cells, who, to, left, correct, path) => {
      field
        .querySelectorAll('.battle-token')
        .forEach((n, i) => n.classList.toggle('moving', i === who));
      field.dataset.taken = String(
        (cells[to].n !== undefined && cells[to].n !== who) || cells[to].wall,
      );
      route.innerHTML =
        line(path) +
        (cells[to].n === undefined && !cells[to].wall
          ? window.PublicFrames.landing(R.point(to))
          : '');
      for (const c of cells) {
        const i = c.i,
          b = squares[i],
          free = !c.wall && c.n === undefined;
        b.tabIndex = i === to ? 0 : -1;
        b.setAttribute('aria-pressed', String(i === to));
        b.dataset.reach = free ? (correct ? 'place' : c.cost <= left ? 'yes' : 'no') : 'taken';
        const name = cell(i);
        b.setAttribute(
          'aria-label',
          name + (free ? '' : ' · ' + (c.wall ? 'Стена' : f.pieces[c.n].name)),
        );
        b.setAttribute('aria-description', correct && free ? 'Без расхода' : describe(c, f));
        b.title = name + ' · ' + b.getAttribute('aria-description');
        b.textContent = free && !correct && c.cost <= left && !path?.includes(i) ? c.cost : '';
      }
    };
  }
  window.MoveView = { line, terrain, board, describe };
})();
