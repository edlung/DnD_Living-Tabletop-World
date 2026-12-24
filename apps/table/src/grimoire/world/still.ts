/**
 * A canvas as a picture. What the graphics card drew is gone from it once the frame was shown, so its
 * owner draws it once more before it is copied: a page that turns keeps the small table on it.
 */
const painters = new WeakMap<HTMLCanvasElement, () => void>();
export function paintedBy(canvas: HTMLCanvasElement, draw: () => void): void {
  painters.set(canvas, draw);
}

export function still(canvas: HTMLCanvasElement): HTMLCanvasElement {
  painters.get(canvas)?.();
  const made = document.createElement('canvas');
  made.width = canvas.width;
  made.height = canvas.height;
  made.className = canvas.className;
  made.style.cssText = canvas.style.cssText;
  if (canvas.width && canvas.height) made.getContext('2d')?.drawImage(canvas, 0, 0);
  return made;
}

/** A copy of a piece of the page with everything that is drawn on it. */
export function copyOf<T extends HTMLElement>(node: T): T {
  const made = node.cloneNode(true) as T;
  const from = [...node.querySelectorAll('canvas')];
  [...made.querySelectorAll('canvas')].forEach((blank, i) => {
    const canvas = from[i];
    if (canvas) blank.replaceWith(still(canvas));
  });
  return made;
}
