/**
 * Markup as text (the demo renders template strings into its roots, ADR-free by design: the
 * product keeps React). Every interpolated value is escaped unless it is already `Html`.
 */
export class Html {
  readonly text: string;
  constructor(text: string) {
    this.text = text;
  }
  toString(): string {
    return this.text;
  }
}

type Part = Html | string | number | false | null | undefined | readonly Part[];

const ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export const esc = (text: string): string => text.replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c);

function part(value: Part): string {
  if (value === false || value === null || value === undefined) return '';
  if (value instanceof Html) return value.text;
  if (Array.isArray(value)) return (value as readonly Part[]).map(part).join('');
  return esc(String(value));
}

export function h(strings: TemplateStringsArray, ...values: Part[]): Html {
  let out = strings[0] ?? '';
  values.forEach((value, index) => {
    out += part(value) + (strings[index + 1] ?? '');
  });
  return new Html(out);
}

/** Trusted markup (icons written in this demo). */
export const raw = (text: string): Html => new Html(text);

/** Paragraphs from text with blank-line or newline breaks. */
export function paragraphs(text: string | null | undefined): Html {
  if (!text) return raw('');
  return raw(
    text
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => `<p>${esc(line)}</p>`)
      .join(''),
  );
}

/** Finds an element or fails loudly: the markup is the app's own. */
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- the caller names the element type it expects
export function must<T extends Element>(root: ParentNode, selector: string): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`missing ${selector}`);
  return found;
}

/** Remembered per browser; silent when storage is refused (private windows, previews). */
/** Every key the table keeps on this device starts so (the state file carries exactly these). */
export const STATE_PREFIX = 'ltw-table:';

export const store = {
  get<T>(key: string, fallback: T): T {
    try {
      const text = localStorage.getItem(`${STATE_PREFIX}${key}`);
      return text === null ? fallback : (JSON.parse(text) as T);
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown): void {
    try {
      localStorage.setItem(`${STATE_PREFIX}${key}`, JSON.stringify(value));
      // When the table last changed, for the reminder to save it (offline Stage 1320).
      if (!key.startsWith('meta:'))
        localStorage.setItem(`${STATE_PREFIX}meta:changed`, JSON.stringify(Date.now()));
    } catch {
      // The page works without it.
    }
  },
  /** Takes the entry off: the next reader gets its own fallback. */
  drop(key: string): void {
    try {
      localStorage.removeItem(`${STATE_PREFIX}${key}`);
    } catch {
      // The page works without it.
    }
  },
};

/** Small line icons drawn for the demo (stroke = currentColor). */
const ICON_PATHS: Readonly<Record<string, string>> = {
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  tv: '<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M8 21h8M12 17v4"/>',
  cast: '<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="m10 9 4 2-4 2z"/>',
  dice: '<path d="m12 2 8.5 5v10L12 22l-8.5-5V7z"/><path d="m12 2v20M3.5 7 12 12l8.5-5"/>',
  book: '<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1z"/><path d="M12 6v14"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4.2-4.2"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  map: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  sword: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2"/>',
  people:
    '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-4 3.4-6 6.5-6s5.7 2 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2 .6 3.2 2.6 3.5 6"/>',
  scroll:
    '<path d="M7 4h11a2 2 0 0 1 2 2v1h-4M7 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V7"/><path d="M9 9h6M9 13h6"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  ribbon: '<path d="M7 3h10v18l-5-4-5 4z"/>',
  sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>',
  mute: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 5 6M22 9l-5 6"/>',
  next: '<path d="M5 5l8 7-8 7M13 5l8 7-8 7"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/>',
  pause: '<path d="M9 5v14M15 5v14"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  code: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2"/>',
};

export function icon(name: keyof typeof ICON_PATHS): Html {
  const path = ICON_PATHS[name] ?? '';
  return raw(
    `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`,
  );
}
