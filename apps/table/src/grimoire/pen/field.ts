import { h, type Html } from '../../html.ts';
import { LONG, SHORT } from '../../story/types.ts';
import { cx } from '../view.ts';

/**
 * A place on the page the pen writes into. It is the page's own letters and no box: what is said aloud is
 * large and stands in the red frame, what is the master's is small, as it will be read.
 */
interface Words {
  readonly label: string;
  readonly empty: string;
  readonly extra?: string;
  /** The words over it, when they are to be seen. */
  readonly seen?: string;
  readonly rows?: number;
}
/** A name: one line that wraps where the page is narrow; Enter goes on to the next field. */
export const line = (address: string, text: string, o: Words): Html =>
  area(address, text, o, SHORT);
export function area(address: string, text: string, o: Words, most = LONG): Html {
  return h`<label class="${cx('wr-field', o.extra)}" data-k="f-${address}"><span class="${o.seen ? 'wr-name' : 'sr'}">${o.seen ?? o.label}</span><textarea data-own data-pen="${address}" rows="${o.rows ?? 1}" maxlength="${most}" placeholder="${o.empty}" ${most === SHORT ? 'data-one' : ''} ${o.seen ? h`aria-label="${o.label}"` : ''}>${text}</textarea></label>`;
}
