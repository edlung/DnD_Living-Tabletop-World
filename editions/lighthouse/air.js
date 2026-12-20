(() => {
  const { clamp, ease } = window.Lantern;
  const tau = Math.PI * 2;
  const noise = (i) => {
    const a = Math.sin(i * 37.11 + 3) * 5331.81;
    return a - Math.floor(a);
  };
  // Lights are independent bodies in front of the plate. They don't stretch the painted world.
  function lantern(p, x, y, r, t) {
    const { c, glow, shape, box, line } = p;
    c.save();
    c.translate(x, y);
    c.rotate(0.12 * Math.sin(t));
    c.scale(r, r);
    glow(0, 0, 3.9, '#ff922c69');
    glow(0, 0, 1.8, '#ffc73eaa');
    const g = c.createLinearGradient(0, -1, 0, 1);
    g.addColorStop(0, '#ff8523');
    g.addColorStop(0.63, '#ffd46e');
    g.addColorStop(1, '#fff9cb');
    shape(
      new Path2D('M-.64 -1Q0 -1.22 .64 -1Q.96 -.82 .49 .84Q0 1 -.49 .84Q-.94 -.8 -.64 -1'),
      g,
      '#cf6024',
      0.066,
    );
    for (let i = -0.8; i < 0.8; i += 0.42) line(-0.61, i, 0.61, i, '#c55d235c', 0.04);
    shape(box(-0.46, 0.77, 0.92, 0.14), '#944118');
    glow(0, 0.62, 0.55, '#fffdd8ff');
    line(0, 0.85, 0, 1.3, '#ffab50bb', 0.06);
    c.restore();
  }
  function air(p, w, h, page, time, mouse, phone) {
    const { c, star, glow } = p;
    const place = page.chapter.place;
    const frost = place === 'winter',
      harbor = place === 'harbor',
      fire = place === 'forge';
    const roof = phone ? 0.47 : 1;
    c.save();
    for (let i = 0; i < (phone ? 32 : 75); i++) {
      const depth = noise(i + 100),
        speed = (0.016 + depth * 0.036) * (fire ? 2 : 1),
        seed = noise(i + 20);
      const t = (seed + time * speed) % 1;
      const x = w * (noise(i) + 0.018 * Math.sin(time * 0.6 + i) + 0.03 * t) + mouse.x * 16 * depth;
      const y = h * roof * (frost ? t : 1 - t) + mouse.y * 9 * depth;
      const r = 0.5 + depth ** 3 * (phone ? 1.3 : 2.2);
      c.globalAlpha *= Math.sin(Math.PI * t) * (0.55 + 0.4 * Math.sin(1.7 * time + i) ** 2);
      const ink = frost ? '#f4fdff' : '#ffdd92';
      if (depth > 0.53) glow(x, y, 5 * r, frost ? '#cbecff70' : '#ffa93f8c');
      if (i % 7 === 0) star(x, y, r * 1.8, ink);
      else {
        c.beginPath();
        c.arc(x, y, r, 0, tau);
        c.fillStyle = ink;
        c.fill();
      }
      c.globalAlpha = 1;
    }
    if (harbor) {
      for (let i = 0; i < 7; i++) {
        const t = (time * (0.043 + 0.021 * noise(i)) + 0.15 * i + 0.055) % 1;
        const x =
          w *
          ((phone ? 0.16 : 0.48) +
            (phone ? 0.73 : 0.45) * noise(i + 40) +
            0.024 * Math.sin(time * 0.41 + i));
        const y = h * roof * (0.7 - 0.77 * t);
        c.globalAlpha = clamp(Math.sin(t * Math.PI) * 1.85) * 0.94;
        lantern(p, x, y, (phone ? 3 : 4) + noise(i + 10) ** 3 * (phone ? 5 : 9), time * 0.7 + i);
      }
    }
    c.restore();
  }
  function matte(p, w, h, phone) {
    const { c, gradient } = p;
    const transparent = '#080f1d00';
    const dark = '#070e1b';
    const wash = (x, y, stops) => {
      c.fillStyle = gradient(0, 0, x, y, stops);
      c.fillRect(0, 0, w, h);
    };
    if (phone) {
      wash(0, h, [
        [0, '#070f20ee'],
        [0.14, '#0b14222c'],
        [0.25, transparent],
        [0.39, '#080f1dbf'],
        [0.5, dark],
        [0.72, dark],
        [1, '#050c19'],
      ]);
    } else {
      wash(h < 560 ? w * 1.14 : w, 0, [
        [0, '#080f1dfb'],
        [0.12, '#080f1de8'],
        [0.29, '#080f1dd0'],
        [0.43, '#080f1da8'],
        [0.62, '#080f1d11'],
        [0.78, transparent],
        [1, '#080f1d1c'],
      ]);
      wash(0, h, [
        [0, '#070e1be6'],
        [0.12, '#070e1b7e'],
        [0.24, transparent],
        [0.53, transparent],
        [0.73, '#070e1b78'],
        [0.94, '#070e1bf2'],
        [1, dark],
      ]);
    }
  }
  function view(p, w, h, page, zoom, mouse, phone) {
    const [u, v, crop] = page.camera;
    const dw = 1.026 * w,
      dh = phone ? h * 0.56 : h * 1.026;
    p.image(
      page.art,
      (w - dw) * 0.5 + mouse.x * w * 0.006,
      -dh * 0.012 + mouse.y * dh * 0.007,
      dw,
      dh,
      u,
      v,
      crop * zoom,
    );
  }
  function wind(p, w, h, progress, dir, phone) {
    const { c, star, glow, gradient } = p;
    const t = clamp(progress),
      lead = (t * 1.75 - 0.42) * w;
    c.save();
    if (dir < 0) {
      c.translate(w, 0);
      c.scale(-1, 1);
    }
    c.globalAlpha = Math.sin(t * Math.PI);
    const y = h * (phone ? 0.295 : 0.5);
    const curve = (x, i) => y + (phone ? 36 : 62) * Math.sin((x / w) * 6 + i * 0.25) - i * 8;
    for (let i = 0; i < 4; i++) {
      const end = lead - 33 * i;
      c.strokeStyle = gradient(end - w * 0.44, 0, end, 0, [
        [0, '#ffd99700'],
        [0.75, '#ffe1aa6a'],
        [1, '#fff4cb'],
      ]);
      c.lineWidth = i ? 1 : 1.6;
      c.beginPath();
      for (let x = end - w * 0.44; x <= end; x += 4) c.lineTo(x, curve(x, i));
      c.stroke();
      glow(end, curve(end, i), 29, '#fff0abbb');
      star(end, curve(end, i), i ? 4 : 10);
    }
    c.restore();
  }
  function background(p, state, w, h, phone) {
    const { c } = p,
      { page, previous, progress, dir, mouse, time, quiet } = state;
    c.fillStyle = '#08101e';
    c.fillRect(0, 0, w, h);
    if (progress < 1 && previous) view(p, w, h, previous, 1 + 0.036 * progress, mouse, phone);
    c.save();
    c.globalAlpha = previous ? clamp(progress * 1.8) : 1;
    view(p, w, h, page, 1 + 0.065 * (1 - ease(progress)), mouse, phone);
    c.restore();
    matte(p, w, h, phone);
    air(p, w, h, page, quiet ? 0 : time, mouse, phone);
    if (previous && progress < 1) wind(p, w, h, progress, dir, phone);
  }
  // Expose the chosen scene from the same rectangle the reader just touched.
  function unfold(p, state, w, h) {
    if (!state.reveal || state.quiet || state.progress >= 0.79) return;
    const { frame, rect } = state.reveal;
    const { c, box, shape } = p;
    const t = clamp(state.progress / 0.79);
    const blend = 1 - Math.cos((t * Math.PI) / 2) ** 3;
    const x = rect.x * (1 - blend),
      y = rect.y * (1 - blend);
    const width = rect.w + (w - rect.w) * blend,
      height = rect.h + (h - rect.h) * blend;
    const border = box(x, y, width, height, 6 * (1 - blend));
    const mask = new Path2D();
    mask.rect(0, 0, w, h);
    mask.addPath(border);
    c.save();
    c.clip(border);
    c.globalAlpha = 1 - ease((t - 0.56) / 0.4);
    p.image(state.page.art, x, y, width, height, 0.65, 0.41 - 0.18 * blend, 1.055 - 0.03 * blend);
    c.restore();
    c.save();
    c.clip(mask, 'evenodd');
    c.globalAlpha = 1 - t ** 3;
    c.drawImage(frame, 0, 0, w, h);
    c.restore();
    c.save();
    c.globalAlpha = 1 - t;
    c.shadowBlur = 18;
    c.shadowColor = '#ffcc72';
    shape(border, null, '#ffe5ac', 2);
    c.restore();
  }
  Object.assign(window.Lantern, { background, air, unfold });
})();
