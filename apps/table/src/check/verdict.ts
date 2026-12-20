/**
 * The check of a device (offline Stage 1670, ADR 0106): what this browser can do for each of the
 * table's three screens — the DM's book, the TV and a player's card. This module is the check's
 * judgement, without the page: `probes.ts` asks the browser, `page.ts` shows the answer.
 */
export type Mark = 'ok' | 'weak' | 'no' | 'info';
export type Role = 'dm' | 'tv' | 'player';

export interface Probe {
  readonly id: string;
  readonly title: string;
  readonly mark: Mark;
  /** What it means at the table, in a line. */
  readonly said: string;
  /** The screens it matters for; an `info` probe for none of them. */
  readonly roles: readonly Role[];
}

export const ROLES: readonly Role[] = ['dm', 'tv', 'player'];

export const ROLE_NAMES: Readonly<Record<Role, string>> = {
  dm: 'Книга мастера',
  tv: 'Телевизор',
  player: 'Карточка игрока',
};

export const VERDICTS: Readonly<Record<Exclude<Mark, 'info'>, string>> = {
  ok: 'Годится',
  weak: 'Годится с оговорками',
  no: 'Не годится',
};

/** The mark's word, said beside its sign so a mark never rests on its colour alone. */
export const MARK_WORDS: Readonly<Record<Mark, string>> = {
  ok: 'да',
  weak: 'с оговоркой',
  no: 'нет',
  info: 'сведения',
};

export interface Browser {
  readonly name: 'Safari' | 'Chrome' | 'Firefox' | 'Samsung';
  readonly version: number;
}

const number = (text: string | undefined): number => Number((text ?? '').replace('_', '.'));

/**
 * The browser and its version from its own words. On an iPhone and an iPad every browser is
 * Safari's engine, and the system's version is the engine's.
 */
export function browserOf(agent: string): Browser | null {
  const ios = /(?:iPhone|iPad|iPod).*? OS (\d+(?:_\d+)?)/.exec(agent);
  if (ios) return { name: 'Safari', version: number(ios[1]) };
  const samsung = /SamsungBrowser\/(\d+(?:\.\d+)?)/.exec(agent);
  if (samsung) return { name: 'Samsung', version: number(samsung[1]) };
  const firefox = /Firefox\/(\d+(?:\.\d+)?)/.exec(agent);
  if (firefox) return { name: 'Firefox', version: number(firefox[1]) };
  const chrome = /(?:Chrome|Chromium|CriOS)\/(\d+)/.exec(agent);
  if (chrome) return { name: 'Chrome', version: number(chrome[1]) };
  const safari = /Version\/(\d+(?:\.\d+)?).*Safari\//.exec(agent);
  if (safari) return { name: 'Safari', version: number(safari[1]) };
  return null;
}

/**
 * The floor under the card, the shelf and the TV (ADR 0100): Safari 15.4 and Chromium 94. Samsung
 * Internet 17 is Chromium 96; Firefox from 100 reads what the floor reads.
 */
export function floorMark(browser: Browser | null): Mark {
  if (!browser) return 'weak';
  const floor = { Safari: 15.4, Chrome: 94, Samsung: 17, Firefox: 100 }[browser.name];
  return browser.version >= floor ? 'ok' : 'no';
}

/** A screen's verdict: no if any probe it needs says no, with reservations if any is weak. */
export function verdictOf(probes: readonly Probe[], role: Role): Exclude<Mark, 'info'> {
  const mine = probes.filter((p) => p.roles.includes(role));
  if (mine.some((p) => p.mark === 'no')) return 'no';
  if (mine.some((p) => p.mark === 'weak')) return 'weak';
  return 'ok';
}

/** The check in a line for the diary: each screen's verdict, then each probe that is not ok. */
export function checkLine(probes: readonly Probe[]): string {
  const screens = ROLES.map((role) => `${role}:${verdictOf(probes, role)}`).join(' ');
  const off = probes
    .filter((p) => p.mark === 'weak' || p.mark === 'no')
    .map((p) => `${p.id}:${p.mark}`);
  return `${screens}${off.length ? `; ${off.join(' ')}` : ''}`;
}

/** Megabytes in words, from bytes. */
export const megabytes = (bytes: number): string =>
  bytes >= 1024 ** 3
    ? `${(bytes / 1024 ** 3).toFixed(1).replace('.', ',')}\u00a0ГБ`
    : `${String(Math.round(bytes / 1024 ** 2))}\u00a0МБ`;

/** The 54 books the DM keeps for a night without a network: about 520 MB and room to spare. */
export const LIBRARY_BYTES = 700 * 1024 ** 2;
