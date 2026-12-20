// Extend the printed shelf's 24-unit stroke set for all three offline windows.
// Only trusted path constants enter the SVGs. Text labels stay in the controls.
(() => {
  const shelf = window.shelfIcon;
  const paths = {
    beacon:
      'M4 21h16M7 21l2-10h6l2 10M7 11h10M9 11V6h6v5M8 6l4-4 4 4M7 16h9M2 6l4 2M2 11l4-1m16-4-4 2m4 3-4-1',
    blade: 'M4 20 8 16m-3-4 7 7m-4-5L16 3l5-1-1 5-10 9M3 19l2 2',
    bonus: 'M13 2 4 14h7l-1 8 10-13h-8z',
    reaction: 'm9 5-6 6 6 6v-4h4q6 0 8 6 0-11-12-11z',
    dash: 'M3 5h6l7 7-7 7H3l7-7zM14 5l7 7-7 7',
    retreat: 'M14 3h6v18h-6M3 12h13M8 7l-5 5 5 5',
    dodge: 'M4 20Q4 9 14 9h6m-5-5 5 5-5 5M12 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    help: 'M2 14h4l3-3h4a2 2 0 0 1 0 4h-3m4 0 5-3q4-1 2 3l-8 5H6l-4-1M11 5h6m-3-3v6',
    ready: 'M6 2h12M6 22h12M7 2v5l10 10v5M17 2v5L7 17v5M7 7h10M8 19h8',
    fist: 'M5 12V7a2 2 0 0 1 4 0V5a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v6l-4 7H8l-6-8q-1-3 2-2l5 3m0-7v4m4-5v5m4-3v4',
    shove: 'M2 12h12M9 7l5 5-5 5M18 3l4 18M5 4l3 1M5 20l3-1',
    fall: 'M3 20h18M4 6l5 6 6-1 4 4M9 12l-6 2m12-3-2-6M21 6a2 2 0 1 0-4 0 2 2 0 0 0 4 0',
    rise: 'M3 21h18M12 17V3m-6 6 6-6 6 6',
    unbind:
      'M9 7 6 10a4 4 0 0 1-4-5l2-2m11 14 3-3a4 4 0 0 1 4 5l-2 2M5 19l5-5M14 10l5-5M12 2v3m0 14v3M2 13h3m14-2h3',
    bound: 'M9 8l4-4a5 5 0 0 1 7 7l-4 4M8 9l-4 4a5 5 0 0 0 7 7l4-4M8 16l8-8',
    guard: 'M12 2 3 6v5q0 6 9 11 9-5 9-11V6zM7 12l3 3 6-7',
    ward: 'M12 2 3 6v5q0 6 9 11 9-5 9-11V6zM8 11h8m-4-4v8',
    frail: 'M12 2 3 6v5q0 6 9 11 9-5 9-11V6zM13 3l-3 7h5l-4 9',
    aim: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 2v6m0 8v6M2 12h6m8 0h6M12 12h.1',
    haze: 'M3 8h9m4 0h5M6 12h12M2 16h6m4 0h10M3 21 21 3',
    power: 'm3 12 8-8 6 6-8 8zM6 9l6 6m1-1 7 7 2-2-7-7M16 3V2m4 5 2-1',
    hex: 'M12 2l9 5v9l-9 6-9-6V7zM8 8l8 8m0-8-8 8',
    slow: 'M4 14V9a3 3 0 0 1 6 0v5zM4 18h6M14 10V6a3 3 0 0 1 6 0v4zM14 14h6M14 19h7',
    root: 'M12 3v18M5 4l7 6 7-6M2 13h20M12 13l-6 7m6-7 6 7M8 17H4m12 0h4',
    steps:
      'M4 13Q2 6 7 5q5 0 3 8zM5 17h5v2a2.5 2.5 0 0 1-5 0zM14 10q-2-8 3-8t3 8zM14 14h5v2a2.5 2.5 0 0 1-5 0z',
    range: 'M2 16 16 2l6 6L8 22zM6 12l3 3m1-7 2 2m2-6 3 3',
    cover: 'M3 5h18v14H3zM3 12h18M8 5v7m8 0v7',
    spark: 'm10 4 2.4 6.6L19 13l-6.6 2.4L10 22l-2.4-6.6L1 13l6.6-2.4zM19 2v6m-3-3h6',
    wand: 'm3 18 12-12 3 3L6 21zM11 10l3 3M7 2v6M4 5h6m9 8v6m-3-3h6M19 5l2-2',
    focus: 'M2 12Q12-3 22 12 12 27 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    area: 'M3 3h18v18H3zM7 3v18m10-18v18M3 7h18M3 17h18M12 9l3 3-3 3-3-3z',
    burn: 'M12 2q8 8 8 12a8 8 0 1 1-16 0q0-4 4-8l1 5q4-4 3-9zM12 13q6 7 0 9-6-2 0-9z',
    damage: 'M11 2 3 12h5l-4 9 16-13h-6l4-6zM2 4l3 2m14 10 3 1m-8 1 2 4',
    heal: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
    save: 'M12 2 3 7v10l9 5 9-5V7zM7 12l4 4 6-8',
    loop: 'M3 12a9 9 0 0 1 16-6l2 3m0-6v6h-6M21 12A9 9 0 0 1 5 18l-2-3m0 6v-6h6',
    heart: 'M12 21C-9 7 6-2 12 7c6-9 21 0 0 14z',
    status: 'M2 12h5l3-9 4 18 3-9h5',
    daze: 'M2 12l6-3 1-7 5 5 7-2-3 7 4 6-8-1-4 5-1-7z',
    sleep: 'M3 13h7l-7 7h7M13 4h8l-8 8h8',
    fear: 'M4 21V10a8 8 0 1 1 16 0v11l-4-3-4 3-4-3zM9 9v2m6-2v2M10 15q2-3 4 0',
    vanish: 'M5 8 2 12l3 4m3 2 4 2 4-2m3-2 3-4-3-4M8 6l4-2 4 2M10 12h.1m4 0h.1',
    blind: 'M3 3l18 18M7 7l-5 5q6 8 13 6m3-2 4-4Q17 5 11 6M10 10a3 3 0 0 0 4 4',
    stone: 'M2 18 6 6l8-4 6 6 2 11-8 3zM6 6l5 4 9-2m-9 2 3 12',
    poison: 'M8 3h8M10 3v5L5 15q-3 6 2 6h10q5 0 2-6l-5-7V3M7 13h10m-8 4h.2m4 1h.2',
    deaf: 'M5 9a7 7 0 1 1 13 3m-3 4q-1 6-6 5M9 9q1-5 5-2M3 3l18 18',
    freeze: 'M12 2v20M3 7l18 10M3 17 21 7M8 4l4 3 4-3M8 20l4-3 4 3',
    stop: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M6 6l12 12',
    bag: 'M5 21V10a7 7 0 1 1 14 0v11zM9 4q3-5 6 0M5 12h14M9 21v-4h6v4',
    loot: 'M3 10V7q0-3 4-3h10q4 0 4 3v13H3zM3 10h18M10 9h4v5h-4zM7 4v16m10-16v16',
    coins: 'M3 8a9 4 0 1 0 18 0 9 4 0 1 0-18 0M3 8v9c0 5 18 5 18 0V8M3 12c0 6 18 6 18 0',
    shop: 'M3 10 6 3h12l3 7q-2 5-6 1-3 4-6 0-4 4-6-1zM5 13v8h14v-8M10 21v-5h4v5',
    swap: 'M2 8h19l-5-5M22 16H3l5 5',
    armor: 'm4 4 5-1q3 6 6 0l5 1q-3 6 0 9l-2 7-6 2-6-2-2-7q3-3 0-9zM7 14h10m-9 3h8',
    tool: 'M21 6a6 6 0 0 1-8 7l-7 8q-4 1-4-3l9-8a6 6 0 0 1 7-8l-4 4 3 3z',
    growth: 'M3 20h18M5 16V9m6 7v-5m6 5V5m-4 3 4-5 4 5',
    search: 'M17 10a7 7 0 1 0-14 0 7 7 0 0 0 14 0m-2 5 6 6',
    split: 'M12 21v-6L4 6m0 6V5h7m1 10 8-9m0 6V5h-7',
    calendar: 'M3 5h18v16H3zM8 3v5m8-5v5M3 11h18M8 15h3m3 0h2',
    sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
    moon: 'M12 3a9 9 0 1 0 9 11Q10 17 12 3z',
    weather: 'M6 16a4 4 0 0 1 0-8 6 6 0 0 1 12 1 3.5 3.5 0 1 1 0 7zM8 19l-1 2m6-2-1 2m6-2-1 2',
    tent: 'm9 3 12 17H3L15 3M8 20l4-6 4 6',
    hazard: 'M12 3 2 21h20zM12 9v5m0 3v.3',
    road: 'M9 3 3 21M15 3l6 18M12 4v2m0 4v3m0 4v4',
    link: 'M6 18a2 2 0 1 0 0 .1M20 6a2 2 0 1 0 0 .1m0 12a2 2 0 1 0 0 .1M6 17l10-10M6 18h10',
    phone: 'M6 2h12v20H6zM10 18h4',
    archive: 'M4 9h16v12H4zM2 3h20v6H2zM9 13h6',
    export: 'M12 2v13m-5-5 5 5 5-5M3 15v6h18v-6',
    restore: 'M12 16V3M7 8l5-5 5 5M3 15v6h18v-6',
    bin: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
    copy: 'M8 8h13v13H8zM5 16H3V3h13v2',
    sound:
      'M10 17V6l10-3v12M10 17a3.6 3 0 1 0-7 0 3.6 3 0 1 0 7 0M20 15a3.6 3 0 1 0-7 0 3.6 3 0 1 0 7 0',
  };
  const has = (k) =>
    Object.hasOwn(paths, k) ||
    (/^\w+$/.test(k) && !Object.hasOwn(Object.prototype, k) && !shelf(k).includes('undefined'));
  function icon(k) {
    if (!has(k)) k = 'spark';
    return Object.hasOwn(paths, k)
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="' +
          paths[k] +
          '"/></svg>'
      : shelf(k);
  }
  window.shelfIcon = icon;
  window.TableSymbols = { icon, has };
  const beacon = icon('beacon').replace(
    '<svg ',
    '<svg xmlns="http://www.w3.org/2000/svg" style="background:#102c43;color:#ffd58a" ',
  );
  document.querySelector('link[rel="icon"]').href =
    'data:image/svg+xml,' + encodeURIComponent(beacon);
})();
