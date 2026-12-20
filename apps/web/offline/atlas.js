(() => {
  const L = window.Lantern;
  const { gold, ivory, display, body, ui, thumbs, places, clamp, ease } = L;
  const stops = Object.keys(places);
  function travel({ p, s, w, h, phone, compact, gap, top, hit, lit, emphasis }) {
    const { c, label, icon, box, shape, gradient, circle, star, line, glow } = p;
    const chapters = s.screen === 'chapters';
    const tall = !compact && (phone || w < h);
    const tight = compact || (phone && h < 700);
    const titleY = top + (tight ? 24 : phone ? 29 : 42);
    const y = titleY + (tight ? 25 : phone ? 32 : 42),
      end = h - (compact ? 9 : phone ? 76 : gap * 0.63);
    const right = w - gap;
    const active = s.selected ?? s.page.chapter.place;
    const motion = ease(s.progress);
    const title = chapters ? 'Главы' : w < 650 ? 'Атлас' : 'Атлас архипелага';
    label(title, gap, titleY, display(tight ? 26 : phone ? 30 : 44));
    const closeInk = hit('close', 'Вернуться к сцене', right - 20, titleY, 40, 40);
    circle(right - 20, titleY, 18, null, '#ffdb9766');
    icon('close', right - 20, titleY, 19, closeInk);
    if (chapters) {
      let edge = right - 52;
      function action(id, glyph, name, text, width) {
        const size = text ? width : 42;
        const x = edge - size / 2;
        const ink = hit(id, name, x, titleY, size, 42, { tip: !text });
        icon(glyph, text ? edge - size + 14 : x, titleY, 19, gold, id === 'resume');
        if (text) label(text, x + 12, titleY, ui(phone ? 13 : 16, 600), ink, 'center');
        edge -= size + 9;
      }
      action(
        'contents',
        'contents',
        'Оглавление',
        w >= 420 || s.mark === null ? 'Оглавление' : '',
        phone ? 116 : 136,
      );
      if (s.mark !== null)
        action(
          'resume',
          'mark',
          'Вернуться к закладке',
          w < 360 ? '' : 'К закладке',
          phone ? 116 : 142,
        );
    }
    function titleBlock(text, x, Y, width, limit, size) {
      let lines;
      do {
        lines = p.flow(text, display(size), width);
        if (lines.length <= limit) break;
        size--;
      } while (size > 13);
      if (tight && lines.length > limit) size = Math.max(11.5, size - 1.5);
      lines.forEach((l, i) => label(l, x, Y + (i - lines.length + 1) * size, display(size), ivory));
    }
    if (chapters) {
      const cols = phone ? 2 : tall ? 3 : 4,
        rows = 12 / cols;
      const gutter = tight ? 6 : phone ? 8 : 16;
      const cw = (w - gap * 2 - gutter * (cols - 1)) / cols,
        ch = (end - y - gutter * (rows - 1)) / rows;
      thumbs.forEach((entry, n) => {
        const id = 'chapter-' + n;
        const x = gap + (n % cols) * (cw + gutter);
        const yy = y + Math.floor(n / cols) * (ch + gutter);
        const selected = entry.i === s.page.i;
        const bright = lit(id) || selected;
        hit(
          id,
          'Глава ' + entry.number + ' · ' + entry.chapter.title,
          x + cw / 2,
          yy + ch / 2,
          cw,
          ch,
          { current: selected },
        );
        const k = ease((s.progress - n * 0.025) / 0.65);
        c.save();
        c.globalAlpha = k;
        c.translate(0, 15 * (1 - k));
        c.save();
        c.clip(box(x, yy, cw, ch, 6));
        p.image(entry.art, x, yy, cw, ch, 0.65, 0.41, 1 + 0.055 * emphasis(id));
        c.fillStyle = gradient(x, yy, x, yy + ch, [
          [0, '#040912a3'],
          [0.3, tight ? '#080f1dbd' : phone ? '#080f1d99' : '#090f1b33'],
          [0.72, '#080f1dbf'],
          [1, '#060c19fa'],
        ]);
        c.fillRect(x, yy, cw, ch);
        c.restore();
        shape(box(x, yy, cw, ch, 6), null, bright ? gold : '#eac38470', bright ? 2 : 1);
        const off = tight ? 6 : phone ? 9 : ch < 130 ? 10 : 16;
        if (tight && ch < 54) {
          // Share the first line with the chapter number on the shortest cards.
          const text = entry.number + ' · ' + entry.chapter.title;
          let size = 14;
          let rows = p.flow(text, display(size), cw - off * 2);
          while (rows.length * size > ch - 3 && size > 11) {
            size -= 0.5;
            rows = p.flow(text, display(size), cw - off * 2);
          }
          rows.forEach((line, i) =>
            label(
              line,
              x + off,
              yy + ch / 2 + (i - (rows.length - 1) / 2) * size,
              display(size),
              ivory,
            ),
          );
        } else if (tight) {
          const fontSize = clamp(Math.min(cw / 8, ch / 4.8), 13, 21);
          label('ГЛАВА ' + entry.number, x + off, yy + 10, ui(10, 600), gold);
          titleBlock(
            entry.chapter.title,
            x + off,
            yy + ch - fontSize * 0.7,
            cw - off * 2,
            Math.floor((ch - 17) / fontSize),
            fontSize,
          );
        } else if (phone) {
          label('ГЛАВА ' + entry.number, x + off, yy + 16, ui(12, 600), gold);
          titleBlock(
            entry.chapter.title,
            x + off,
            yy + ch - 15,
            cw - off * 2,
            Math.max(2, Math.floor((ch - 25) / 16)),
            clamp(ch * 0.19, 14, 21),
          );
        } else {
          label(
            'ГЛАВА ' + entry.number,
            x + off,
            yy + Math.min(23, ch * 0.16),
            ui(12, 600),
            gold,
            'left',
            1.7,
          );
          titleBlock(
            entry.chapter.title,
            x + off,
            yy + ch - Math.min(25, ch * 0.14),
            cw - off * 2,
            3,
            clamp(Math.min(cw * 0.089, ch * 0.18), 15, 32),
          );
        }
        if (bright) star(x + cw - off, yy + off, 6);
        c.restore();
      });
      return;
    }
    const smallHeader = w < 650;
    const listX =
      right - (compact ? (smallHeader ? 210 : 248) : tall ? (smallHeader ? 130 : 160) : 114);
    const listInk = hit('locations', 'Список мест', listX, titleY, smallHeader ? 44 : 112, 42, {
      tip: smallHeader,
    });
    icon('contents', smallHeader ? listX : listX - 42, titleY, 19, gold);
    if (!smallHeader) label('Места', listX + 10, titleY, ui(15, 600), listInk, 'center');
    const full = w >= (compact ? 940 : tall ? 910 : 790);
    const routeX = listX - (smallHeader ? 48 : full ? 145 : 84);
    const routeInk = hit(
      'journey',
      'Карта мира · Путь команды',
      routeX,
      titleY,
      full ? 150 : 44,
      44,
      { tip: !full },
    );
    icon('pin', full ? routeX - 61 : routeX, titleY, 21, gold);
    if (full) label('Путь команды', routeX + 13, titleY, ui(15, 600), routeInk, 'center');
    if (tall) {
      const castX = right - 74;
      hit('cast-map', 'Подготовить показ карты', castX, titleY, 42, 42, { tip: true });
      icon('cast', castX, titleY, 21, gold);
    }
    const panelWidth = compact ? clamp(w * 0.41, 204, 390) : tall ? 0 : clamp(w * 0.25, 254, 440);
    const space = tall ? 0 : Math.round(w * 0.032);
    const aw = w - gap * 2 - panelWidth - space;
    const ah = end - y - (tall ? Math.min(256, Math.max(188, (end - y) * 0.43)) : 0);
    const mw = Math.min(aw, (ah * 4) / 3),
      mh = mw * 0.75;
    const mx = gap + (aw - mw) * 0.5,
      my = y + (ah - mh) * 0.5;
    const pos = (name) => [mx + mw * places[name].x, my + mh * places[name].y];
    c.save();
    c.clip(box(mx, my, mw, mh, 8));
    p.image('archipelago', mx, my, mw, mh);
    c.fillStyle = '#08273a23';
    c.fillRect(mx, my, mw, mh);
    // Only stops confirmed by the DM form the itinerary.
    const through = (s.voyage?.route ?? []).map((i) => L.pages[i]);
    const head = motion * (through.length - 1);
    for (let i = 0; i < head; i++) {
      const [a, b] = pos(through[i].chapter.place);
      const [x1, y1] = pos(through[i + 1].chapter.place);
      const f = clamp(head - i),
        x2 = a + (x1 - a) * f,
        y2 = b + (y1 - b) * f;
      line(a, b, x2, y2, '#1332349e', 4);
      c.setLineDash([6, 4]);
      line(a, b, x2, y2, '#ffeba1', 2);
      c.setLineDash([]);
      star(x2, y2, 6);
    }
    c.restore();
    shape(box(mx, my, mw, mh, 8), null, gold);
    const radius = clamp(mw * 0.031, mw < 250 ? 12 : 15, 24);
    stops.forEach((key) => {
      const [x, Y] = pos(key),
        id = 'place-' + key;
      const chosen = key === active;
      const local = thumbs.filter((t) => t.chapter.place === key);
      const name = places[key].name + (local.length > 1 ? ' · ' + local.length + ' главы' : '');
      const party = through.at(-1)?.chapter.place === key;
      hit(id, name + (party ? ' · Группа здесь' : ''), x, Y, radius * 2 + 8, radius * 2 + 8, {
        pressed: chosen,
        tip: true,
      });
      if (chosen) {
        glow(x, Y, radius * 2, '#ffdc80ce');
        circle(x, Y, radius + 4, null, ivory, 2);
      }
      circle(x, Y, radius, chosen || lit(id) ? gold : '#081728e6', gold, 1.3);
      const seen = through.some((stop) => stop.chapter.place === key);
      if (seen || s.voyage?.opened.includes(key))
        circle(x - radius * 0.8, Y + radius * 0.8, 5, seen ? '#6ae5b2' : '#162738', ivory, 1.5);
      if (party) {
        circle(x, Y, radius + 6, null, '#092a30', 4);
        circle(x, Y, radius + 6, null, '#63ffe0', 2.5);
        star(x, Y - radius - 7, 8);
      }
      const first = local[0];
      if (local.length > 1) {
        circle(x + radius * 0.8, Y - radius * 0.8, 8, '#503624', gold);
        label(
          String(local.length),
          x + radius * 0.8,
          Y - radius * 0.8,
          ui(11, 600),
          ivory,
          'center',
        );
      }
      label(
        first.number,
        x,
        Y,
        ui(phone || compact ? 12 : 15, 600),
        chosen || lit(id) ? '#18202b' : ivory,
        'center',
      );
    });
    const left = tall ? gap : right - panelWidth,
      width = tall ? right - gap : panelWidth;
    const links = thumbs.filter((t) => t.chapter.place === active);
    const size = tight
      ? clamp(width * 0.079, 18, 28)
      : tall
        ? clamp(w * 0.061, 21, 34)
        : clamp(w * 0.03, 29, 46);
    const lines = p.flow(places[active].name, display(size), width);
    const blockY = tall ? y + ah + 18 : y + 16;
    if (!tight)
      label(
        through.at(-1)?.chapter.place === active
          ? 'ГРУППА ЗДЕСЬ'
          : through.some((stop) => stop.chapter.place === active)
            ? 'ПОСЕТИЛИ'
            : s.voyage?.opened.includes(active)
              ? 'ОТКРЫТО'
              : 'МЕСТО ДЕЙСТВИЯ',
        left,
        blockY,
        ui(12, 600),
        gold,
        'left',
        2,
      );
    const nameY = tight ? blockY : blockY + 21 + size * 0.46;
    lines.forEach((str, i) => label(str, left, nameY + i * size, display(size)));
    const buttonsY = nameY + (lines.length - 0.4) * size + (tall || compact ? 8 : 19);
    const bh =
      tall || compact
        ? clamp((end - buttonsY - 12) / 3, 36, 50)
        : clamp((end - buttonsY - 104) / 3, 42, 72);
    links.forEach((item, i) => {
      const id = 'chapter-' + item.i,
        cy = buttonsY + bh * 0.5 + i * (bh + (tall || compact ? 6 : 16));
      const ink = hit(
        id,
        'Глава ' + item.number + ' · ' + item.chapter.title,
        left + width / 2,
        cy,
        width,
        bh,
      );
      shape(box(left, cy - bh / 2, width, bh, 5), lit(id) ? '#5c47357a' : '#152233aa', '#ffd8907e');
      label(item.number, left + 23, cy, ui(tall ? 14 : 16, 600), gold, 'center');
      const font = body(compact && width < 240 ? 14 : tall || compact ? 15 : bh < 55 ? 16 : 18);
      const inset = tight ? 38 : 46;
      const parts = p.flow(item.chapter.title, font, width - inset - (tight ? 27 : 34));
      parts.forEach((part, j) =>
        label(
          part,
          left + inset,
          cy + (j - (parts.length - 1) * 0.5) * (tall || compact ? 15 : 19),
          font,
          ink,
        ),
      );
      icon('arrow', left + width - 20, cy, 18, gold);
    });
    if (compact) {
      const ink = hit('cast-map', 'Подготовить показ карты', right - 118, titleY, 130, 42);
      icon('cast', right - 166, titleY, 18, gold);
      label('Карта для ТВ', right - 148, titleY, ui(14, 600), ink);
    } else if (!tall) {
      const yy = end - 30;
      const ink = hit('cast-map', 'Подготовить показ карты', left + width / 2, yy, width, 48);
      shape(box(left, yy - 24, width, 48, 5), '#0b101c', gold);
      icon('cast', left + 30, yy, 21, gold);
      label('Карта для ТВ', left + 54, yy, ui(15, 600), ink);
    }
  }
  L.travel = travel;
})();
