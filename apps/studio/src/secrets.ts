import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

/** Letters and digits nobody misreads, as in the table's own codes: no 0/O, 1/I/L, U/V. */
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTWXYZ';
export const CODE_LENGTH = 12;

export const hashOf = (text: string): string => createHash('sha256').update(text).digest('hex');

export function sameHash(text: string, hash: string): boolean {
  const a = Buffer.from(hashOf(text), 'hex');
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

/** A code the owner says or sends: 12 signs, about 58 bits. */
export function newCode(): string {
  let code = '';
  while (code.length < CODE_LENGTH)
    for (const byte of randomBytes(CODE_LENGTH * 2))
      // Bytes past the alphabet's last whole round are skipped, so no sign comes oftener.
      if (byte < 256 - (256 % ALPHABET.length) && code.length < CODE_LENGTH)
        code += ALPHABET.charAt(byte % ALPHABET.length);
  return code;
}
/** A code as typed, or null: spaces, dashes and case do not matter. */
export function cleanCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[\s-]+/g, '');
  return new RegExp(`^[${ALPHABET}]{${String(CODE_LENGTH)}}$`).test(code) ? code : null;
}
export const codeWords = (code: string): string => code.match(/.{1,4}/g)?.join('-') ?? code;

export const HERO_ID = /^[0-9a-f]{32}$/;
export const newId = (): string => randomBytes(16).toString('hex');
/** A pen or a token: 128 random bits in base64url. */
export const KEY = /^[A-Za-z0-9_-]{22}$/;
export const newKey = (): string => randomBytes(16).toString('base64url');
