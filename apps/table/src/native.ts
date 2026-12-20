/**
 * The native apps around this client (offline Stage 1280): LTW DM and LTW Player carry it inside
 * and serve it at `ltw://table`; their shim installs `window.ltwNative` (`apps/native-shim/`).
 * In a browser there is none and every answer here is the browser's.
 */
interface Shell {
  readonly app: string;
  readonly features: readonly string[];
  post(message: unknown): void;
}

function shell(): Shell | null {
  return (window as { ltwNative?: Shell }).ltwNative ?? null;
}

/** Which app this page runs in: `dm`, `player`, `tv`, or null in a browser. */
export function nativeApp(): string | null {
  return shell()?.app ?? null;
}

/** Whether the app can scan a hero's QR code with the camera (LTW Player). */
export function canScan(): boolean {
  return shell()?.features.includes('scan') ?? false;
}

/** Asks the app to scan a hero's code; the app then opens that hero's card. */
export function scanHero(): void {
  shell()?.post({ type: 'scan' });
}

/**
 * The address a hero's QR code carries: the page's own on the web (a phone opens it in its
 * browser), and inside the app LTW Player's link (`ltwplayer://`), which the phone's camera hands
 * to LTW Player — `ltw://table` exists only inside an app.
 */
export function heroAddress(fragment: string): string {
  if (/^https?:$/.test(location.protocol))
    return `${location.href.split('#')[0] ?? ''}#${fragment}`;
  return `ltwplayer://table/#${fragment}`;
}
