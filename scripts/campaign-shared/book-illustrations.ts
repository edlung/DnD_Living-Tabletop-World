import { existsSync, readFileSync } from 'node:fs';

/** The eight book builders have two session layouts. Other pages (including
 * player books and handouts) must never gain a link to a DM-only plate. */
export function withBookIllustrations(root: URL, file: string, html: string): string {
  const session = /^(?:session-(\d+)|sessions\/(\d+))\.html$/.exec(file);
  if (!session) return html;
  const family = session[2] !== undefined;
  const chapter = Number(session[1] ?? session[2]);
  const folder = 'assets/story-art/';
  const manifest = new URL(folder + 'manifest.json', root);
  if (!existsSync(manifest)) return html;
  const { pages } = JSON.parse(readFileSync(manifest, 'utf8')) as { pages: { file: string }[] };
  const prefix = String(chapter).padStart(2, '0') + '-';
  const files = new Set(pages.map((p) => p.file).filter((name) => name.startsWith(prefix)));
  if (!files.size) return html;
  function illustration(index: number) {
    const name = prefix + String(index).padStart(2, '0') + '.webp';
    if (!files.delete(name)) throw Error('Missing plate ' + root.href + name);
    const path = (family ? '../' : '') + folder + name;
    const label =
      index === 0
        ? 'Иллюстрация к главе ' + String(chapter)
        : 'Иллюстрация к сцене ' + String(index);
    return (
      '<figure data-book-plate style="margin:1rem auto;break-inside:avoid">' +
      '<a href="' +
      path +
      '"><img loading="lazy" src="' +
      path +
      '" alt="' +
      label +
      '" style="display:block;margin:auto;width:auto;height:auto;max-height:20rem;max-width:100%;object-fit:contain;border-radius:.3rem"></a></figure>'
    );
  }
  const clean = html.replace(/<figure data-book-plate [^>]*>[\s\S]*?<\/figure>/g, '');
  let scene = 0;
  const result = clean
    .replace(/<main\b[^>]*>/, (tag) => tag + illustration(0))
    .replace(
      /<(?:article|section) class="scene"><(?:div|span) class="eyebrow">[^<]*<\/(?:div|span)><h2>[^<]*<\/h2>/g,
      (heading) => heading + illustration(++scene),
    );
  if (files.size)
    throw Error('Unplaced illustrations in ' + root.href + file + ': ' + [...files].join(', '));
  return result;
}
