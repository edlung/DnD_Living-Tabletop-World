import type { Campaign } from '../../data.ts';
import { bindBoardDrag } from '../../dm/fight-drag.ts';
import { gridOf, moveFighter } from '../../dm/fight-state.ts';
import { encounterOf, local, remember, save } from '../../dm/fight-store.ts';

/** Figures on the printed board are led by hand (`dm/fight-drag.ts`) or by the arrows. */
const STEPS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export function bindBoard(
  campaign: Campaign,
  root: HTMLElement,
  redraw: (after?: 'slip') => void,
): () => void {
  bindBoardDrag(campaign, root, redraw);
  const onKey = (event: KeyboardEvent) => {
    const step = STEPS[event.key];
    const token = (event.target as Element).closest<HTMLElement>('[data-token]');
    const encounter = encounterOf(
      campaign,
      token?.closest<HTMLElement>('.fsheet')?.dataset['encounter'],
    );
    if (!step || !token || !encounter) return;
    event.preventDefault();
    const now = local(campaign, encounter);
    const id = token.dataset['token'] ?? '';
    const figure = now.state.fighters.find((f) => f.id === id);
    if (!figure || !now.started || now.ended) return;
    remember(campaign, now);
    const state = moveFighter(
      now.state,
      gridOf(encounter),
      id,
      figure.x + step[0],
      figure.y + step[1],
    );
    save(campaign, { ...now, state }, false);
    redraw();
    root.querySelector<HTMLElement>(`[data-token="${CSS.escape(id)}"]`)?.focus();
  };
  root.addEventListener('keydown', onKey);
  return () => {
    root.removeEventListener('keydown', onKey);
  };
}
