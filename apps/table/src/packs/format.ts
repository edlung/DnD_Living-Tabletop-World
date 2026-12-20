/**
 * A book pack in one file (`.ltwbook`, offline Stage 1210): one book's `book.json` and its pictures,
 * so a DM can add a book to the table from a file. The layout is ours and small, so no archive
 * library is needed on either side:
 *
 *   8 bytes   "LTWBOOK1"
 *   4 bytes   the header's length in bytes (unsigned, little-endian)
 *   header    UTF-8 JSON: { format, id, title, version, files: [{ path, type, offset, size }] }
 *   data      the files one after another; `offset` counts from the end of the header
 *
 * Reading checks everything before the app trusts a byte: the magic, the format, the id, every
 * path (only `book.json`, `img/…` and `ui/…`, no `..`), every type and that each file lies inside
 * the data. Pictures are never parsed here; the browser decodes them as images.
 */
export const MAGIC = 'LTWBOOK1';
export const FORMAT = 1;
const HEADER_LIMIT = 4 * 1024 * 1024;

export interface PackEntry {
  readonly path: string;
  readonly type: string;
  readonly offset: number;
  readonly size: number;
}

export interface PackHeader {
  readonly format: typeof FORMAT;
  readonly id: string;
  readonly title: string;
  readonly version: string;
  readonly files: readonly PackEntry[];
}

export interface PackSource {
  readonly path: string;
  readonly type: string;
  readonly bytes: Uint8Array;
}

const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const PATH = /^(?:book\.json|(?:img|ui)\/[a-z0-9][a-z0-9._-]{0,120}\.(?:webp|png|jpg))$/;
const TYPES: Readonly<Record<string, string>> = {
  json: 'application/json',
  webp: 'image/webp',
  png: 'image/png',
  jpg: 'image/jpeg',
};

export class PackError extends Error {}

/** The media type a pack's path must carry. */
export const typeOf = (path: string): string => TYPES[path.split('.').pop() ?? ''] ?? '';

export const isPackPath = (path: string): boolean => PATH.test(path);

/** Writes a pack (the builder's side). */
export function encodePack(
  meta: { readonly id: string; readonly title: string; readonly version: string },
  sources: readonly PackSource[],
): Uint8Array<ArrayBuffer> {
  let offset = 0;
  const files = sources.map((source) => {
    const entry = { path: source.path, type: source.type, offset, size: source.bytes.length };
    offset += source.bytes.length;
    return entry;
  });
  const header: PackHeader = { format: FORMAT, ...meta, files };
  check(header, offset);
  const head = new TextEncoder().encode(JSON.stringify(header));
  const out = new Uint8Array(12 + head.length + offset);
  out.set(new TextEncoder().encode(MAGIC), 0);
  new DataView(out.buffer).setUint32(8, head.length, true);
  out.set(head, 12);
  let at = 12 + head.length;
  for (const source of sources) {
    out.set(source.bytes, at);
    at += source.bytes.length;
  }
  return out;
}

export interface ReadPack {
  readonly header: PackHeader;
  /** A file of the pack as a blob of its own type, or null when the pack has no such path. */
  file(path: string): Blob | null;
}

/** Reads and checks a pack (the app's side); throws `PackError` with a reason for the DM. */
export async function readPack(blob: Blob): Promise<ReadPack> {
  if (blob.size < 12) throw new PackError('Файл слишком мал для книги.');
  const start = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  if (new TextDecoder().decode(start.subarray(0, 8)) !== MAGIC) {
    throw new PackError('Это не файл книги (.ltwbook).');
  }
  const length = new DataView(start.buffer).getUint32(8, true);
  if (length === 0 || length > HEADER_LIMIT || 12 + length > blob.size) {
    throw new PackError('Заголовок книги повреждён.');
  }
  let header: unknown;
  try {
    header = JSON.parse(await blob.slice(12, 12 + length).text());
  } catch {
    throw new PackError('Заголовок книги не читается.');
  }
  const data = 12 + length;
  const checked = check(header, blob.size - data);
  const byPath = new Map(checked.files.map((entry) => [entry.path, entry]));
  return {
    header: checked,
    file(path) {
      const entry = byPath.get(path);
      if (!entry) return null;
      return blob.slice(data + entry.offset, data + entry.offset + entry.size, entry.type);
    },
  };
}

function check(value: unknown, dataSize: number): PackHeader {
  const header = value as Partial<PackHeader> | null;
  if (!header || typeof header !== 'object') throw new PackError('Заголовок книги пуст.');
  if (header.format !== FORMAT) throw new PackError('Книга сделана для другой версии приложения.');
  if (typeof header.id !== 'string' || !ID.test(header.id)) {
    throw new PackError('У книги неверный код.');
  }
  if (typeof header.title !== 'string' || !header.title.trim() || header.title.length > 200) {
    throw new PackError('У книги нет названия.');
  }
  if (typeof header.version !== 'string' || header.version.length > 40) {
    throw new PackError('У книги неверная версия.');
  }
  if (!Array.isArray(header.files) || header.files.length === 0 || header.files.length > 5000) {
    throw new PackError('В книге нет файлов.');
  }
  const seen = new Set<string>();
  for (const entry of header.files as unknown[]) {
    const e = entry as Partial<PackEntry> | null;
    const ok =
      e !== null &&
      typeof e === 'object' &&
      typeof e.path === 'string' &&
      isPackPath(e.path) &&
      !seen.has(e.path) &&
      e.type === typeOf(e.path) &&
      Number.isSafeInteger(e.offset) &&
      Number.isSafeInteger(e.size) &&
      (e.offset ?? -1) >= 0 &&
      (e.size ?? -1) >= 0 &&
      (e.offset ?? 0) + (e.size ?? 0) <= dataSize;
    if (!ok) throw new PackError('Список файлов книги повреждён.');
    seen.add(e.path ?? '');
  }
  if (!seen.has('book.json')) throw new PackError('В книге нет текста (book.json).');
  return header as PackHeader;
}
