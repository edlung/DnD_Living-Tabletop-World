import { dmText } from '../../dm/cards.ts';
import {
  checkWords,
  sendsToCard,
  type CheckCard,
  type CheckWords,
  type Tone,
} from '../../dm/check-line.ts';
import { h, raw, type Html } from '../../html.ts';
import { hush } from '../kit.ts';
import { leafAt, type Desk } from './desk.ts';
import { pageOf, type Item } from './script.ts';

/**
 * «Карточка проверки»: what a «Проверка» step leaves to its card («Провал — на карточке проверки»)
 * in the book's own words. The outcome's word stands out, so that the eye finds the failure while
 * the table waits. Only the master's page says it: neither the table nor a phone is told.
 */
const LABEL =
  /^<p>((?:При |Если )?(?:не )?(?:успе|удач|удал|вышло|получил|справил|неудач|неуспе|провал|промах)[а-яё]*)/i;

/** «Неудача — …», «При неудаче …»: under a «Неудача» in large letters the word is said already. */
const PLAIN =
  /^(?:(?:успех|удача|неудача|провал)\s?[—:]|при (?:успехе|удаче|неудаче|провале),?)\s+/i;
const underFate = (words: CheckWords): CheckWords => ({
  ...words,
  text: words.text.replace(PLAIN, '').replace(/^[а-яё]/, (letter) => letter.toUpperCase()),
});

const said = ({ tone, text }: CheckWords): Html =>
  h`<div class="${tone}">${raw(dmText(text).text.replace(LABEL, '<p><b>$1</b>'))}</div>`;

function cardOf(card: CheckCard, but: readonly Tone[]): Html {
  // What came stands under the throw already.
  const open = card.open.filter(({ tone }) => !but.includes(tone));
  if (!open.length && !card.more.length) return raw('');
  return h`<section class="check-words"><h3>Карточка проверки</h3>${open.map(said)}${
    card.more.length
      ? h`<details data-k="check-more"><summary>Остальное о проверке</summary>${card.more.map(said)}</details>`
      : ''
  }</section>`;
}

const wordsAt = (desk: Desk, step: Item['step']): CheckCard =>
  checkWords(pageOf(desk.campaign, leafAt(desk)), step);

/** The card's words alone, for a step whose text stands beside them already. */
export const cardWords = (desk: Desk, step: Item['step']): Html => cardOf(wordsAt(desk, step), []);

/** What the scene says of a check that failed. */
export const failure = (desk: Desk): Html => {
  const text = pageOf(desk.campaign, leafAt(desk))?.failForward;
  return text ? hush(h`<p><b>Если не вышло.</b> ${text}</p>`) : raw('');
};

/** The half that did not come: at hand, not in the eye of a master who tells what did. */
const otherwise = (inside: Html): Html =>
  inside.text.replace(/<[^>]*>|\s/g, '')
    ? h`<details data-k="otherwise"><summary>Если бы вышло иначе</summary>${inside}</details>`
    : raw('');

/** All the book says round a throw; once it is made (`came`), the half that came stands first. */
export function bookSays(
  desk: Desk,
  text: string,
  step: Item['step'],
  came: readonly Tone[] = [],
): Html {
  if (!text) return raw('');
  // The step's own words stand on the left page: here only where one page is seen at a time.
  const own = h`<div class="again">${dmText(text)}</div>`;
  const card = wordsAt(desk, step);
  const lost = failure(desk);
  const words = cardOf(card, came);
  if (!came.length) {
    // The card first: the step's own words stand on the left page too. A line that tells no failure
    // leaves it to what the scene does next.
    const told = card.open.some(({ tone }) => tone === 'lost');
    return told || !sendsToCard(step) ? h`${words}${own}${lost}` : h`${lost}${own}${words}`;
  }
  const half = card.open.filter(({ tone }) => came.includes(tone));
  const failed = came.includes('lost');
  return h`${
    half.length
      ? h`<section class="check-words came">${(came.length > 1 ? half : half.map(underFate)).map(said)}</section>`
      : ''
  }${failed ? lost : ''}${own}${came.length > 1 ? words : otherwise(h`${words}${failed ? '' : lost}`)}`;
}
