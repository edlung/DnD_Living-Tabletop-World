import { inflateRawSync } from 'node:zlib';

/**
 * Reads a zip's entries for tests (docs/adr/0076-campaign-export.md): the central directory, then
 * each entry stored or deflated, checked against its stored size. Not a general unzip: no zip64,
 * no encryption, nothing the campaign exports do not write.
 */
export function unzip(archive: Uint8Array): Map<string, Uint8Array> {
  const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
  let end = archive.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error('unzip: no end of central directory');
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const decoder = new TextDecoder();
  const files = new Map<string, Uint8Array>();
  for (let i = 0; i < count; i += 1) {
    if (view.getUint32(at, true) !== 0x02014b50) throw new Error('unzip: bad central entry');
    const method = view.getUint16(at + 10, true);
    const compressed = view.getUint32(at + 20, true);
    const size = view.getUint32(at + 24, true);
    const nameLength = view.getUint16(at + 28, true);
    const extra = view.getUint16(at + 30, true);
    const comment = view.getUint16(at + 32, true);
    const local = view.getUint32(at + 42, true);
    const name = decoder.decode(archive.subarray(at + 46, at + 46 + nameLength));
    const localName = view.getUint16(local + 26, true);
    const localExtra = view.getUint16(local + 28, true);
    const start = local + 30 + localName + localExtra;
    const body = archive.subarray(start, start + compressed);
    const data = method === 0 ? body.slice() : new Uint8Array(inflateRawSync(body));
    if (data.length !== size) throw new Error(`unzip: ${name} size`);
    files.set(name, data);
    at += 46 + nameLength + extra + comment;
  }
  return files;
}

export const text = (bytes: Uint8Array | undefined): string =>
  bytes === undefined ? '' : new TextDecoder().decode(bytes);
