import { describe, expect, it } from 'vitest';

import { encodePack, MAGIC, PackError, readPack, typeOf } from './format.ts';

const bytes = (text: string) => new TextEncoder().encode(text);
const book = { path: 'book.json', type: 'application/json', bytes: bytes('{"id":"x"}') };
const picture = { path: 'img/harbor.webp', type: 'image/webp', bytes: new Uint8Array([1, 2, 3]) };
const meta = { id: 'lighthouse', title: 'Маяк', version: '2026-11-29' };

/** A pack whose header is replaced by `header` (to feed the reader what a builder never writes). */
function withHeader(header: unknown, data = new Uint8Array(0)): Blob {
  const head = bytes(JSON.stringify(header));
  const out = new Uint8Array(12 + head.length + data.length);
  out.set(bytes(MAGIC), 0);
  new DataView(out.buffer).setUint32(8, head.length, true);
  out.set(head, 12);
  out.set(data, 12 + head.length);
  return new Blob([out]);
}

describe('book packs', () => {
  it('reads back what it wrote, each file with its own type', async () => {
    const pack = await readPack(new Blob([encodePack(meta, [book, picture])]));
    expect(pack.header).toMatchObject({ format: 1, ...meta });
    expect(await pack.file('book.json')?.text()).toBe('{"id":"x"}');
    const image = pack.file('img/harbor.webp');
    expect(image?.type).toBe('image/webp');
    expect([...new Uint8Array((await image?.arrayBuffer()) ?? new ArrayBuffer(0))]).toEqual([
      1, 2, 3,
    ]);
    expect(pack.file('img/missing.webp')).toBeNull();
  });

  it('refuses what is not a book', async () => {
    await expect(readPack(new Blob([bytes('PK\u0003\u0004 a zip file')]))).rejects.toThrow(
      PackError,
    );
    await expect(readPack(new Blob([bytes('tiny')]))).rejects.toThrow('мал');
  });

  it('refuses unsafe or broken file lists', async () => {
    const base = { format: 1, ...meta };
    const entry = (path: string, offset = 0, size = 0) => ({
      path,
      type: typeOf(path),
      offset,
      size,
    });
    for (const files of [
      [entry('book.json'), entry('../secret.webp')],
      [entry('book.json'), entry('/img/a.webp')],
      [entry('book.json'), entry('img/a.webp'), entry('img/a.webp')],
      [entry('book.json'), { ...entry('img/a.webp'), type: 'text/html' }],
      [entry('book.json'), entry('img/a.webp', 0, 99)],
      [entry('img/a.webp')],
      [entry('book.json'), entry('img/a.svg')],
    ]) {
      await expect(readPack(withHeader({ ...base, files }))).rejects.toThrow(PackError);
    }
    await expect(
      readPack(withHeader({ ...base, id: 'Bad Id', files: [entry('book.json')] })),
    ).rejects.toThrow('код');
    await expect(
      readPack(withHeader({ ...base, format: 2, files: [entry('book.json')] })),
    ).rejects.toThrow('версии');
  });

  it('will not write a pack it could not read', () => {
    expect(() => encodePack({ ...meta, id: '../x' }, [book])).toThrow(PackError);
    expect(() => encodePack(meta, [picture])).toThrow('book.json');
  });
});
