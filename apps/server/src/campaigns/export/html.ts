/**
 * HTML for a Foundry VTT journal page (docs/adr/0076-campaign-export.md §3): escaped text, a
 * paragraph for each line, the words to read aloud set apart, and Foundry's own content links.
 */
export const escapeHtml = (text: string): string =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/** Paragraphs of a text, a blank line or a line break apart. */
export const paragraphs = (text: string | undefined): string =>
  (text ?? '')
    .split(/\n+/u)
    .map((line) => line.trim())
    .filter((line) => line !== '')
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('');

export const heading = (level: 2 | 3 | 4, text: string): string =>
  `<h${String(level)}>${escapeHtml(text)}</h${String(level)}>`;

/** The words the DM reads to the table, set apart as Foundry's journals set a quote. */
export const readAloud = (text: string | undefined): string =>
  text ? `<blockquote class="ltw-read-aloud">${paragraphs(text)}</blockquote>` : '';

/** «Label: text» as a paragraph; nothing when the text is empty. */
export const field = (label: string, text: string | undefined): string =>
  text ? `<p><strong>${escapeHtml(label)}:</strong> ${escapeHtml(text)}</p>` : '';

export const list = (items: readonly string[]): string =>
  items.length === 0 ? '' : `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;

/** Escaped items for `list`. */
export const plainList = (items: readonly string[]): string =>
  list(items.map((item) => escapeHtml(item)));

export const image = (src: string, alt: string): string =>
  `<p><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" style="max-width:100%"></p>`;

/** A link Foundry turns into a clickable document reference. */
export const uuidLink = (uuid: string, label: string): string =>
  `@UUID[${uuid}]{${label.replaceAll('}', ')').replaceAll(']', ')')}}`;
