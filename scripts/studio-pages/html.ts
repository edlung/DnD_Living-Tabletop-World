/** The few pieces of HTML the studio's pages are made of, as their old builders wrote them. */
export const esc = (text: unknown): string =>
  String(text).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  );
/** The kept pages write a text's quotes as they are: `spread.py` finds a changed text in that form. */
export const words = (text: string): string =>
  text.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c] ?? c);
export const p = (text: string): string =>
  text
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => `<p>${words(line)}</p>`)
    .join('');
export const list = (items: readonly string[]): string =>
  `<ul>${items.map((x) => `<li>${words(x)}</li>`).join('')}</ul>`;
export const box = (title: string, body: string): string =>
  `<section class="panel"><h2>${words(title)}</h2>${body}</section>`;

/** Replaces one place of a page and says so when the page has another shape. */
export function swap(page: string, from: RegExp, to: string, what: string): string {
  const found = page.match(new RegExp(from.source, [...new Set(from.flags + 'g')].join('')));
  if (found?.length !== 1)
    throw new Error(`${what}: ${String(found?.length ?? 0)} places instead of one`);
  return page.replace(from, () => to);
}
