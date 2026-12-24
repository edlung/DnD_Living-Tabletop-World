import { h, store, type Html } from '../html.ts';
import type { Campaign, Check } from '../data.ts';
import type { PublicRoll } from '../link.ts';
import { heardWay } from './heard-roll.ts';
import { optionName } from './evening-extras.ts';

// Private ledger. Only the random ID and the requested skill travel to a card.
export interface RequestLine {
  readonly id: string;
  readonly to: string | null;
  readonly option: NonNullable<Check['options']>[number];
  readonly page: number;
  readonly scene: string;
  readonly seen: readonly string[];
  readonly answered: readonly string[];
  /** What came, by hero: the list says it beside the name. */
  readonly totals?: Readonly<Record<string, number>>;
  readonly skipped?: readonly string[];
  readonly autoFailed?: readonly string[];
}
const key = (campaign: string) => `requests:${campaign}`;
export const requests = (campaign: string) => store.get<RequestLine[]>(key(campaign), []);
export function recordRequest(campaign: string, r: RequestLine): void {
  store.set(key(campaign), [r, ...requests(campaign)].slice(0, 64));
}
type Mark = 'seen' | 'answered' | 'skipped' | 'autoFailed';

function closed(r: RequestLine, hero: string): boolean {
  return r.answered.includes(hero) || !!r.skipped?.includes(hero) || !!r.autoFailed?.includes(hero);
}

// Repeated status reports must not overwrite an earlier response on this or another sheet.
export function applyMark(r: RequestLine, hero: string, field: Mark): RequestLine {
  const previous = r[field] ?? [];
  if ((r.to && r.to !== hero) || previous.includes(hero) || (field !== 'seen' && closed(r, hero)))
    return r;
  const check = r.option.check;
  if (
    field === 'autoFailed' &&
    (check.kind !== 'save' || (check.ability !== 'str' && check.ability !== 'dex'))
  )
    return r;
  return { ...r, [field]: [...previous, hero] };
}
export function markRequests(
  campaign: string,
  hero: string,
  ids: readonly string[],
  field: Mark,
  total?: number,
): void {
  if (!ids.length) return;
  const previous = requests(campaign);
  const next = previous.map((r) => {
    if (!ids.includes(r.id)) return r;
    const marked = applyMark(r, hero, field);
    return marked === r || total === undefined
      ? marked
      : { ...marked, totals: { ...marked.totals, [hero]: total } };
  });
  if (next.some((row, i) => row !== previous[i])) store.set(key(campaign), next);
}
export function matchesRequest(req: RequestLine, roll: PublicRoll): boolean {
  if (!roll.hero || (req.to && req.to !== roll.hero) || closed(req, roll.hero)) return false;
  return Boolean(heardWay(roll, { line: '', options: [{ ...req.option, dc: 1 }] }));
}
export function resolveRequest(lines: readonly RequestLine[], roll: PublicRoll) {
  const req = lines.find((x) => x.id === roll.askId);
  if (!req || !matchesRequest(req, roll)) return null;
  return { page: req.page, scene: req.scene, check: { line: '', options: [req.option] } };
}

export function responseWords(r: RequestLine, name: (hero: string) => string): string {
  const words: string[] = [];
  const show = (label: string, keys?: readonly string[]) => {
    if (keys?.length) words.push(`${label} — ${keys.map(name).join(', ')}`);
  };
  const came = (hero: string): string => {
    const total = r.totals?.[hero];
    return total === undefined ? name(hero) : `${name(hero)} ${String(total)}`;
  };
  if (r.answered.length) words.push(`Ответили — ${r.answered.map(came).join(', ')}`);
  show('Пропустили', r.skipped);
  show('Автоматический провал', r.autoFailed);
  show(
    'Ждём ответа',
    r.seen.filter((hero) => !closed(r, hero)),
  );
  return words.join(' · ') || 'Доставка не подтверждена';
}

export function requestList(campaign: Campaign): Html | '' {
  const lines = requests(campaign.id).slice(0, 8);
  if (!lines.length) return '';
  const name = (key: string) => campaign.heroes.find((x) => x.key === key)?.name ?? key;
  return h`<details class="request-list"><summary>Запросы бросков</summary>${lines.map(
    (r) => h`<p>
 <button type="button" class="paper-btn" data-act="go" data-to="${r.page}">${r.scene}</button>
 ${r.to ? name(r.to) : 'Все'} · ${optionName(r.option.check)}${r.option.dc ? h` · Сл ${r.option.dc}` : ''}
 <br>${responseWords(r, name)}</p>`,
  )}</details>`;
}
export function refreshRequests(dm: HTMLElement, campaign: Campaign): void {
  for (const box of dm.querySelectorAll<HTMLElement>('[data-requests]')) {
    const open = box.querySelector('details')?.open;
    const list = requestList(campaign);
    box.innerHTML = list ? list.text : '';
    const details = box.querySelector('details');
    if (details && open) details.open = true;
  }
}
