import { store } from '../html.ts';
import { saveState } from '../packs/state-file.ts';
import { relayAvailable } from './relay.ts';

/**
 * The table kept by a code (offline Stage 1710, ADR 0109): the table's state — the same entries
 * the state file carries — encrypted on this device with AES-GCM under a key made from a code, and
 * put on the site's relay under an id made from the code by another hash. The relay keeps only the
 * ciphertext; another device with the code takes it back. The code is the DM's: lost, the table on
 * the server cannot be read by anyone.
 */
/** Letters and digits nobody misreads: no 0/O, 1/I/L, U/V. */
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTWXYZ';
export const CODE_LENGTH = 16;
const CODE_KEY = 'meta:table-code';

/** A new code: 16 signs (about 77 bits), said in groups of four. */
export function newCode(
  random: (bytes: Uint8Array<ArrayBuffer>) => Uint8Array = (b) => crypto.getRandomValues(b),
): string {
  const bytes = random(new Uint8Array(CODE_LENGTH * 2));
  let code = '';
  for (let i = 0; code.length < CODE_LENGTH && i < bytes.length; i += 1) {
    const byte = bytes[i] ?? 0;
    // Bytes past the alphabet's last whole round are skipped, so no sign comes oftener.
    if (byte < 256 - (256 % ALPHABET.length)) code += ALPHABET.charAt(byte % ALPHABET.length);
  }
  return code.length === CODE_LENGTH ? code : newCode(random);
}

/** A code as typed, or null: spaces, dashes and case do not matter. */
export function cleanCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[\s-]+/g, '');
  return new RegExp(`^[${ALPHABET}]{${String(CODE_LENGTH)}}$`).test(code) ? code : null;
}

export const codeWords = (code: string): string => code.match(/.{1,4}/g)?.join('-') ?? code;

const bytesOf = (text: string): Uint8Array<ArrayBuffer> => new TextEncoder().encode(text);

async function digest(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytesOf(text)));
}

/** The id the relay keeps the table under: not the key, and not the code. */
export async function tableId(code: string): Promise<string> {
  const hash = await digest(`ltw-table-id:${code}`);
  return [...hash.slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function keyOf(code: string): Promise<CryptoKey> {
  const raw = await digest(`ltw-table-key:${code}`);
  return crypto.subtle.importKey('raw', new Uint8Array(raw), 'AES-GCM', false, [
    'encrypt',
    'decrypt',
  ]);
}

const toBase64Url = (bytes: Uint8Array): string => {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromBase64Url = (text: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export interface Sealed {
  readonly v: 1;
  readonly iv: string;
  readonly data: string;
}

export async function seal(code: string, text: string): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    await keyOf(code),
    bytesOf(text),
  );
  return { v: 1, iv: toBase64Url(iv), data: toBase64Url(new Uint8Array(data)) };
}

/** The text back; throws when the code is not the one it was sealed with. */
export async function unseal(code: string, sealed: Sealed): Promise<string> {
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64Url(sealed.iv) },
    await keyOf(code),
    fromBase64Url(sealed.data),
  );
  return new TextDecoder().decode(plain);
}

/** Whether this page can keep a table by a code: the site's relay and the browser's cryptography. */
export const canKeepByCode = (): boolean =>
  relayAvailable() && typeof crypto !== 'undefined' && 'subtle' in crypto;

/** The code this device keeps its table under, once one was made. */
export const myCode = (): string | null => {
  const kept = store.get<string | null>(CODE_KEY, null);
  return typeof kept === 'string' ? cleanCode(kept) : null;
};

const url = async (code: string) => `${location.origin}/relay/v1/tables/${await tableId(code)}`;

export class TableCodeError extends Error {}

/** Puts the table as it is now under this device's code (made the first time); answers the code. */
export async function putTable(): Promise<string> {
  const code = myCode() ?? newCode();
  store.set(CODE_KEY, code);
  const text = JSON.stringify(saveState(localStorage));
  const answer = await fetch(await url(code), {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(await seal(code, text)),
  }).catch(() => null);
  if (!answer) throw new TableCodeError('Нет связи с сервером. Попробуйте, когда будет интернет.');
  if (answer.status === 429)
    throw new TableCodeError('Слишком часто: сервер примет стол чуть позже.');
  if (answer.status === 413) throw new TableCodeError('Стол слишком большой для сервера.');
  if (!answer.ok) throw new TableCodeError('Сервер не принял стол. Сохраните его в файл.');
  return code;
}

/** The table's state file kept under `code`, as text for the shelf's «Загрузить». */
export async function takeTable(code: string): Promise<string> {
  const answer = await fetch(await url(code), { cache: 'no-store' }).catch(() => null);
  if (!answer) throw new TableCodeError('Нет связи с сервером. Попробуйте, когда будет интернет.');
  if (answer.status === 404) throw new TableCodeError('По этому коду стола нет.');
  if (!answer.ok) throw new TableCodeError('Сервер не отдал стол. Попробуйте позже.');
  try {
    return await unseal(code, (await answer.json()) as Sealed);
  } catch {
    throw new TableCodeError('Стол по этому коду не открылся.');
  }
}
