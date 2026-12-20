import type { Campaign, Step } from '../data.ts';
import { h, icon, raw, store, type Html } from '../html.ts';
import { castButton, dmText, restButton } from './cards.ts';
import { foundButton } from './path-ui.ts';
import { marksOf } from './path.ts';

/**
 * A scene as a script (owner 2026-12-06, ADR 0110): numbered steps in the order the DM plays them.
 * The read-aloud opens the list; each person comes in with how they look (read aloud), how they
 * speak and their first line; a talk says what they answer and what they keep back; the last step
 * says when the scene is over and what to read on the way to the next one.
 */
const LABEL: Record<Step['kind'] | 'aloud', string> = {
  aloud: 'Прочтите вслух',
  do: 'Сделайте',
  enter: 'Входит',
  talk: 'Разговор',
  clue: 'Находка',
  roll: 'Бросок',
  end: 'Конец сцены',
};

const ICON: Record<Step['kind'] | 'aloud', Parameters<typeof icon>[0]> = {
  aloud: 'sound',
  do: 'flag',
  enter: 'people',
  talk: 'people',
  clue: 'search',
  roll: 'dice',
  end: 'next',
};

/** Words said by a person of the story, set as speech; the «» come from the text itself. */
const speech = (line: string): Html => h`<p class="say">${line}</p>`;

/** Words for the table, the same frame as the page's read-aloud but smaller. */
const aloud = (text: string, title: string): Html =>
  h`<div class="aloud is-step"><span class="aloud-label">${icon('sound')}${title}</span>${dmText(text, [])}</div>`;

function who(campaign: Campaign, step: Step): Html {
  const name = step.name ?? campaign.people.find((p) => p.key === step.person)?.name ?? '';
  if (!name) return raw('');
  return step.person && campaign.people.some((p) => p.key === step.person)
    ? h`<button type="button" class="ref person" data-act="person" data-key="${step.person}">${name}</button>`
    : h`<b>${name}</b>`;
}

function personStep(campaign: Campaign, step: Step): Html {
  const card = campaign.people.find((p) => p.key === step.person);
  const voice = step.voice ?? card?.voice;
  return h`
    ${step.look ? aloud(step.look, 'Как выглядит — вслух') : ''}
    ${voice ? h`<p class="voice"><span class="hint-label">Голос</span>${voice}</p>` : ''}
    ${step.line ? speech(step.line) : ''}
    ${step.text ? dmText(step.text) : ''}
    ${
      step.topics?.length
        ? h`<p class="topics-label"><span class="hint-label">Если спросят</span></p><dl class="topics">${step.topics.map(
            (t) => h`<div><dt>${t.ask}</dt><dd>${speech(t.say)}</dd></div>`,
          )}</dl>`
        : ''
    }
    ${step.keep ? h`<p class="keep"><span class="hint-label">Не скажет</span>${step.keep}</p>` : ''}
    ${
      card && (card.want || card.knows?.length || card.reveal)
        ? h`<details class="other"><summary>Спросили о другом</summary>
      ${card.want ? h`<p><span class="hint-label">Чего хочет</span>${card.want}</p>` : ''}
      ${card.knows?.length ? h`<p class="topics-label"><span class="hint-label">Что знает</span></p><ul class="knows">${card.knows.map((k) => h`<li>${k}</li>`)}</ul>` : ''}
      ${card.boundary ? h`<p><span class="hint-label">Чего не сделает</span>${card.boundary}</p>` : ''}
      ${card.reveal ? h`<p class="keep"><span class="hint-label">Когда раскрыть</span>${card.reveal}</p>` : ''}
    </details>`
        : ''
    }`;
}

function clueStep(campaign: Campaign, step: Step): Html {
  const clue = step.clue ? campaign.clues.find((c) => c.key === step.clue) : undefined;
  const handout = step.handout ? campaign.handouts.find((x) => x.key === step.handout) : undefined;
  const found = clue ? marksOf(campaign).found.includes(clue.key) : false;
  return h`
    ${clue?.appearance ? aloud(clue.appearance, 'Когда осмотрят — вслух') : ''}
    ${clue?.statement ? h`<p class="meaning"><span class="hint-label">Что это значит</span>${clue.statement}</p>` : ''}
    ${step.text ? dmText(step.text) : ''}
    <div class="step-actions">
      ${clue ? h`<button type="button" class="tag${found ? ' is-found' : ''}" data-act="clue" data-key="${clue.key}">${found ? icon('check') : icon('search')}${clue.name}</button>` : ''}
      ${handout ? h`<span class="line-button is-static">${icon('scroll')}<span>${handout.title}</span>${castButton({ kind: 'handout', handout: handout.key }, '', 'is-small', handout.title)}</span>` : ''}
    </div>`;
}

/**
 * «Объявить отдых» under a step that offers one (playtest 2026-12-09, finding 16: the press stood
 * only on the evening's ending, three spreads from the scene that spoke of the rest).
 */
const RESTS = /(коротк\S*|продолжительн\S*|долг\S*)\s+отдых|кост\S*\s+хитов/i;
const restOffer = (text: string): Html =>
  RESTS.test(text) ? h`<div class="cast-row step-rest">${restButton()}</div>` : raw('');

function endStep(step: Step, next: string | undefined): Html {
  return h`
    ${step.bridge ? aloud(step.bridge, 'Переход — вслух') : ''}
    ${step.text ? h`${dmText(step.text)}${restOffer(step.text)}` : ''}
    ${next ? h`<button type="button" class="cast is-wide is-quiet step-next" data-act="step-next">${icon('next')}<span>Дальше: ${next}</span></button>` : ''}`;
}

function body(campaign: Campaign, step: Step, next: string | undefined): Html {
  switch (step.kind) {
    case 'enter':
    case 'talk':
      return personStep(campaign, step);
    case 'clue':
      return clueStep(campaign, step);
    case 'end':
      return endStep(step, next);
    default:
      return step.text ? h`${dmText(step.text)}${restOffer(step.text)}` : raw('');
  }
}

/** What one page's script draws with: its key for the played marks, where the last step leads. */
interface Frame {
  readonly page: string;
  readonly next: string | undefined;
  readonly endLabel: string;
  readonly done: readonly number[];
  readonly now: number;
  /** The scene's check as buttons under a «Бросок» step (playtest finding 9, `step-roll.ts`). */
  readonly roll: ((step: Step) => Html | '') | undefined;
}

function item(
  campaign: Campaign,
  n: number,
  kind: Step['kind'] | 'aloud',
  content: Html,
  frame: Frame,
  step?: Step,
): Html {
  const name = step && (kind === 'enter' || kind === 'talk') ? who(campaign, step) : raw('');
  const done = frame.done.includes(n);
  const marks = [
    `step is-${kind}`,
    done ? 'is-done' : '',
    n === frame.now ? 'is-now' : '',
    step?.optional ? 'is-optional' : '',
  ].filter(Boolean);
  return h`<li class="${marks.join(' ')}" data-n="${n}">
    <button type="button" class="step-n" data-act="step-done" data-page="${frame.page}" data-n="${n}" aria-pressed="${String(done)}" aria-label="Шаг ${n + 1}: ${done ? 'сыгран, вернуть' : 'отметить сыгранным'}">${done ? icon('check') : String(n + 1)}</button>
    <div class="step-head"><span class="step-kind">${icon(ICON[kind])}${kind === 'end' ? frame.endLabel : LABEL[kind]}</span>${name}${step?.kind === 'clue' && step.clue && campaign.clues.some((c) => c.key === step.clue) ? foundButton(campaign, step.clue) : ''}${step?.optional ? h`<span class="step-if">по ситуации</span>` : ''}</div>
    <div class="step-body">
      ${step?.when ? h`<p class="when">${step.when}</p>` : ''}
      ${content}${step ? body(campaign, step, frame.next) : ''}${step && frame.roll ? frame.roll(step) : ''}
    </div>
  </li>`;
}

const playedKey = (campaign: Campaign): string => `steps-played:${campaign.id}`;

const playedOf = (campaign: Campaign, page: string): number[] =>
  store.get<Record<string, number[]>>(playedKey(campaign), {})[page] ?? [];

/** The first step not yet played, once the table has played any: the step the DM is on. */
const nowOf = (done: readonly number[], count: number): number => {
  if (!done.length) return -1;
  for (let n = 0; n < count; n += 1) if (!done.includes(n)) return n;
  return -1;
};

/**
 * The script of a page: its read-aloud as the first step (when given), then its steps. A step's
 * number marks it played (offline book, owner 2026-12-06): played steps fold to their heading and
 * the first unplayed one is shown as the step the table is on.
 */
export function script(
  campaign: Campaign,
  page: string,
  steps: readonly Step[],
  opening: string | undefined,
  next: string | undefined,
  endLabel = LABEL.end,
  roll?: (step: Step) => Html | '',
): Html {
  const count = steps.length + (opening ? 1 : 0);
  const done = playedOf(campaign, page);
  const first = opening ? 1 : 0;
  const frame: Frame = { page, next, endLabel, done, now: nowOf(done, count), roll };
  return h`<ol class="script" data-page="${page}">
    ${opening ? item(campaign, 0, 'aloud', h`<div class="aloud is-step">${dmText(opening, [])}</div>`, frame) : ''}
    ${steps.map((step, i) => item(campaign, i + first, step.kind, raw(''), frame, step))}
  </ol>`;
}

/**
 * Whether a scene was played through (playtest finding 6, the evening's scene list): its last
 * step is ticked, or every step but the «по ситуации» ones.
 */
export function scenePlayed(
  campaign: Campaign,
  page: string,
  steps: readonly Step[],
  opening: string | undefined,
): boolean {
  if (!steps.length) return false;
  const done = playedOf(campaign, page);
  const first = opening ? 1 : 0;
  const end = steps.findIndex((step) => step.kind === 'end');
  if (end >= 0 && done.includes(end + first)) return true;
  return (
    (!opening || done.includes(0)) &&
    steps.every((step, i) => step.optional === true || done.includes(i + first))
  );
}

/**
 * A press on a step's number: the mark is kept with the table, and the list is redrawn in place,
 * so the page keeps its scroll. Answers whether the press was a step's.
 */
export function stepAction(campaign: Campaign, act: string, target: HTMLElement): boolean {
  if (act !== 'step-done') return false;
  const page = target.dataset['page'] ?? '';
  const n = Number(target.dataset['n']);
  const all = store.get<Record<string, number[]>>(playedKey(campaign), {});
  const list = all[page] ?? [];
  const on = !list.includes(n);
  store.set(playedKey(campaign), {
    ...all,
    [page]: on ? [...list, n].sort((a, b) => a - b) : list.filter((x) => x !== n),
  });
  const ol = target.closest<HTMLElement>('ol.script');
  if (!ol) return true;
  const items = [...ol.querySelectorAll<HTMLElement>(':scope > li.step')];
  const done = playedOf(campaign, page);
  const now = nowOf(done, items.length);
  for (const li of items) {
    const i = Number(li.dataset['n']);
    const played = done.includes(i);
    li.classList.toggle('is-done', played);
    li.classList.toggle('is-now', i === now);
    const button = li.querySelector<HTMLElement>('.step-n');
    if (!button) continue;
    button.setAttribute('aria-pressed', String(played));
    button.setAttribute(
      'aria-label',
      `Шаг ${i + 1}: ${played ? 'сыгран, вернуть' : 'отметить сыгранным'}`,
    );
    button.innerHTML = played ? icon('check').text : String(i + 1);
  }
  return true;
}

/** A script the table is in the middle of opens on the step it is on (ADR 0110). */
export function showStepNow(page: HTMLElement): void {
  const now = page.querySelector<HTMLElement>('.step.is-now');
  if (now) page.scrollTop = now.getBoundingClientRect().top - page.getBoundingClientRect().top - 12;
}
