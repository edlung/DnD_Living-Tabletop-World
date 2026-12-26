import type { Campaign } from '../data.ts';
import { standsLow } from '../fight/stations.ts';
import { gridOf, moveFighter } from './fight-state.ts';
import { encounterOf, local, remember, save } from './fight-store.ts';
import { segment, farMove } from './fight-moved.ts';
import { focus, ui } from './fight-ui.ts';
import { pick } from './fight.ts';

/** The figure a press on the board means: a click is a pick (its slip comes into view), a drag a move. */
export function bindBoardDrag(
  campaign: Campaign,
  root: HTMLElement,
  redraw: (after?: 'slip') => void,
): void {
  root.addEventListener('pointerdown', (event) => {
    const token = (event.target as Element).closest<HTMLElement>('[data-token]');
    const holder = token?.closest<HTMLElement>('.fight-panel, .fsheet');
    const board = token?.closest<HTMLElement>('.board');
    const encounter = encounterOf(campaign, holder?.dataset['encounter']);
    if (!token || !board || !holder || !encounter) return;
    event.preventDefault();
    token.setPointerCapture(event.pointerId);
    const [w, hgt] = gridOf(encounter);
    const box = board.getBoundingClientRect();
    const from = { x: event.clientX, y: event.clientY };
    let moved = false;
    const place = (e: PointerEvent) => {
      const x = Math.min(Math.max((e.clientX - box.left) / box.width, 0), 0.999);
      const y = Math.min(Math.max((e.clientY - box.top) / box.height, 0), 0.999);
      return { x, y, cx: Math.floor(x * w), cy: Math.floor(y * hgt) };
    };
    const move = (e: PointerEvent) => {
      if (!moved && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 6) return;
      moved = true;
      if (!token.classList.contains('is-dragging')) {
        token.classList.add('is-dragging');
        // Under the hand it wears its conditions itself, and the board's slips leave it out.
        const own = CSS.escape(token.dataset['token'] ?? '');
        for (const word of board.querySelectorAll(`[data-of="${own}"]`))
          word.classList.add('is-led');
      }
      const p = place(e);
      token.style.left = `${(p.x * 100).toFixed(2)}%`;
      token.style.top = `${(p.y * 100).toFixed(2)}%`;
      // They go along inside the board (`.token em`).
      token.style.setProperty('--x', p.x.toFixed(4));
      token.classList.toggle('is-low', standsLow(p.y));
    };
    const up = (e: PointerEvent) => {
      token.removeEventListener('pointermove', move);
      token.removeEventListener('pointerup', up);
      token.removeEventListener('pointercancel', up);
      const id = token.dataset['token'] ?? '';
      const now = local(campaign, encounter);
      if (!moved) {
        if (now.started && holder.classList.contains('fsheet')) {
          focus(encounter.key);
          pick(campaign, now, id);
          redraw('slip');
        }
        return;
      }
      const p = place(e);
      // A figure dropped on the wrong square: «Отменить» puts it back.
      if (now.started) remember(campaign, now);
      // The acting figure dropped past its speed: the slip says so (finding 19).
      const figure = now.state.fighters.find((f) => f.id === id);
      let cost: number | undefined;
      if (now.started && !now.ended && figure && now.state.fighters[now.state.turn]?.id === id) {
        cost = segment(now.state, encounter, figure, { x: p.cx, y: p.cy }, [w, hgt]);
        const far = farMove(campaign, encounter, figure, { x: p.cx, y: p.cy }, cost);
        // A target being chosen stays in hand: the word stands over its list. Any other slip the
        // DM has open is not taken away.
        if (ui.mode.kind === 'target' && ui.encounter === encounter.key) ui.notice = far;
        else if (far && ui.mode.kind === 'idle') {
          focus(encounter.key);
          ui.picked = id;
          ui.notice = far;
        }
      }
      save(
        campaign,
        { ...now, state: moveFighter(now.state, [w, hgt], id, p.cx, p.cy, cost) },
        false,
      );
      redraw();
    };
    token.addEventListener('pointermove', move);
    token.addEventListener('pointerup', up);
    token.addEventListener('pointercancel', up);
  });
}
