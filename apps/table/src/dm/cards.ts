import type { Page, Person, Picture } from '../data.ts';
import { esc, h, icon, raw, type Html } from '../html.ts';
import type { TvView } from '../link.ts';

/** Pieces every page of the DM's book uses: the cast button, the read-aloud box, links in text. */
/**
 * «На ТВ». `what` names the thing for a screen reader — «На ТВ: Письмо Руны» — where a page has
 * many such buttons or the button is an icon alone (playtest 2026-12-09, finding 28).
 */
export function castButton(view: TvView, label = 'На ТВ', extra = '', what = ''): Html {
  const name = what ? `${label || 'На ТВ'}: ${what}` : label ? '' : 'Показать на телевизоре';
  return h`<button type="button" class="cast ${extra}" data-act="cast" data-view="${JSON.stringify(view)}" title="Показать на телевизоре" ${name ? raw(h`aria-label="${name}"`.text) : ''}>${icon('cast')}<span>${label}</span></button>`;
}

export function readAloud(text: string | undefined, title = 'Прочтите вслух'): Html {
  if (!text) return raw('');
  return h`<aside class="aloud"><span class="aloud-label">${icon('sound')}${title}</span>${dmText(text, [])}</aside>`;
}

/** A picture of the book with its cast button laid on it. */
export function plate(
  picture: Picture | null | undefined,
  view: TvView | null,
  caption: string,
  big = true,
): Html {
  if (!picture) return raw('');
  return h`<figure class="plate ${big ? 'is-big' : ''}">
    <img src="${big ? picture.src : (picture.thumb ?? picture.src)}" alt="" loading="lazy" decoding="async" />
    <figcaption><span>${caption}</span>${view ? castButton(view, 'На ТВ', '', caption) : ''}</figcaption>
  </figure>`;
}

export function chip(person: Person | undefined): Html {
  if (!person) return raw('');
  const face = person.img?.thumb ?? person.mini?.src;
  return h`<span class="chip">
    <button type="button" class="chip-open" data-act="person" data-key="${person.key}">
      ${face ? h`<img src="${face}" alt="" loading="lazy" />` : ''}<span>${person.name}</span>
    </button>
    ${castButton({ kind: 'portrait', person: person.key }, '', 'is-small', `портрет — ${person.name}`)}
  </span>`;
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

/** A person's card on the right page: what the DM needs to play them (their secret marked). */
export function personCard(person: Person, closable: boolean): Html {
  const row = (label: string, value: string | undefined, extra = '') =>
    value ? h`<div class="fact ${extra}"><dt>${label}</dt><dd>${value}</dd></div>` : raw('');
  return h`<article class="person-card">
    <header class="person-head">
      ${person.img ? h`<img class="person-face" src="${person.img.thumb ?? person.img.src}" alt="" />` : person.mini ? h`<img class="person-face is-mini" src="${person.mini.src}" alt="" />` : ''}
      <div><span class="eyebrow">Человек истории</span><h3>${person.name}</h3>
      <div class="person-casts">${castButton({ kind: 'portrait', person: person.key }, 'Портрет на ТВ')}</div></div>
      ${closable ? h`<button type="button" class="close" data-act="close-card" aria-label="Закрыть">${icon('close')}</button>` : ''}
    </header>
    <dl class="facts">
      ${row('Как выглядит', person.look ?? person.description)}
      ${row('Что о нём знают все', person.public)}
      ${row('Чего хочет', person.want)}
      ${row('Как говорит', person.voice, 'is-voice')}
      ${person.knows?.length ? h`<div class="fact"><dt>Что знает</dt><dd><ul>${person.knows.map((k) => h`<li>${k}</li>`)}</ul></dd></div>` : ''}
      ${row('Чего не сделает', person.boundary)}
      ${row('Тайна', person.secret, 'is-secret')}
      ${row('Когда раскрыть', person.reveal)}
    </dl>
  </article>`;
}

export const minutes = (n: number | undefined): string => (n ? `${String(n)} мин` : '');

/** «Объявить отдых», for the pages that speak of rest; the press is `hand-ui.ts`'s. */
export const restButton = (): Html =>
  h`<button type="button" class="cast is-wide is-quiet rest-all" data-act="rest-all">${icon('moon')}<span>Объявить отдых</span></button>`;
