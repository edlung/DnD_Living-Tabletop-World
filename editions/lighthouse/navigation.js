(() => {
  const L = window.Lantern;
  const { clamp, display, ui, gold, ivory, ease } = L;
  const routes = [
    ['scene', 'Сцена'],
    ['chapters', 'Главы'],
    ['atlas', 'Атлас'],
    ['journal', 'Журнал'],
  ];
  function topBar({ p, s, w, h, phone, compact, small, gap, top, hit, lit }) {
    const { label, icon, line, shape, box, star, gradient, glow, measure } = p;
    const floor = h - 32;
    const y = top / 2,
      slim = compact || w < 1060;
    const after = phone ? (w < 360 ? 0 : 1) : slim ? 2 : 3;
    const logo = compact ? 32 : phone ? 36 : small ? 42 : 52;
    const deskWidth =
      logo + (w >= 740 || phone ? (after >= 3 ? clamp(w * 0.112, 128, 205) : 59) : 0);
    hit('desk', 'Стол мастера', gap + deskWidth / 2, y, deskWidth, 42, { tip: true });
    shape(
      box(gap - 3, y - 20, deskWidth + 6, 40, 5),
      lit('desk') ? '#49362687' : '#0a121f3d',
      '#f7ddb35e',
    );
    icon('lamp', gap + logo / 2, y - 1, logo, gold);
    glow(gap + logo / 2, y - 1 - logo * 0.17, logo * 0.3, '#ffba416a');
    star(gap + logo / 2, y - 1 - logo * 0.17, 3.5, '#ffffe2');
    const str = after >= 3 ? 'Стол мастера' : 'Стол';
    const size = phone ? 24 : slim ? 22 : clamp(w * 0.0185, 20, 31);
    if (w >= 740 || phone) label(str, gap + logo + 8, y - 1, display(size), ivory);
    if (!phone) {
      line(gap, top, w - gap, top, '#f5d7a941');
      const spacing = compact ? clamp((w - gap * 2 - 228) / 4, 48, 95) : clamp(w * 0.096, 76, 146),
        mid = compact ? (w - (w >= 740 ? 56 : 124)) / 2 : w * (after === 3 ? 0.52 : 0.426);
      const left = gap + deskWidth + 10;
      const room = mid - 2 * spacing - left - 8;
      if (!slim && room >= 116) {
        const x = left + room / 2;
        const ink = hit('start', 'Новая партия', x, y, Math.min(room, 180), 44);
        label(
          'Новая партия',
          x,
          y,
          ui(w < 1180 ? 14 : 16, 600),
          lit('start') ? ink : gold,
          'center',
        );
      }
      routes.forEach(([key, name], i) => {
        const x = mid + (i - 1.5) * spacing,
          selected = s.screen === key;
        const color = hit(key, name, x, y, spacing - 5, 46, { current: selected });
        const font = ui(compact && w < 570 ? 12 : w < 1180 ? 14 : 16, selected ? 600 : 500);
        const textWidth = measure(name, font),
          graphic = slim ? 0 : 28;
        const start = x - (textWidth + graphic) / 2;
        const ink = selected ? gold : color;
        if (graphic) icon(key, start + 9, y, 19, ink);
        label(name, start + graphic, y, font, ink);
        if (selected) {
          const r = spacing * 0.48;
          line(
            x - r,
            top,
            x + r,
            top,
            gradient(x - r, 0, x + r, 0, [
              [0, '#ffd09000'],
              [0.5, gold],
              [1, '#ffd09000'],
            ]),
            2,
          );
          glow(x, top, 24, '#ffd17d4f');
          star(x, top, 6);
        }
      });
    }
    const bw = phone || compact ? 64 : small ? 94 : 156,
      right = w - gap;
    const color = hit(
      'cast',
      s.tv ? 'Экран стола · ' + s.tv : 'Экран стола',
      right - bw / 2,
      y,
      bw,
      42,
      { tip: !!s.tv },
    );
    shape(
      box(right - bw, y - 20, bw, 40, 5),
      lit('cast') ? '#49362687' : '#0a121f65',
      s.tv ? gold : '#f7ddb38e',
    );
    icon(
      'cast',
      right - bw + (phone || compact ? 17 : small ? 25 : 23),
      y,
      phone ? 16 : 19,
      s.tv ? '#86f3c9' : color,
    );
    label(
      small ? 'ТВ' : 'Экран стола',
      right - bw + (phone || compact ? 33 : 44),
      y,
      ui(phone ? 13 : 14, 600),
      color,
    );
    for (const [i, [id, name, glyph, on]] of [
      ['motion', L.motionLabel(), s.quiet ? 'still' : 'motion', !s.quiet],
      ['audio', s.sound ? 'Выключить звук' : 'Включить звук', s.sound ? 'audio' : 'muted', s.sound],
    ].entries()) {
      const x = right - bw - (phone || compact ? 26 : 32) - i * (phone || compact ? 40 : 46);
      const ink = hit(id, name, x, y, 40, 42, { pressed: on, tip: true });
      icon(glyph, x, y, phone ? 20 : 22, on ? gold : ink);
    }
    if (phone) {
      const dock = [...routes.slice(1, 3), ['dice', 'Кубики'], routes[3], ['player-open', 'Игрок']];
      line(12, h - 66, w - 12, h - 66, '#dfbd814d');
      dock.forEach(([id, name], i) => {
        const x = ((i + 0.5) * w) / 5;
        const tone = hit(id, id === 'player-open' ? 'Лист игрока' : name, x, floor, w / 5 - 4, 56, {
          current: s.screen === id,
        });
        const color = s.screen === id ? gold : tone;
        if (id === 'dice') p.image('item-d20', x - 14, floor - 27, 28, 32);
        else icon(id === 'player-open' ? 'player' : id, x, floor - 10, 21, color);
        label(name, x, floor + 15, ui(12, 500), color, 'center');
      });
    }
  }
  const captions = new Map();
  function shortTitle(p, f, font, width) {
    const cached = captions.get(f.index);
    if (cached?.width === width) return cached.text;
    let text = f.page.title;
    if (p.measure(text, font) > width) {
      while (text.length && p.measure(text + '…', font) > width) text = text.slice(0, -1);
      text = text.trimEnd() + '…';
    }
    captions.set(f.index, { text, width });
    return text;
  }
  function filmstrip({ p, s, w, h, phone, compact, small, gap, hit, lit, emphasis }) {
    const { c, label, icon, shape, box, circle, star, gradient, glow, portrait } = p;
    const page = s.page;
    const floor = h - clamp(h * 0.091, 49, 100);
    const count = page.chapter.pages.length;
    const pad = compact ? 8 : phone ? 10 : 16;
    const tw = compact
      ? clamp(w * 0.111, 52, 80)
      : phone
        ? Math.min(108, (w - 124) / 3)
        : Math.min(w * 0.114, h * 0.174);
    const th = tw * 0.557,
      span = count * tw + (count - 1) * pad;
    const y = compact ? h - 34 : phone ? h - 70 - clamp(w * 0.21, 70, 98) / 2 : floor - 6;
    const cx = w / 2;
    const arrowGap = compact ? 31 : phone ? 30 : 44;
    for (const a of [-1, 1]) {
      const key = a === -1 ? 'prev' : 'next',
        x = cx + a * (span / 2 + arrowGap);
      const disabled = !L.pages[page.index + a];
      const size = compact ? 42 : phone ? 38 : 44;
      const ink = hit(key, a < 0 ? 'Предыдущая сцена' : 'Следующая сцена', x, y, size, size, {
        disabled,
      });
      c.save();
      if (disabled) c.globalAlpha = 0.48;
      circle(x, y, size / 2 - 2, lit(key) ? '#d0903955' : '#08111e42', '#ddc3979e');
      icon(key, x, y, 18, ink);
      c.restore();
    }
    for (let i = 0; i < count; i++) {
      const f = L.pages[page.start + i],
        x = (w - span) / 2 + i * (tw + pad),
        active = i === page.n;
      const id = 'scene-' + i;
      hit(id, 'Сцена ' + (i + 1) + ' · ' + f.page.title, x + tw / 2, y, tw, Math.max(44, th), {
        tip: true,
        current: active,
      });
      const dy = -3 * emphasis(id);
      const ty = y - th / 2 + dy;
      c.save();
      c.clip(box(x, ty, tw, th, 4));
      p.image(f.art, x, ty, tw, th, ...f.camera);
      c.fillStyle = gradient(0, ty, 0, ty + th, [
        [0, active || lit(id) ? '#0b0f1800' : '#070e1b55'],
        [1, '#030b1de0'],
      ]);
      c.fillRect(x, ty, tw, th);
      const num = String(i + 1).padStart(2, '0');
      const font = ui(12, 600);
      if (tw >= 125 && th >= 66) {
        label(shortTitle(p, f, font, tw - 12), x + tw / 2, ty + th - 13, font, ivory, 'center');
      }
      label(
        num,
        x + tw / 2,
        ty + th - (tw >= 125 && th >= 66 ? 32 : phone || compact ? 10 : 16),
        ui(phone || compact ? 12 : 14, 600),
        ivory,
        'center',
        1.7,
      );
      c.restore();
      shape(box(x, ty, tw, th, 4), null, active || lit(id) ? gold : '#f9dca068');
    }
    const sel =
      s.previous?.i === page.i ? s.previous.n + (page.n - s.previous.n) * ease(s.progress) : page.n;
    const x = (w - span) / 2 + sel * (tw + pad),
      ty = y - th / 2 - 3 * emphasis('scene-' + page.n);
    shape(box(x - 3, ty - 3, tw + 6, th + 6, 6), null, gold, 1.4);
    glow(x + tw / 2, ty - 3, 17, '#ffda85a6');
    star(x + tw / 2, ty - 3, 7, ivory);
    if (!phone) {
      const r = compact ? (w < 570 ? 11 : 14) : w < 1170 ? 15 : 21,
        step = r * 1.65;
      const left = gap + 2 * r + 2 * step;
      const ink = hit(
        'player-open',
        'Лист игрока',
        gap + (left - gap + (small ? 0 : 140)) / 2,
        y,
        left - gap + (small ? 0 : 140),
        56,
        { tip: small },
      );
      ['finn', 'tess', 'asya'].forEach((k, i) => portrait(k, gap + r + step * (2 - i), y, r));
      if (!small) {
        label('Лист игрока', left + 16, y, ui(15, 600), ink);
        icon('leave', left + 117, y, 16, gold);
      } else icon('leave', left + 15, y, 16, gold);
      const rad = compact ? 21 : small ? 26 : clamp(h * 0.041, 30, 48),
        dx = w - gap - rad - 5;
      const tone = hit(
        'dice',
        'Кубики',
        dx - (small ? 0 : 43),
        y,
        rad * 2 + (small ? 10 : 106),
        rad * 2 + 12,
        { tip: small },
      );
      if (!small) label('Кубики', dx - rad - 23, y, ui(16, 600), tone, 'right');
      glow(dx, y, rad * 1.6, lit('dice') ? '#fcce8d70' : '#22749265');
      circle(dx, y, rad + 5, null, '#f9d38a89');
      circle(dx, y, rad + 1, null, '#f9d38a47');
      c.save();
      c.translate(dx, y);
      c.rotate((s.quiet ? 0 : Math.sin(s.time) * 0.04) + 0.23 * emphasis('dice'));
      p.image('item-d20', -rad * 0.82, -rad * 0.94, rad * 1.64, rad * 1.88);
      c.restore();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + (s.quiet ? 0 : s.time * 0.18);
        star(dx + (rad + 5) * Math.cos(a), y + (rad + 5) * Math.sin(a), i % 2 ? 3 : 5);
      }
    }
  }
  Object.assign(L, { topBar, filmstrip });
})();
