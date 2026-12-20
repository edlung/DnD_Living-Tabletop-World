import {
  appended,
  diaryFile,
  diaryFileName,
  line,
  pressWords,
  readEntries,
  type DiaryEntry,
  type DiaryKind,
} from './log.ts';

/**
 * The evening's diary on this device (offline Stage 1660, ADR 0106): `startDiary` listens from the
 * first page on — the pages opened, the presses, the failures — and keeps the entries in the
 * browser under a key of its own. The key is not the table's (`ltw-table:`): the diary does not
 * travel in the state file and does not mark the table changed. Writes are gathered and made every
 * few seconds and when the page is hidden, so a press costs nothing.
 */
const KEY = 'ltw-diary';
const FLUSH_MS = 3000;

let entries: DiaryEntry[] | null = null;
let timer = 0;

function load(): DiaryEntry[] {
  if (entries) return entries;
  try {
    entries = readEntries(localStorage.getItem(KEY));
  } catch {
    entries = [];
  }
  return entries;
}

function flush(): void {
  window.clearTimeout(timer);
  timer = 0;
  if (!entries) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(entries));
  } catch {
    // A full or refused storage: the diary keeps what it can in memory for this page.
  }
}

const screenNow = (): string => document.body.dataset['screen'] ?? 'start';

/** One entry, kept with the next write. */
export function note(kind: DiaryKind, what: string): void {
  entries = appended(load(), { t: Date.now(), s: screenNow(), k: kind, w: what });
  if (!timer) timer = window.setTimeout(flush, FLUSH_MS);
}

/** The entries kept on this device, the oldest first. */
export function readDiary(): readonly DiaryEntry[] {
  return load();
}

export function clearDiary(): void {
  entries = [];
  flush();
}

/** The table's build: the name of the script the page loaded, which changes with every build. */
function build(): string {
  const script = document.querySelector<HTMLScriptElement>('script[type="module"][src]');
  return script?.src.split('/').pop() ?? 'dev';
}

/** What the device is, for the file: the browser's own words, the screen, the language. */
export function deviceWords(): Record<string, string | number> {
  return {
    browser: navigator.userAgent,
    screen: `${String(screen.width)}×${String(screen.height)}`,
    window: `${String(window.innerWidth)}×${String(window.innerHeight)}`,
    pixelRatio: window.devicePixelRatio,
    language: navigator.language,
    build: build(),
    address: location.origin,
  };
}

/** The diary as a file, downloaded. */
export function saveDiaryToFile(now = new Date()): void {
  flush();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(diaryFile(load(), deviceWords(), now), null, 1)], {
      type: 'application/json',
    }),
  );
  link.download = diaryFileName(now, screenNow());
  link.click();
  window.setTimeout(() => {
    URL.revokeObjectURL(link.href);
  }, 1000);
}

/** Where a script failed: its file and line, without the site's address. */
const place = (file: string, row: number): string =>
  file ? ` (${file.replace(location.origin, '').split('?')[0] ?? ''}:${String(row)})` : '';

let started = false;

/** Listens from now on; once a page. */
export function startDiary(): void {
  if (started) return;
  started = true;
  document.addEventListener(
    'click',
    (event) => {
      const control = (event.target as Element | null)?.closest<HTMLElement>(
        'button, a[href], summary, [role="button"], label.file-button',
      );
      if (!control) return;
      note(
        'press',
        pressWords({
          label: control.getAttribute('aria-label'),
          text: control.textContent,
          kind: control.dataset['p'] ?? control.dataset['act'] ?? null,
          href: control.getAttribute('href'),
        }),
      );
    },
    true,
  );
  window.addEventListener(
    'error',
    (event) => {
      // A picture or a script file that did not come reaches here in the capture phase.
      const target = event.target as Element | null;
      if (target && target !== (window as unknown as Element) && 'tagName' in target) {
        const src = target.getAttribute('src') ?? target.getAttribute('href') ?? '';
        note('missing', `${target.tagName.toLowerCase()} ${line(src, 120)}`);
        return;
      }
      note('error', `${event.message}${place(event.filename, event.lineno)}`);
    },
    true,
  );
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason as { message?: unknown } | null;
    const said =
      reason && typeof reason.message === 'string' ? reason.message : String(event.reason);
    note('error', `обещание не выполнилось: ${said}`);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
  window.addEventListener('pagehide', flush);
}
