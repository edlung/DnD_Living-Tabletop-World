(() => {
  const L = window.Lantern;
  const { clamp, display, body, ui, gold, mist, ease } = L;
  const make = (p, s, w, h) => {
    const { c, label, icon, line, shape, box, circle, star, gradient, glow, measure, portrait } = p;
    const compact = w >= 480 && h < 560,
      phone = w < 700 && !compact,
      small = compact || w < 1080,
      mini = h < 590,
      gap = compact ? clamp(Math.round(w * 0.032), 14, 44) : phone ? 16 : Math.round(w * 0.045);
    const hits = [],
      page = s.page,
      lit = (id) => s.hot === id;
    const emphasis = (id) =>
      s.quiet ? 0 : s.emphasis ? (s.emphasis.get(id) ?? 0) : Number(lit(id));
    const hit = (id, name, x, y, width, height, props = {}) => {
      hits.push({ id, name, x: x - width / 2, y: y - height / 2, w: width, h: height, ...props });
      return lit(id) ? gold : mist;
    };
    const top = compact ? 50 : phone ? 60 : clamp(h * 0.108, 64, 100);
    const layout = { p, s, w, h, phone, compact, small, gap, top, hit, lit, emphasis };
    function action(x, y, width, height, id, name, solid) {
      const ink = hit(id, name, x + width / 2, y, width, height);
      y -= 2 * emphasis(id);
      const fill = solid
        ? gradient(x, y - height / 2, x + width, y + height / 2, [
            [0, '#edb96d'],
            [0.46, lit(id) ? '#fff1c3' : '#ffdd9f'],
            [1, '#d79e56'],
          ])
        : lit(id)
          ? '#312c2ee0'
          : '#0a111eab';
      const yy = y - height / 2,
        cut = phone ? 5 : 7;
      shape(box(x, yy, width, height, cut), fill, solid ? '#fff0bd' : '#f7d59eaa', 1);
      if (solid) shape(box(x + 3, yy + 3, width - 6, height - 6, cut - 1), null, '#78502693');
      const font = ui(phone || compact ? (width < 132 ? 13 : 14) : small ? 14 : 16, 600);
      const glyph = (compact && w < 700) || width < 130 || w < 365 ? 0 : phone || compact ? 24 : 31;
      const a = x + (width - measure(name, font) - glyph) / 2;
      const color = solid ? '#221a15' : ink;
      if (glyph) icon(id, a + glyph * 0.35, y, phone ? 17 : 22, color);
      label(name, a + glyph, y, font, color);
    }
    function titleLines(font, max) {
      const words = page.page.title.split(' ');
      let rows = [page.page.title],
        score = Infinity;
      for (let n = 1; n < words.length; n++) {
        if (/^(в|во|на|и|не|под|у|по|с|о|из|как|за|к|от|для)$/i.test(words[n - 1])) continue;
        const a = words.slice(0, n).join(' '),
          b = words.slice(n).join(' ');
        const l = measure(a, font),
          r = measure(b, font);
        const delta = Math.abs(l * 0.95 - r);
        if (delta < score) {
          rows = [a, b];
          score = delta;
        }
      }
      if (Math.max(...rows.map((t) => measure(t, font))) > max * 1.45)
        return p.flow(page.page.title, font, max * 1.1);
      return rows;
    }
    function copy() {
      const left = compact ? gap : phone ? w / 2 : gap + Math.round(0.018 * w),
        align = phone ? 'center' : 'left';
      const width = compact
        ? Math.min(w * 0.565, 850)
        : phone
          ? Math.min(w - 36, 500)
          : Math.min(w * 0.485, 900);
      let size = compact
        ? clamp(Math.min(w * 0.06, h * 0.117), 28, 60)
        : phone
          ? clamp(Math.min(w * 0.143, h * 0.068), 38, 70)
          : clamp(Math.min(w * 0.075, h * 0.12), 46, 148);
      const rows = titleLines(display(size), width);
      const widest = Math.max(...rows.map((r) => measure(r, display(size))));
      size *= Math.min(1, width / widest, 2.4 / rows.length);
      const bodyWidth = compact
        ? Math.min(width, 630)
        : phone
          ? Math.min(w - 38, 460)
          : Math.min(w * 0.4, 560);
      let bs = compact
        ? clamp(h * 0.045, 15, 20)
        : phone
          ? clamp(w * 0.046, 16, 21)
          : clamp(w * 0.0174, 18, 28);
      let headH = rows.length * size * 0.92;
      const btnH = compact
        ? h < 365
          ? 40
          : 44
        : phone
          ? 44
          : mini
            ? 44
            : clamp(w * 0.039, 48, 64);
      const bottom = compact
        ? h - 74
        : phone
          ? h - 67 - clamp(w * 0.21, 70, 98) - (h >= 650 ? 44 : 16)
          : h - clamp(0.2 * h, 106, 206);
      const limit = compact ? top + 9 : phone ? top + 110 : top + 12;
      const pad = compact
        ? clamp(h * 0.023, 7, 13)
        : phone
          ? clamp((h - 420) / 20, 8, 14)
          : mini
            ? 14
            : clamp(h * 0.03, 19, 37);
      const caption = compact && w < 650 ? 11 : small ? 12 : 14;
      let content = p.flow(page.moment.line, body(bs), bodyWidth);
      const tall = () => headH + content.length * bs * 1.32 + btnH + pad * 3 + caption;
      while (tall() > bottom - limit && bs > (compact ? 15 : phone ? 16 : 17)) {
        bs -= 0.5;
        content = p.flow(page.moment.line, body(bs), bodyWidth);
      }
      if (compact && tall() > bottom - limit) {
        const over = tall() - (bottom - limit);
        size -= Math.min(Math.max(0, size - 26), over / (rows.length * 0.92));
        headH = rows.length * size * 0.92;
      }
      // Keep the scene actions reachable. The complete text remains in the
      // reader and the live region, even if this short invitation needs an ellipsis.
      if (tall() > bottom - limit && (compact || phone)) {
        const available = Math.max(
          1,
          Math.floor((bottom - limit - headH - btnH - pad * 3 - caption) / (bs * 1.32)),
        );
        if (content.length > available) {
          content.length = available;
          let last = content.at(-1);
          while (measure(last + '…', body(bs)) > bodyWidth && last.includes(' '))
            last = last.slice(0, last.lastIndexOf(' '));
          content[available - 1] = last.replace(/[.,:!?…]+$/u, '') + '…';
        }
      }
      const start = phone ? bottom - tall() : limit + (bottom - limit - tall()) * 0.53;
      const y = start + caption * 0.5;
      const progress = s.progress;
      const show = (delay, f) => {
        const k = ease((progress - delay) / (1 - delay));
        c.save();
        c.globalAlpha = k;
        c.translate(-s.dir * (1 - k) * 32, (1 - k) * 9);
        f();
        c.restore();
      };
      show(0, () => {
        const place = page.location.toUpperCase(),
          chapter = 'ГЛАВА ' + page.number;
        const font = ui(caption, 600);
        let tracking = compact ? 1 : phone ? 1.25 : small ? 1.4 : 2.3;
        const sep = compact ? 22 : phone ? 28 : 46;
        const total = () => measure(chapter, font, tracking) + measure(place, font, tracking) + sep;
        if (total() > width)
          tracking = Math.max(
            0,
            tracking - (total() - width) / (place.length + chapter.length - 2),
          );
        const x = phone ? left - total() / 2 : left;
        const a = x + measure(chapter, font, tracking);
        label(chapter, x, y, font, gold, 'left', tracking);
        star(a + sep / 2, y, phone ? 4 : 5);
        label(place, a + sep, y, font, gold, 'left', tracking);
        if (!phone && !compact) {
          const end = left + total() + 17;
          line(
            end,
            y,
            end + 70,
            y,
            gradient(end, 0, end + 70, 0, [
              [0, gold],
              [1, '#f6ce8700'],
            ]),
          );
        }
      });
      const headTop = start + pad + caption;
      rows.forEach((str, i) =>
        show(0.04 + i * 0.055, () => {
          const mid = headTop + size * (0.43 + 0.92 * i);
          c.shadowColor = '#04082299';
          c.shadowBlur = 20;
          const tone = gradient(0, mid - size * 0.36, 0, mid + size * 0.5, [
            [0, '#fffcf0'],
            [1, '#f9e4c3'],
          ]);
          label(str, left - (phone ? 0 : size * 0.025), mid, display(size), tone, align);
        }),
      );
      show(0.155, () => {
        const font = body(bs);
        c.shadowColor = '#070b14';
        c.shadowBlur = 5;
        content.forEach((str, i) =>
          label(str, left, headTop + headH + pad + bs * (0.5 + i * 1.32), font, '#f0eee8', align),
        );
      });
      const centerY = start + tall() - btnH / 2;
      const bw = compact
        ? clamp(w * 0.205, 122, 170)
        : phone
          ? Math.min(178, (w - 84) / 2)
          : small
            ? 154
            : clamp(w * 0.145, 183, 228);
      const secondary = compact ? bw - 12 : phone ? bw : small ? 152 : bw - 12;
      const offset = compact ? 8 : phone ? 8 : small ? 12 : 16;
      const x = phone ? (w - bw - secondary - 2 * offset - 42) / 2 : left;
      action(x, centerY, bw, btnH, 'story', 'Читать сцену', true);
      action(x + bw + offset, centerY, secondary, btnH, 'guide', 'За ширмой', false);
      const mx = x + bw + secondary + 2 * offset + (phone ? 21 : btnH * 0.5);
      const marked = s.mark === page.index;
      const ink = hit(
        'mark',
        marked ? 'Убрать закладку' : 'Поставить закладку',
        mx,
        centerY,
        phone ? 42 : btnH,
        btnH,
        { tip: true, pressed: marked },
      );
      icon('mark', mx, centerY, phone ? 21 : 24, marked ? gold : ink, marked);
      return start;
    }
    function pins(start) {
      const r = phone || compact ? 19 : 24;
      const anchor = phone ? Math.max(top + 34, start * 0.59) : 0.395 * h;
      for (const [id, text, x, y] of [
        ['person', page.person.name, phone ? w * 0.77 : compact ? w * 0.856 : w * 0.806, anchor],
        [
          'card',
          page.card?.title ?? 'Материалы',
          phone ? w * 0.32 : compact ? w * 0.704 : w * (w < 900 ? 0.682 : 0.601),
          phone ? Math.max(top + 35, start * 0.77) : h * 0.575,
        ],
      ]) {
        const radius = r + 3 * emphasis(id);
        hit(id, text, x, y, 2 * r + 10, 2 * r + 10, { tip: true });
        const pulse = s.quiet ? 0.5 : (1 + Math.sin(s.time * 2 + (id === 'person' ? 0 : 2))) * 0.5;
        glow(x, y, r * 2.4, '#100b12b0');
        circle(x, y, radius + 6 + pulse * 6, null, '#fff0c184');
        circle(x, y, radius + 3, '#121725d9', gold, 1.3);
        if (id === 'person') portrait(page.person.key, x, y, radius - 1);
        else {
          circle(x, y, radius - 1, '#191e2ae6', '#ffdc89ae');
          icon('letter', x, y, radius, gold);
        }
        star(x, y - radius - 3, 6, '#fff3ba');
        glow(x, y + radius + 4, 13, '#ffbd4b99');
        star(x, y + radius + 4, 5, '#fff7c9');
        if (s.firstVisit && (!phone || start - y > 58) && !compact) {
          const name = id === 'person' ? 'Персонаж' : page.card ? 'Раздатка' : 'Материалы';
          const font = ui(13, 600);
          const width = measure(name, font) + 20;
          const cy = y + r + 23;
          shape(box(x - width / 2, cy - 12, width, 24, 5), '#081728e6', '#ffdc8099');
          label(name, x, cy, font, '#ffe3b2', 'center');
        }
      }
    }
    function render() {
      L.background(p, s, w, h, phone);
      if (s.screen === 'scene') {
        L.topBar(layout);
        const start = copy();
        pins(start);
        L.filmstrip(layout);
        L.unfold(p, s, w, h);
      } else {
        c.fillStyle = '#08111eea';
        c.fillRect(0, 0, w, h);
        L.topBar(layout);
        L.travel(layout);
      }
      return hits;
    }
    return render();
  };
  L.draw = make;
})();
