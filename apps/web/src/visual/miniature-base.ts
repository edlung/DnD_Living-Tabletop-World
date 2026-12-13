/** Measure the painted silhouette and its contact with the ground in image coordinates. */
export function miniatureGeometry(pixels: Uint8ClampedArray, width: number, height: number) {
  const rows: { left: number; right: number; y: number }[] = [];
  let left = width,
    right = -1;
  for (let y = 0; y < height; y++) {
    let first = width,
      last = -1;
    for (let x = 0; x < width; x++) {
      if ((pixels[(y * width + x) * 4 + 3] ?? 0) < 135) continue;
      first = Math.min(first, x);
      last = x;
    }
    if (last < first) continue;
    left = Math.min(left, first);
    right = Math.max(right, last);
    rows.push({ left: first, right: last + 1, y });
  }
  if (!rows.length) return null;
  const center = (left + right + 1) / 2;
  const bottom = rows.findLast((r) => r.right - r.left > width * 0.08);
  if (!bottom) return { center };
  // A free-standing creature can have two separate feet. Both support its weight.
  const foot = rows.filter((r) => r.y >= bottom.y - height * 0.1 && r.y <= bottom.y);
  const span = Math.max(...foot.map((r) => r.right - r.left));
  const rim = foot.findLast((r) => r.right - r.left >= span - 1);
  if (!rim) return { center };
  return {
    center,
    base: { x: (rim.left + rim.right) / 2, y: rim.y, span, depth: bottom.y + 1 - rim.y },
  };
}

export function alignMiniature(image: HTMLImageElement) {
  const holder = image.parentElement;
  if (!holder?.closest("[data-campaign-theme='lighthouse']")) return;
  delete holder.dataset['plinth'];
  delete holder.dataset['silhouette'];
  const scale = Math.min(1, 320 / image.naturalHeight, 320 / image.naturalWidth);
  const height = Math.round(image.naturalHeight * scale);
  const width = Math.round(image.naturalWidth * scale);
  if (width < 4 || height < 8) return;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.drawImage(image, 0, 0, width, height);
  const geometry = miniatureGeometry(context.getImageData(0, 0, width, height).data, width, height);
  if (!geometry) return;
  const percent = (fraction: number) => String(fraction * 100) + '%';
  holder.style.setProperty('--figure-center', percent(geometry.center / width));
  holder.dataset['silhouette'] = '';
  const base = geometry.base;
  if (!base) return;
  holder.style.setProperty('--ground-offset', String((base.x - geometry.center) / height));
  holder.style.setProperty('--plinth-x', percent(base.x / width));
  holder.style.setProperty('--plinth-y', percent(base.y / height));
  holder.style.setProperty('--plinth-width', String(base.span / height + 0.06));
  holder.style.setProperty('--plinth-height', String((base.depth * 2) / height + 0.03));
  holder.dataset['plinth'] = '';
}
