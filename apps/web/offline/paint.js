(() => {
  const gold = '#f6ce87',
    ivory = '#fff4dc',
    mist = '#e5e3de';
  const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  const ease = (t) => 1 - (1 - clamp(t)) ** 4;
  const display = (s) => '700 ' + s + 'px Folio, Georgia, serif';
  const body = (s) => s + 'px Reader, Georgia, serif';
  const ui = (s, b = 500) => b + ' ' + s + 'px Arial, sans-serif';
  const paths = {
    scene: 'M2 16l5-6 4 4 5-8 6 10v3H2z M5 5h.1 M5 3a2 2 0 1 0 .01 4A2 2 0 0 0 5 3',
    contents: 'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
    chapters: 'M3 3h4v18H3z M3 7h4m-4 10h4M9 3h4v18H9z M15 5l4-1 4 16-4 1z',
    atlas: 'M2 5l7-2 6 2 7-2v16l-7 2-6-2-7 2z M9 3v16m6-14v16',
    journal: 'M3 21l12-12M5 18C3 10 11 3 22 2l-1 5-5 2h4C18 15 13 18 5 18M3 22h16',
    audio: 'M3 9h4l5-5v16l-5-5H3zM16 8a5 5 0 010 8M19 5a9 9 0 010 14',
    muted: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
    motion: window.Lantern.motionPath(false),
    still: window.Lantern.motionPath(true),
    cast: 'M2 4h20v14H2zM8 21h8m-4 0v-3',
    story:
      'M2 4Q7 3 12 6Q17 3 22 4V20Q17 18 12 21Q7 18 2 20ZM12 6V21M5 8l4 1M5 12l4 1M15 9l4-1m-4 5 4-1',
    guide:
      'M2 6l5-2 10 2 5-2v15l-5 2-10-2-5 2zM7 4v15M17 6v15M12 9l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2L9 12l2.2-.8z',
    mark: 'M5 3h14v19l-7-5-7 5z',
    arrow: 'M4 12h16m-7-7 7 7-7 7',
    leave: 'M5 19L19 5M7 5h12v12',
    prev: 'M15 5l-7 7 7 7',
    next: 'M9 5l7 7-7 7',
    close: 'M5 5l14 14M5 19 19 5',
    letter: 'M2 5h20v14H2z M2 6l10 8 10-8M3 18l6-6m12 6-6-6',
    player:
      'M8 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8M1 21a7 7 0 0 1 14 0m0-16a4 4 0 0 1 0 8 7 7 0 0 1 7 8',
    pin: 'M12 22C9 18 4 14 4 10a8 8 0 0 1 16 0c0 4-5 8-8 12ZM9 10a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
    die: 'M12 1L22 7V17L12 23L2 17V7ZM2 7h20l-10 16zM12 1L6 15h12zM6 15l-4 2m16-2 4 2',
    lamp: 'M18 40l3-17h8l3 17M14 40h22m-16-4h10M18 23h14M20 20v-7h10v7M18 13l7-6 7 6M25 4v3M4 18l12-2M6 23l10-4m18-3 12 2M34 19l10 4M10 31a17 17 0 1 1 30 0M12 34l2-2m24 2-2-2M7 43Q12 40 17 43T27 43T37 43T47 43',
    fold: 'M5 9l7 7 7-7',
  };
  const icons = {};
  function painter(c, images) {
    function box(x, y, w, h, cut = 0) {
      const path = new Path2D();
      const corners = [
        [x + cut, y],
        [x + w - cut, y],
        [x + w, y + cut],
        [x + w, y + h - cut],
        [x + w - cut, y + h],
        [x + cut, y + h],
        [x, y + h - cut],
        [x, y + cut],
      ];
      corners.forEach(([a, b], i) => (i ? path.lineTo(a, b) : path.moveTo(a, b)));
      path.closePath();
      return path;
    }
    function line(x, y, xx, yy, color, width = 1) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(xx, yy);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    function shape(p, fill, stroke, lw = 1) {
      if (fill) {
        c.fillStyle = fill;
        c.fill(p);
      }
      if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = lw;
        c.stroke(p);
      }
    }
    function circle(x, y, r, bg, fg, width = 1) {
      const p = new Path2D();
      p.arc(x, y, r, 0, 2 * Math.PI);
      shape(p, bg, fg, width);
      return p;
    }
    function glow(x, y, r, color) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, color.slice(0, 7) + '00');
      c.fillStyle = g;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    function star(x, y, r, color = gold) {
      const p = new Path2D();
      for (let i = 0; i < 8; i++) {
        const z = i % 2 ? r * 0.27 : r,
          a = (Math.PI * i) / 4;
        p.lineTo(x + Math.cos(a) * z, y + Math.sin(a) * z);
      }
      p.closePath();
      shape(p, color);
    }
    function icon(name, x, y, size, color = ivory, solid = false) {
      const unit = name === 'lamp' ? 50 : 24;
      icons[name] ??= new Path2D(paths[name]);
      c.save();
      c.translate(x - size / 2, y - size / 2);
      c.scale(size / unit, size / unit);
      c.lineJoin = c.lineCap = 'round';
      shape(icons[name], solid ? color : null, color, name === 'lamp' ? 1.6 : 1.65);
      c.restore();
    }
    function gradient(x, y, X, Y, stops) {
      const f = c.createLinearGradient(x, y, X, Y);
      stops.forEach(([v, k]) => f.addColorStop(v, k));
      return f;
    }
    function measure(text, font, space = 0) {
      c.font = font;
      return c.measureText(text).width + Math.max(0, text.length - 1) * space;
    }
    // Optical baselines are stable across the two embedded writing systems.
    function label(s, x, y, font, color = ivory, align = 'left', space = 0) {
      c.font = font;
      c.fillStyle = color;
      c.textBaseline = 'alphabetic';
      c.textAlign = 'left';
      const offset = align === 'center' ? 0.5 : align === 'right' ? 1 : 0;
      if (offset) x -= offset * measure(s, font, space);
      const px = Number(font.match(/[\d.]+(?=px)/)[0]);
      y += px * (font.includes('Folio') ? 0.305 : font.includes('Reader') ? 0.29 : 0.346);
      if (!space) {
        c.fillText(s, x, y);
        return;
      }
      for (const letter of s) {
        c.fillText(letter, x, y);
        x += c.measureText(letter).width + space;
      }
    }
    function flow(str, font, width) {
      const words = str.split(' '),
        rows = [];
      let pending = '';
      for (const word of words) {
        const next = pending ? pending + ' ' + word : word;
        if (pending && measure(next, font) > width) {
          rows.push(pending);
          pending = word;
        } else pending = next;
      }
      if (pending) rows.push(pending);
      return rows;
    }
    function image(key, x, y, w, h, u = 0.5, v = 0.5, zoom = 1) {
      const size = Math.max(w, h) * zoom;
      const level = size < 120 ? 86 : size < 225 ? 172 : size < 440 ? 400 : 700;
      const img =
        (size < 720 && (images[level + '-' + key] || (level === 86 && images['172-' + key]))) ||
        images[key];
      if (!img?.width) return;
      const scale = zoom * Math.max(w / img.width, h / img.height);
      const sw = w / scale,
        sh = h / scale;
      c.drawImage(
        img,
        clamp(u) * (img.width - sw),
        clamp(v) * (img.height - sh),
        sw,
        sh,
        x,
        y,
        w,
        h,
      );
    }
    function portrait(key, x, y, r) {
      c.save();
      c.clip(circle(x, y, r, '#162030', gold, 2));
      image('portrait-' + key, x - r, y - r, 2 * r, 2 * r, 0.5, 0.18, 1.45);
      c.restore();
    }
    return {
      c,
      box,
      line,
      shape,
      circle,
      glow,
      star,
      icon,
      gradient,
      label,
      measure,
      flow,
      image,
      portrait,
    };
  }
  Object.assign(window.Lantern, { painter, ivory, gold, mist, clamp, ease, display, ui, body });
})();
