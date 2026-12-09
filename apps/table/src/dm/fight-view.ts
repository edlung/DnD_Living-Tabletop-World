/**
 * Drawing the started fight's sheet again in place (offline Stage 1440). The slip keeps its own
 * scroll. On a narrow screen the sheet itself scrolls, with the slip under the map: it keeps its
 * place too, so a press in the slip does not throw the DM back to the top; a press outside the slip
 * that opens something in it (a figure, the log, an attack heard from a phone) brings the slip into
 * view; the next turn goes back to the map and the faces.
 */
export type After = 'keep' | 'slip' | 'top';

/** Where the sheet should stand after a press on `target`. */
export function afterPress(target: Element): After {
  if (target.closest('.slip')) return 'keep';
  return (target as HTMLElement).dataset['act'] === 'fight-next' ? 'top' : 'slip';
}

const calm = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function redrawSheet(layer: HTMLElement, html: string, after: After): void {
  const sheetWas = layer.querySelector('.fsheet')?.scrollTop ?? 0;
  const slipWas = layer.querySelector('.slip')?.scrollTop ?? 0;
  layer.innerHTML = html;
  const sheet = layer.querySelector<HTMLElement>('.fsheet');
  const slip = layer.querySelector<HTMLElement>('.slip');
  if (slip) slip.scrollTop = slipWas;
  // Only the narrow layout scrolls the sheet; on a wide one the slip stands beside the map.
  if (!sheet || sheet.scrollHeight <= sheet.clientHeight + 1) return;
  sheet.scrollTop = after === 'top' ? 0 : sheetWas;
  if (after === 'slip' && slip && slip.childElementCount > 0)
    slip.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
}

/**
 * How many faces stand beyond each edge of the strip, said at that edge («‹ 2», «ещё 3 ›»): a
 * crowded fight scrolls sideways, and a shadow alone did not say so (playtest 2026-12-09, finding 19).
 */
function markEdges(faces: HTMLElement): void {
  const from = faces.scrollLeft;
  const to = from + faces.clientWidth;
  let left = 0;
  let right = 0;
  for (const item of faces.querySelectorAll<HTMLElement>(':scope > li')) {
    const middle = item.offsetLeft + item.offsetWidth / 2;
    if (middle < from) left += 1;
    else if (middle > to) right += 1;
  }
  if (left) faces.dataset['left'] = `‹ ${String(left)}`;
  else delete faces.dataset['left'];
  if (right) faces.dataset['right'] = `ещё ${String(right)} ›`;
  else delete faces.dataset['right'];
}

/** The faces scroll sideways in a crowded fight: whoever's turn it is stays in view. */
export function showTurn(layer: HTMLElement): void {
  const faces = layer.querySelector<HTMLElement>('.faces');
  const turn = faces?.querySelector<HTMLElement>('li.is-turn');
  if (!faces) return;
  if (turn) faces.scrollLeft = turn.offsetLeft - (faces.clientWidth - turn.offsetWidth) / 2;
  markEdges(faces);
  faces.onscroll = () => {
    markEdges(faces);
  };
}
