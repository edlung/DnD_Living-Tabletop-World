import { h, must } from '../../html.ts';
import { mountTable, type TableHandle } from '../tv/table.ts';

/**
 * The table on this very screen: for one device whose picture goes to the TV as it is (a mirrored
 * tablet, a laptop on a cable that has no second desktop), and where a browser opens no second
 * window. It lies over the book until it is put away.
 */
export function bindHere(
  root: HTMLElement,
  campaign: string,
): { readonly open: () => void; readonly stop: () => void } {
  let table: TableHandle | null = null;
  let layer: HTMLElement | null = null;
  const close = () => {
    table?.destroy();
    layer?.remove();
    window.removeEventListener('keydown', onKey, true);
    table = null;
    layer = null;
    // Safari gives a pressed button no focus: the way back is found by its press.
    root.querySelector<HTMLElement>('[data-act="g-here"]')?.focus();
  };
  function onKey(event: KeyboardEvent): void {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    close();
  }
  return {
    open: () => {
      if (layer) return;
      layer = document.createElement('div');
      layer.className = 'tv-here';
      layer.setAttribute('role', 'dialog');
      layer.setAttribute('aria-modal', 'true');
      layer.setAttribute('aria-label', 'Стол на этом экране');
      layer.innerHTML =
        h`<div class="tv-here-table"></div><button type="button" class="tv-here-off"><span>Вернуться к книге</span></button>`.text;
      root.append(layer);
      table = mountTable(must<HTMLElement>(layer, '.tv-here-table'), campaign, { embedded: true });
      const off = must<HTMLElement>(layer, '.tv-here-off');
      off.addEventListener('click', close);
      // The table comes over the book when it stands there whole, not as a black sheet.
      const coming = layer;
      void table.whole.then(() => {
        coming.classList.add('is-in');
      });
      window.addEventListener('keydown', onKey, true);
      off.focus();
    },
    stop: close,
  };
}
