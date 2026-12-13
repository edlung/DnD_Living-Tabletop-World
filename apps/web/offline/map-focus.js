// Coordinates are fractions of the actual artwork, never of its letterbox.
(() => {
  const valid = (p) =>
    p?.type === 'spot' &&
    Object.keys(p).length === 5 &&
    [p.x, p.y].every((n) => Number.isFinite(n) && n >= 0 && n <= 1) &&
    Number.isInteger(p.zoom) &&
    p.zoom >= 1 &&
    p.zoom <= 3 &&
    typeof p.marked === 'boolean';
  const home = () => ({ type: 'spot', x: 0.5, y: 0.5, zoom: 1, marked: false });
  let observer;
  function fit(map) {
    const img = map.querySelector('img');
    const w = map.clientWidth,
      h = map.clientHeight;
    if (!w || !h || !img.naturalWidth) return;
    const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    return { w, h, width: img.naturalWidth * scale, height: img.naturalHeight * scale };
  }
  function offset(size, image, point) {
    return image <= size
      ? (size - image) / 2
      : Math.max(size - image, Math.min(0, size / 2 - point * image));
  }
  function paint(map, p, preview) {
    const box = fit(map);
    if (!box) return;
    const { w, h, width, height } = box;
    const z = preview ? 1 : p.zoom;
    const dx = offset(w, width * z, p.x);
    const dy = offset(h, height * z, p.y);
    const img = map.querySelector('img');
    img.style.transformOrigin = '0 0';
    img.style.transform = `translate(${dx - ((w - width) * z) / 2}px,${dy - ((h - height) * z) / 2}px) scale(${z})`;
    let marker = map.querySelector('.map-spot');
    if (!marker) {
      marker = document.createElement('span');
      marker.className = 'map-spot';
      map.append(marker);
    }
    marker.hidden = !p.marked;
    marker.style.left = dx + width * z * p.x + 'px';
    marker.style.top = dy + height * z * p.y + 'px';
    map.classList.toggle('map-active', p.marked || p.zoom > 1);
    map.dataset.zoom = p.zoom;
  }
  function display(map, p, preview = false) {
    observer?.disconnect();
    if (!map || !valid(p)) return;
    const draw = () => paint(map, p, preview);
    map.querySelector('img').onload = draw;
    observer = new ResizeObserver(draw);
    observer.observe(map);
    draw();
  }
  window.MapFocus = { display, valid, home, fit };
})();
