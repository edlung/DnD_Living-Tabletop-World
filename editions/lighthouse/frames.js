// The TV receives one already-revealed frame and never loads the campaign book.
(() => {
  const { esc, icon } = window.AtTable;
  const valid = window.TableData.frame;
  const letters = 'АБВГДЕЖЗИК';
  const axis = (text) => [...text].map((char) => `<span>${char}</span>`).join('');
  const square = (i) => letters[i % 10] + (1 + Math.floor(i / 10));
  const cell = (p) => square(p.y * 10 + p.x);
  function movement(f, previous) {
    if (
      previous?.kind !== 'battle' ||
      previous.art !== f.art ||
      previous.title !== f.title ||
      previous.turn !== f.turn ||
      previous.round !== f.round ||
      previous.pieces.length !== f.pieces.length
    )
      return;
    let move;
    for (const [i, to] of f.pieces.entries()) {
      const from = previous.pieces[i];
      if (from.name !== to.name || from.portrait !== to.portrait) return;
      if (from.x === to.x && from.y === to.y) continue;
      if (move) return;
      move = { i, from, to };
    }
    return move;
  }
  // An arrow alone marks a correction when no route was confirmed.
  const at = (p) => `left:${p.x * 10}%;top:${p.y * 12.5}%`;
  const landing = (to) => `<i class="move-landing" aria-hidden="true" style="${at(to)}"></i>`;
  function markers(from, to, path) {
    const aim = path ? window.SightRules.point(path[1]) : to;
    const angle = Math.atan2(aim.y - from.y, aim.x - from.x);
    return `<i class="move-origin" aria-hidden="true" style="${at(from)};--direction:${angle}rad"></i>
      ${landing(to)}`;
  }
  function stance(f, i) {
    const g = f.grip;
    if (!g) return '';
    const hands = g.by.flatMap((v, j) => (v === i ? ['№' + (j + 1)] : []));
    return [
      g.by[i] >= 0 ? 'В захвате у №' + (g.by[i] + 1) : '',
      g.down[i] ? 'Лежит' : '',
      hands.length ? 'Держит ' + hands.join(', ') : '',
    ]
      .filter(Boolean)
      .join(' · ');
  }
  function board(f, previous) {
    const move = movement(f, previous);
    const sight = window.SightView,
      ray = sight.ray(f);
    const tiles = f.zone
      ? [...f.zone]
          .map((v, i) =>
            v === '1'
              ? `<i class="spell-zone" aria-hidden="true" style="${at(window.SightRules.point(i))}"></i>`
              : '',
          )
          .join('')
      : '';
    const tokens = f.pieces
      .map(
        (p, i) =>
          `<span class="battle-token ${i === f.turn ? 'active' : ''}" style="left:${(p.x + 0.5) * 10}%;top:${(p.y + 0.5) * 12.5}%" title="${esc(p.name)}">
        <img src="art/portrait-${p.portrait}.webp" alt="${esc(p.name)}"><b aria-hidden="true">${i + 1}</b>
      </span>`,
      )
      .join('');
    // These are stable piece numbers. Initiative and health belong to the book.
    const key = f.pieces
      .map(
        (p, i) =>
          `<li ${f.zone?.[p.y * 10 + p.x] === '1' ? 'data-zone="true"' : ''} ${i === f.turn ? 'aria-current="true"' : ''}><b>${i + 1}</b><span>${esc(p.name)}${stance(f, i) ? '<small class="battle-grip">' + stance(f, i) + '</small>' : ''}${f.spans?.[i] ? '<small class="battle-grip" data-charm-clock>Эффект · ' + f.spans[i] + ' р.</small>' : ''}</span><strong>${cell(p)}</strong>
          ${i === move?.i ? `<span class="battle-transfer">Переход · ${cell(move.from)} → ${cell(p)}</span>` : ''}</li>`,
      )
      .join('');
    return `<div class="battle-view">
      <div class="battle-caption"><span class="fine pale">Раунд ${f.round}${tiles ? ' · Область' : ''}</span><h1>${esc(f.title)}${ray ? `<small data-sight-caption>${sight.caption(f, ray)}</small>` : ''}</h1><span>Ходит ${esc(f.pieces[f.turn].name)} · №${f.turn + 1}</span></div>
      <div class="battle-space"><div class="battle-field"><img class="battle-art" src="${asset(f)}" alt=""><i class="battle-grid"></i>
        <div class="battle-axis columns" aria-hidden="true">${axis(letters)}</div>
        <div class="battle-axis rows" aria-hidden="true">${axis('12345678')}</div>
        ${window.MoveView.terrain(f)}${tiles}${sight.layer(f, ray)}${window.MoveView.line(f.footsteps)}${tokens}${move ? markers(move.from, move.to, f.footsteps) : ''}</div></div>
      <ol class="battle-key" aria-label="Фигуры и клетки">${key}</ol>
    </div>`;
  }
  const asset = window.TableData.asset;
  function markup(frame, ...args) {
    const html = render(frame, ...args);
    return window.TableLAN?.artwork?.(html) ?? html;
  }
  function render(f, connected = true, previous) {
    if (!valid(f) || f.kind === 'idle')
      return `<div class="frame-idle"><span class="idle-seal">${icon('compass')}</span><h1>Экран стола</h1><p>${connected ? 'Подключено · Мастер выбирает кадр' : 'Ожидание подключения · Откройте ТВ из книги или листа'}</p></div>`;
    if (f.kind === 'interlude') {
      const card = window.TableData.interludes.find((c) => c.id === f.art);
      return `<div class="public-frame frame-interlude card-${card.id}"><img class="frame-art" src="${asset(f)}" alt=""><div class="interval-title">${icon('compass')}<h1>${esc(card.title)}</h1><p>${esc(card.line)}</p></div></div>`;
    }
    if (f.kind === 'battle') return board(f, previous);
    const type = {
      place: 'Место действия',
      portrait: 'Персонаж',
      map: 'Карта мира',
      event: 'За игровым столом',
      illustration: 'Событие',
    }[f.kind];
    return `<div class="public-frame frame-${f.kind}${f.kind === 'event' && f.text.length > 200 ? ' long-copy' : ''}${f.kind === 'event' && f.text.length > 560 ? ' full-copy' : ''}"><img class="frame-art" src="${asset(f)}" alt="${esc(f.title)}"><div class="frame-caption" ${f.kind === 'event' ? 'tabindex="0" aria-label="Текст события"' : ''}><span class="fine pale">${type}</span><h1>${esc(f.title)}</h1>${f.kind === 'event' ? `<p>${esc(f.text)}</p>` : ''}</div></div>`;
  }
  window.PublicFrames = { valid, markup, asset, square, cell, landing, stance };
})();
