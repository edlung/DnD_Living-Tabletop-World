import { afterEach, beforeEach, expect, it, vi } from 'vitest';

/** A page with something open on it, or nothing. */
let open: object | null = null;
let onInput: () => void = () => undefined;
const drawn = vi.fn();

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);
  open = null;
  drawn.mockReset();
  vi.stubGlobal('document', {
    querySelector: () => open,
    addEventListener: (_kind: string, hear: () => void) => {
      onInput = hear;
    },
  });
  vi.stubGlobal('window', {
    dispatchEvent: drawn,
    setInterval: (run: () => void, ms: number) => setInterval(run, ms),
    clearInterval: (id: number) => {
      clearInterval(id);
    },
  });
  vi.stubGlobal('HashChangeEvent', Event);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('draws at once a page nobody is busy with', async () => {
  const { drawAnew } = await import('./redraw.ts');
  drawAnew();
  expect(drawn).toHaveBeenCalledTimes(1);
});

it('waits for an open slip to be put away, and then draws once', async () => {
  const { drawAnew } = await import('./redraw.ts');
  open = {};
  drawAnew();
  drawAnew();
  vi.advanceTimersByTime(60_000);
  expect(drawn).not.toHaveBeenCalled();
  open = null;
  vi.advanceTimersByTime(1_000);
  expect(drawn).toHaveBeenCalledTimes(1);
});

it('does not take the page from under a pen that is writing', async () => {
  const { drawAnew } = await import('./redraw.ts');
  onInput();
  drawAnew();
  vi.advanceTimersByTime(2_000);
  expect(drawn).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1_000);
  expect(drawn).toHaveBeenCalledTimes(1);
});

it('asks about the hands once more before the page takes the place of the same page', async () => {
  const { drawAnew, handsMeanwhile } = await import('./redraw.ts');
  // A word from another device: a slip opened, or words written, while the page was made ready.
  let busy: () => boolean = () => false;
  drawn.mockImplementation(() => {
    busy = handsMeanwhile();
  });
  drawAnew();
  expect(busy()).toBe(false);
  open = {};
  expect(busy()).toBe(true);
  open = null;
  onInput();
  expect(busy()).toBe(true);

  // One's own press: what was typed was typed for it, only a slip opened since holds the page.
  const own = handsMeanwhile();
  expect(own()).toBe(false);
  open = {};
  expect(own()).toBe(true);
  // The slip the press was made on is not waited for.
  expect(handsMeanwhile()()).toBe(false);
});
