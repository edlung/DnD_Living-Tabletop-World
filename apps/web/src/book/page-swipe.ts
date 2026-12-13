import { useRef, type TouchEvent } from 'react';

/** Turn a leaf from its paper. Text selection, interactive elements, scrolling and pinching keep their own gestures. */
export function usePageSwipe() {
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  return (move: (back: boolean) => void) => ({
    onTouchStart(event: TouchEvent<HTMLElement>) {
      const touch = event.touches[0];
      const target = event.target;
      start.current = null;
      if (!touch || event.touches.length !== 1 || !(target instanceof Element)) return;
      if (
        touch.clientX < 24 ||
        touch.clientX > innerWidth - 24 ||
        target.closest(
          'a,button,input,textarea,select,label,summary,[role="tab"],[role="slider"],[contenteditable="true"]',
        )
      )
        return;
      start.current = { id: touch.identifier, x: touch.clientX, y: touch.clientY };
    },
    onTouchMove(event: TouchEvent<HTMLElement>) {
      const first = start.current;
      const touch = event.touches[0];
      if (!first || !touch) return;
      if (event.touches.length !== 1 || Math.abs(touch.clientY - first.y) > 36)
        start.current = null;
    },
    onTouchCancel() {
      start.current = null;
    },
    onTouchEnd(event: TouchEvent<HTMLElement>) {
      const first = start.current;
      start.current = null;
      const touch = event.changedTouches[0];
      if (
        !first ||
        !touch ||
        touch.identifier !== first.id ||
        event.touches.length ||
        window.getSelection()?.isCollapsed === false
      )
        return;
      const dx = touch.clientX - first.x;
      if (Math.abs(dx) >= 72 && Math.abs(dx) > 2.5 * Math.abs(touch.clientY - first.y))
        move(dx > 0);
    },
  });
}
