import { h, raw, type Html } from '../html.ts';
import { art, type Look as BookLook } from './look.ts';
import { cx } from './view.ts';

/** The pieces every screen of the grimoire is made of: seals, red ink, ringed words, faces. */
const mask = (name: string): Html =>
  raw(`style="-webkit-mask-image:url('${art(name)}');mask-image:url('${art(name)}')"`);

/** A small engraved sign, in the colour of the words beside it. */
export const sign = (name: string, extra = ''): Html =>
  h`<i class="${cx('gl', extra)}" aria-hidden="true" ${mask(`gl-${name}`)}></i>`;

/** An ornament of the book: a thorn line, a tail-piece, the hand that turns a page. */
export const ornament = (name: string, extra = ''): Html =>
  h`<i class="${cx('orn', `o-${name}`, extra)}" aria-hidden="true" ${mask(`o-${name}`)}></i>`;

export const picture = (src: string | null | undefined, extra = '', alt = ''): Html =>
  src
    ? h`<img decoding="sync" class="${extra}" src="${src}" alt="${alt}" draggable="false" />`
    : raw('');

export const face = (src: string | null, extra = ''): Html =>
  h`<span class="${cx('face', !src?.includes('/grimoire/') && 'of-pack', extra)}">${picture(src)}</span>`;

/** A portrait in the campaign's carved frame. */
export const arched = (look: BookLook, src: string | null): Html => {
  const [l, t, r, b] = look.arch().map((x) => x * 100) as [number, number, number, number];
  return h`<figure class="arched">${src ? h`<img decoding="sync" src="${src}" alt="" style="left:${(l - 1).toFixed(1)}%;top:${(t - 1).toFixed(1)}%;width:${(r - l + 2).toFixed(1)}%;height:${(b - t + 2).toFixed(1)}%" />` : ''}${picture(look.piece('arch'), 'frame')}</figure>`;
};

export interface Press {
  /** What the press does: `data-act`, and its further data. */
  readonly act: string;
  readonly data?: Readonly<Record<string, string | number>>;
}
/** The address of a press, for a button of another shape than the kit's. */
export const pressing = (p: Press): Html =>
  raw(
    [
      h`data-act="${p.act}"`,
      ...Object.entries(p.data ?? {}).map(([name, value]) =>
        name === 'view' ? h`data-view="${value}"` : h`${raw(`data-${name}`)}="${value}"`,
      ),
    ]
      .map((x) => x.text)
      .join(' '),
  );
const keyed = (p: Press, key?: string): string =>
  key ?? [p.act, ...Object.values(p.data ?? {})].join(':').slice(0, 90);

export interface Look {
  readonly on?: boolean;
  readonly off?: boolean;
  readonly big?: boolean;
  readonly extra?: string;
  readonly key?: string;
}

/** A wax seal with its word: the master's great deeds. */
export const seal = (p: Press, word: string, wax: string, o: Look = {}): Html =>
  h`<button type="button" class="${cx('seal', o.on && 'on', o.big && 'big', o.extra)}" data-k="seal-${keyed(p, o.key)}" ${pressing(p)} ${o.off ? 'disabled' : ''} ${o.on === undefined ? '' : raw(`aria-pressed="${String(o.on)}"`)}><img decoding="sync" src="${art(`seal-${wax}`)}" alt="" draggable="false" /><span>${word}</span></button>`;

/** A line of red ink that can be pressed: every smaller deed. */
export const ink = (p: Press, words: string, o: Look & { readonly mark?: string } = {}): Html =>
  h`<button type="button" class="${cx('ink', o.extra)}" data-k="ink-${keyed(p, o.key)}" ${pressing(p)} ${o.off ? 'disabled' : ''}>${o.mark ? sign(o.mark) : ''}<span>${words}</span></button>`;

/** A word that is ringed with the pen when it is chosen. */
export const word = (p: Press, words: string | Html, on: boolean, key?: string): Html =>
  h`<button type="button" class="${cx('word', on && 'on')}" data-k="w-${keyed(p, key)}" ${pressing(p)} aria-pressed="${String(on)}">${words}</button>`;

/** What only the master may know, set apart from what the table hears. */
export const hush = (inside: Html): Html => h`<aside class="hush">${inside}</aside>`;

/** The head of a right page. */
export const pageHead = (title: string, under = '', over = ''): Html =>
  h`<header class="tool">${over ? h`<p>${over}</p>` : ''}<h2>${title}</h2>${under ? h`<p>${under}</p>` : ''}</header>`;
