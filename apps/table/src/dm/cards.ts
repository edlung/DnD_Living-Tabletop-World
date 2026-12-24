import type { Page } from '../data.ts';
import { esc, h, icon, raw, type Html } from '../html.ts';
import type { TvView } from '../link.ts';

/** Pieces every page of the DM's book uses: the cast button, the read-aloud box, links in text. */
/**
 * «На стол». `what` names the thing for a screen reader — «На стол: Письмо Руны» — where a page has
 * many such buttons or the button is an icon alone (playtest 2026-12-09, finding 28).
 */
export function castButton(view: TvView, label = 'На стол', extra = '', what = ''): Html {
  const name = what ? `${label || 'На стол'}: ${what}` : label ? '' : 'Положить на стол';
  return h`<button type="button" class="cast ${extra}" data-act="cast" data-view="${JSON.stringify(view)}" title="Положить на стол" ${name ? raw(h`aria-label="${name}"`.text) : ''}>${icon('cast')}<span>${label}</span></button>`;
}

// No lookbehind anywhere in this file (offline Stage 1620): Safari before 16.4 refuses to load a
// script that has one, and the whole table with it. The character before a match is taken into
// the match and written back.
const SENTENCE_END = /([.!?…»])\s+(?=[«А-ЯЁA-Z0-9—])/gu;
const BREAK = '\u0000';

/** Long DM text as paragraphs of a few sentences (the source keeps each scene as one block). */
function chunks(text: string): string[] {
  const lines = text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const out: string[] = [];
  for (const line of lines) {
    if (line.length < 420) {
      out.push(line);
      continue;
    }
    let current = '';
    for (const sentence of line.replace(SENTENCE_END, `$1${BREAK}`).split(BREAK)) {
      if (current && current.length + sentence.length > 380) {
        out.push(current);
        current = sentence;
      } else {
        current = current ? `${current} ${sentence}` : sentence;
      }
    }
    if (current) out.push(current);
  }
  return out;
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The DM's text, readable aloud at a glance: lines in «…» set as speech, difficulties marked,
 * dice written in the text are buttons that roll them, people named in the page open their card.
 */
export function dmText(text: string, people: Page['people'] = []): Html {
  const words = people
    .flatMap((p) => p.words.map((word) => ({ word, key: p.person })))
    .filter((w) => w.word.length > 2)
    .sort((a, b) => b.word.length - a.word.length);
  const nameRe = words.length
    ? new RegExp(
        `(^|[^а-яёА-ЯЁ])(${words.map((w) => escapeRegExp(esc(w.word))).join('|')})(?![а-яё])`,
        'gu',
      )
    : null;
  const keyOf = new Map(words.map((w) => [esc(w.word), w.key]));
  const html = chunks(text)
    .map((paragraph) => {
      let out = esc(paragraph);
      out = out.replace(/«([^«»]{2,500})»/g, '<span class="line">«$1»</span>');
      out = out.replace(
        /(^|[^а-яёА-ЯЁ\w])(Сл|СЛ|КД)\s?(\d{1,2})(?!\d)/gu,
        '$1<b class="dc">$2&nbsp;$3</b>',
      );
      out = out.replace(
        /(^|[^\w.])(\d{0,2})([dк])(4|6|8|10|12|20|100)(?:\s?([+−-])\s?(\d{1,2}))?(?![\wа-я])/gu,
        (
          all: string,
          before: string,
          count: string,
          _d: string,
          sides: string,
          sign?: string,
          plus?: string,
        ) => {
          const formula = `${count || '1'}к${sides}${sign && plus ? `${sign === '+' ? '+' : '-'}${plus}` : ''}`;
          return `${before}<button type="button" class="ref roll" data-act="roll" data-formula="${formula}" data-label="${formula}" title="Бросить себе">${all.slice(before.length)}</button>`;
        },
      );
      if (nameRe) {
        out = out.replace(nameRe, (_all: string, before: string, name: string) => {
          const key = keyOf.get(name);
          return key
            ? `${before}<button type="button" class="ref person" data-act="person" data-key="${esc(key)}">${name}</button>`
            : `${before}${name}`;
        });
      }
      return `<p>${out}</p>`;
    })
    .join('');
  return raw(html);
}
