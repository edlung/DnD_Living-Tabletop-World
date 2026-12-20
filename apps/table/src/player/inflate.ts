/**
 * Raw DEFLATE (RFC 1951) read in the page itself (offline Stage 1620, ADR 0100): a hero's code is
 * deflated, and Safari before 16.4 and Chromium before 103 have no `DecompressionStream` for it —
 * the phones a player is most likely to bring from a drawer. A plain decoder, bit by bit, for a
 * code of a kilobyte or two; a browser that has the stream never runs it.
 */
export class InflateError extends Error {}

const LENGTH_BASE = [
  3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131,
  163, 195, 227, 258,
];
const LENGTH_EXTRA = [
  0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0,
];
const DIST_BASE = [
  1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049,
  3073, 4097, 6145, 8193, 12289, 16385, 24577,
];
const DIST_EXTRA = [
  0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13,
];
const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

/** A canonical Huffman code: how many codes of each length, and the symbols in code order. */
interface Code {
  readonly counts: Uint16Array;
  readonly symbols: Uint16Array;
}

function codeOf(lengths: ArrayLike<number>): Code {
  const counts = new Uint16Array(16);
  for (let i = 0; i < lengths.length; i += 1)
    counts[lengths[i] ?? 0] = (counts[lengths[i] ?? 0] ?? 0) + 1;
  counts[0] = 0;
  const offsets = new Uint16Array(16);
  for (let i = 1; i < 16; i += 1) offsets[i] = (offsets[i - 1] ?? 0) + (counts[i - 1] ?? 0);
  const symbols = new Uint16Array(lengths.length);
  for (let symbol = 0; symbol < lengths.length; symbol += 1) {
    const length = lengths[symbol] ?? 0;
    if (!length) continue;
    symbols[offsets[length] ?? 0] = symbol;
    offsets[length] = (offsets[length] ?? 0) + 1;
  }
  return { counts, symbols };
}

function fixedCodes(): { lit: Code; dist: Code } {
  const lengths = new Uint8Array(288);
  lengths.fill(8, 0, 144);
  lengths.fill(9, 144, 256);
  lengths.fill(7, 256, 280);
  lengths.fill(8, 280, 288);
  return { lit: codeOf(lengths), dist: codeOf(new Uint8Array(30).fill(5)) };
}

/** The bytes a raw DEFLATE stream holds; refuses a damaged one and one longer than `limit`. */
export function inflateRaw(input: Uint8Array, limit = 1 << 20): Uint8Array {
  const out: number[] = [];
  let at = 0;
  let hold = 0;
  let held = 0;
  const bits = (count: number): number => {
    while (held < count) {
      if (at >= input.length) throw new InflateError('truncated');
      hold |= (input[at] ?? 0) << held;
      at += 1;
      held += 8;
    }
    const value = hold & ((1 << count) - 1);
    hold >>>= count;
    held -= count;
    return value;
  };
  const symbolOf = (code: Code): number => {
    let value = 0;
    let first = 0;
    let index = 0;
    for (let length = 1; length < 16; length += 1) {
      value |= bits(1);
      const count = code.counts[length] ?? 0;
      if (value - count < first) return code.symbols[index + (value - first)] ?? 0;
      index += count;
      first = (first + count) << 1;
      value <<= 1;
    }
    throw new InflateError('bad code');
  };
  const dynamicCodes = (): { lit: Code; dist: Code } => {
    const literals = bits(5) + 257;
    const distances = bits(5) + 1;
    const used = bits(4) + 4;
    const meta = new Uint8Array(19);
    for (let i = 0; i < used; i += 1) meta[ORDER[i] ?? 0] = bits(3);
    const metaCode = codeOf(meta);
    const lengths = new Uint8Array(literals + distances);
    let i = 0;
    while (i < lengths.length) {
      const symbol = symbolOf(metaCode);
      if (symbol < 16) {
        lengths[i] = symbol;
        i += 1;
        continue;
      }
      if (symbol === 16 && i === 0) throw new InflateError('bad lengths');
      const value = symbol === 16 ? (lengths[i - 1] ?? 0) : 0;
      const repeat = symbol === 16 ? 3 + bits(2) : symbol === 17 ? 3 + bits(3) : 11 + bits(7);
      if (i + repeat > lengths.length) throw new InflateError('bad lengths');
      lengths.fill(value, i, i + repeat);
      i += repeat;
    }
    return { lit: codeOf(lengths.subarray(0, literals)), dist: codeOf(lengths.subarray(literals)) };
  };

  let last: number;
  do {
    last = bits(1);
    const type = bits(2);
    if (type === 0) {
      // Stored: the rest of this byte is dropped, then a length and its complement.
      hold = 0;
      held = 0;
      const length = (input[at] ?? 0) | ((input[at + 1] ?? 0) << 8);
      const check = (input[at + 2] ?? 0) | ((input[at + 3] ?? 0) << 8);
      at += 4;
      if (at > input.length || (length ^ 0xffff) !== check || at + length > input.length)
        throw new InflateError('bad stored block');
      if (out.length + length > limit) throw new InflateError('too long');
      for (let i = 0; i < length; i += 1) out.push(input[at + i] ?? 0);
      at += length;
      continue;
    }
    if (type === 3) throw new InflateError('bad block');
    const { lit, dist } = type === 1 ? fixedCodes() : dynamicCodes();
    for (;;) {
      const symbol = symbolOf(lit);
      if (symbol === 256) break;
      if (symbol < 256) out.push(symbol);
      else {
        const slot = symbol - 257;
        if (slot >= LENGTH_BASE.length) throw new InflateError('bad length');
        const length = (LENGTH_BASE[slot] ?? 0) + bits(LENGTH_EXTRA[slot] ?? 0);
        const far = symbolOf(dist);
        if (far >= DIST_BASE.length) throw new InflateError('bad distance');
        const distance = (DIST_BASE[far] ?? 0) + bits(DIST_EXTRA[far] ?? 0);
        if (distance > out.length) throw new InflateError('bad distance');
        for (let i = 0; i < length; i += 1) out.push(out[out.length - distance] ?? 0);
      }
      if (out.length > limit) throw new InflateError('too long');
    }
  } while (!last);
  return Uint8Array.from(out);
}
