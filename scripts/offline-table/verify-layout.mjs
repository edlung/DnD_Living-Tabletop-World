/* global window, document -- Also runs directly in the offline browser. */
// Playwright serializes this function. Keep it self-contained so the optional
// software renderer can run exactly the same geometry checks.
export function inspectLayouts(renderer) {
  const L = renderer?.L ?? window.Lantern;
  const ctx = renderer?.ctx ?? document.createElement('canvas').getContext('2d');
  const problems = new Set();
  let count = 0;
  for (const [width, height] of [
    [320, 480],
    [320, 568],
    [360, 600],
    [375, 667],
    [412, 660],
    [480, 320],
    [512, 512],
    [520, 300],
    [568, 320],
    [640, 360],
    [667, 375],
    [690, 530],
    [720, 358],
    [812, 375],
    [844, 390],
    [896, 414],
    [932, 430],
    [1024, 500],
    [320, 700],
    [360, 740],
    [390, 844],
    [430, 932],
    [560, 700],
    [610, 760],
    [699, 800],
    [700, 590],
    [720, 580],
    [768, 1024],
    [900, 560],
    [844, 560],
    [960, 590],
    [1024, 768],
    [1080, 700],
    [1150, 650],
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1600, 900],
    [1920, 1080],
    [2560, 1080],
    [1220, 590],
  ]) {
    const p = L.painter(ctx, {});
    p.label = (s, x, y, font, color, align, space) => {
      const w = p.measure(s, font, space),
        l = x - (align === 'center' ? w / 2 : align === 'right' ? w : 0);
      if (l <= 1 || l + w > width + 1 || y < 6 || y > height)
        problems.add(width + ' crop ' + s + ' ' + [l, l + w, y].map(Math.round).join('/'));
    };
    for (const page of L.pages)
      for (const screen of page.n === 0 ? ['scene', 'atlas', 'chapters'] : ['scene']) {
        count++;
        const targets = L.draw(
          p,
          { page, time: 1, progress: 1, dir: 1, screen, mark: 0, hot: null, mouse: { x: 0, y: 0 } },
          width,
          height,
        );
        for (const [i, a] of targets.entries()) {
          if (
            a.x < 0 ||
            a.y < 0 ||
            a.x + a.w > width + 0.1 ||
            a.y + a.h > height + 0.1 ||
            a.w < 24 ||
            a.h < 24
          )
            problems.add(width + ' offscreen ' + a.id + ' ' + Math.floor(a.y + a.h));
          for (const b of targets.slice(i + 1))
            if (
              a.x < b.x + b.w - 1 &&
              a.x + a.w > b.x + 1 &&
              a.y < b.y + b.h - 1 &&
              a.y + a.h > b.y + 1
            )
              problems.add(width + ' overlap ' + a.id + ' ' + b.id);
        }
      }
  }

  return { count, problems: [...problems] };
}
