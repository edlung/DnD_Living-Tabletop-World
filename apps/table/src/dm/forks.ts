import type { Campaign, RouteStep } from '../data.ts';
import { h, raw, type Html } from '../html.ts';
import { evening } from '../words.ts';
import { dmText } from './cards.ts';

/**
 * The turns a book wrote beside its main road (offline Stage 1520): what follows a refusal, a
 * table that put the clues together early, a fight lost, and the decision the story leads to. Every
 * library book carries them (`routes` of its pack); before this stage the book showed none. Each
 * stands where the DM needs it — the refusal on the first evening's opening, the early discovery
 * and the decision on their evening's ending, the lost fight beside «Начать бой» — closed until
 * asked for. The words are the campaign's own; only the labels are the client's.
 */
const step = (campaign: Campaign, next: RouteStep | undefined): Html => {
  if (!next?.choice) return raw('');
  const place = next.location ? campaign.places[next.location]?.name : undefined;
  return h`<p><b>Следующий шаг стола.</b> ${next.choice}${place ? h` <span class="muted">(${place})</span>` : ''}</p>`;
};

const fork = (kind: string, title: string, body: Html): Html =>
  h`<details class="dm-note fork" data-fork="${kind}"><summary>${title}</summary>${body}</details>`;

/** On the first evening's opening: the table says no to the whole affair. */
export function refusalFork(campaign: Campaign, chapter: number): Html {
  const refusal = campaign.routes?.refusal;
  if (!refusal || chapter !== campaign.chapters[0]?.number) return raw('');
  return fork(
    'refusal',
    'Если герои откажутся от дела',
    h`<p><b>Выбор стола.</b> ${refusal.choice}</p>
      <p><b>Чем обернётся.</b> ${refusal.ending}</p>${step(campaign, refusal.followup)}`,
  );
}

/** On the ending of the evening the book names: the table put the clues together by itself. */
export function discoveryFork(campaign: Campaign, chapter: number): Html {
  const found = campaign.routes?.discovery;
  if (!found || (found.chapter ?? 0) !== chapter) return raw('');
  const clues = (found.clues ?? [])
    .map((key) => campaign.clues.find((clue) => clue.key === key)?.name)
    .filter((name): name is string => Boolean(name));
  return fork(
    'discovery',
    'Если стол сам сложит улики',
    h`<p><b>Ход стола.</b> ${found.choice}</p>
      ${clues.length ? h`<p><b>Улики.</b> ${clues.join(' · ')}</p>` : ''}
      ${found.inference ? h`<p><b>Вывод.</b> ${found.inference}</p>` : ''}
      <p><b>Чем обернётся.</b> ${found.ending}</p>${step(campaign, found.followup)}`,
  );
}

/** On the last evening's ending: the decision the book's main road comes to. */
export function decisionFork(campaign: Campaign, chapter: number): Html {
  const decision = campaign.routes?.decision;
  if (!decision || chapter !== campaign.chapters.at(-1)?.number) return raw('');
  return h`<section class="fork-decision" data-fork="decision"><h3>Решение, к которому ведёт книга</h3>${dmText(decision)}</section>`;
}

/** Beside a fight: what the book says if the heroes lose it. Only the fight the book wrote it for. */
export function defeatFork(campaign: Campaign, encounter: string): Html {
  const defeat = campaign.routes?.defeat;
  if (!defeat || defeat.encounter !== encounter) return raw('');
  return fork(
    'defeat',
    'Если герои проиграют этот бой',
    h`<p><b>Цена.</b> ${defeat.cost}</p>
      <p><b>Что дальше.</b> ${defeat.ending}</p>${step(campaign, defeat.followup)}`,
  );
}

/** The turns' texts for the book's search: each with the evening it stands on. */
export function forkTexts(campaign: Campaign): {
  readonly title: string;
  readonly text: string;
  readonly chapter: number;
  readonly ending: boolean;
}[] {
  const routes = campaign.routes;
  if (!routes) return [];
  const first = campaign.chapters[0]?.number ?? 1;
  const last = campaign.chapters.at(-1)?.number ?? first;
  const out: { title: string; text: string; chapter: number; ending: boolean }[] = [];
  const join = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(' ');
  if (routes.refusal)
    out.push({
      title: `${evening(first)}: если герои откажутся`,
      text: join(routes.refusal.choice, routes.refusal.ending, routes.refusal.followup?.choice),
      chapter: first,
      ending: false,
    });
  if (routes.discovery?.chapter)
    out.push({
      title: `${evening(routes.discovery.chapter)}: если стол сам сложит улики`,
      text: join(
        routes.discovery.choice,
        routes.discovery.inference,
        routes.discovery.ending,
        routes.discovery.followup?.choice,
      ),
      chapter: routes.discovery.chapter,
      ending: true,
    });
  if (routes.defeat?.chapter)
    out.push({
      title: `${evening(routes.defeat.chapter)}: если герои проиграют бой`,
      text: join(routes.defeat.cost, routes.defeat.ending, routes.defeat.followup?.choice),
      chapter: routes.defeat.chapter,
      ending: false,
    });
  if (routes.decision)
    out.push({
      title: `${evening(last)}: решение, к которому ведёт книга`,
      text: routes.decision,
      chapter: last,
      ending: true,
    });
  return out;
}
