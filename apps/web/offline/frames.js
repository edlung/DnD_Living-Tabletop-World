// The TV receives one already-revealed frame and never loads the campaign book.
(() => {
  const { esc, icon } = window.AtTable;
  const valid = window.TableData.frame;
  const asset = (f) =>
    'art/' +
    {
      interlude: window.TableData.interludes.find((c) => c.id === f.art)?.image,
      map: 'archipelago',
      battle: 'map-' + f.art,
      portrait: 'portrait-' + f.art,
      place: 'place-' + f.art,
      illustration: 'event-' + f.art,
      event: f.art === 'moment' ? 'moment' : 'place-' + f.art,
    }[f.kind] +
    '.webp';
  function markup(f, connected = true) {
    if (!valid(f) || f.kind === 'idle')
      return `<div class="frame-idle"><span class="idle-seal">${icon('compass')}</span><h1>Экран стола</h1><p>${connected ? 'Подключено · Мастер выбирает кадр' : 'Ожидание подключения · Откройте ТВ из книги или листа'}</p></div>`;
    if (f.kind === 'interlude') {
      const card = window.TableData.interludes.find((c) => c.id === f.art);
      return `<div class="public-frame frame-interlude card-${card.id}"><img class="frame-art" src="${asset(f)}" alt=""><div class="interval-title">${icon('compass')}<h1>${esc(card.title)}</h1><p>${esc(card.line)}</p></div></div>`;
    }
    if (f.kind === 'battle') {
      const tokens = f.pieces
        .map(
          (p, i) =>
            `<span class="battle-token ${i === f.turn ? 'active' : ''}" style="left:${(p.x + 0.5) * 10}%;top:${(p.y + 0.5) * 12.5}%" title="${esc(p.name)}"><img src="art/portrait-${p.portrait}.webp" alt="${esc(p.name)}"></span>`,
        )
        .join('');
      return `<div class="battle-view"><div class="battle-caption"><span class="fine pale">Раунд ${f.round}</span><h1>${esc(f.title)}</h1><span>Ходит ${esc(f.pieces[f.turn].name)}</span></div><div class="battle-space"><div class="battle-field"><img class="battle-art" src="${asset(f)}" alt=""><i class="battle-grid"></i>${tokens}</div></div></div>`;
    }
    const type = {
      place: 'Место действия',
      portrait: 'Персонаж',
      map: 'Карта мира',
      event: 'За игровым столом',
      illustration: 'Событие',
    }[f.kind];
    return `<div class="public-frame frame-${f.kind}"><img class="frame-art" src="${asset(f)}" alt="${esc(f.title)}"><div class="frame-caption" ${f.kind === 'event' ? 'tabindex="0" aria-label="Текст события"' : ''}><span class="fine pale">${type}</span><h1>${esc(f.title)}</h1>${f.kind === 'event' ? `<p>${esc(f.text)}</p>` : ''}</div></div>`;
  }
  window.PublicFrames = { valid, markup, asset };
})();
