import { figureName } from '../../short-names.ts';
import {
  bring,
  companyOf,
  fresh,
  pastTables,
  type Company,
  type PastTable,
} from '../../dm/veterans.ts';
import { booksHere, meetFaces } from '../../faces.ts';
import { hasMagic } from '../../hero-class.ts';
import { h, raw, store, type Html } from '../../html.ts';
import { MOST_AT_TABLE } from '../../own-heroes.ts';
import { openBook } from '../../packs/library.ts';
import { baseLevel, partySizes } from '../../party.ts';
import { worthGp } from '../../player/purse.ts';
import { classLine } from '../../player/subclass.ts';
import { evening, plural } from '../../words.ts';
import { face, pageHead, pressing, seal } from '../kit.ts';
import { lookOf } from '../look.ts';
import { cx } from '../view.ts';
import { keepTab, openAnew, type Desk } from './desk.ts';
import type { Spread } from './leaves.ts';

/**
 * «Из прошлой истории» (ADR 0122): the tables this device led, and who of them comes to this one. The
 * other book is opened only when its table is chosen; the page is drawn again when it is here.
 */
const GOING = 'meta:going';
/** Heroes on their way: the table they left, until they sit down somewhere. */
export const goingFrom = (): string | null => {
  const kept = store.get<unknown>(GOING, null);
  return typeof kept === 'string' ? kept : null;
};
export function setGoing(from: string | null): void {
  if (from) store.set(GOING, from);
  else store.drop(GOING);
}

export const pastHere = (campaign: string): boolean => pastTables(campaign, booksHere()).length > 0;

interface Open {
  readonly to: string;
  readonly from: string;
  company: Company | null;
  failed: boolean;
  /** Who stays behind. */
  readonly out: Set<string>;
}
let open: Open | null = null;

function choose(to: string, table: PastTable): Open {
  const next: Open = { ...{ to, from: table.id, company: null, failed: false }, out: new Set() };
  open = next;
  void companyOf(table)
    .then((company) => {
      next.company = company;
      // Whoever was away at the end is asked for, not brought along by themselves.
      const last = new Set(company.campaign.heroes.map((hero) => hero.key));
      for (const { hero } of company.heroes) if (!last.has(hero.key)) next.out.add(hero.key);
    })
    .catch(() => {
      next.failed = true;
    })
    .then(() => {
      document.querySelector('.grimoire')?.dispatchEvent(new Event('ltw-redraw'));
    });
  return next;
}

/** The table that lies open on the page: the one chosen, that of the heroes on their way, the last. */
function openAt(to: string, tables: readonly PastTable[]): Open | null {
  if (open?.to === to && tables.some((x) => x.id === open?.from)) return open;
  const table = tables.find((x) => x.id === goingFrom()) ?? tables[0];
  return table ? choose(to, table) : null;
}

const coming = ({ company, out }: Open): Company['heroes'] =>
  (company?.heroes ?? []).filter(({ hero }) => !out.has(hero.key));

/** What one of them brings, in a line. */
function brings({ state }: Company['heroes'][number]): string {
  const gold = Math.round(worthGp({ hp: 1, slots: [], ...state }));
  const things = state.found?.length ?? 0;
  const lasting = state.lasting ?? [];
  return [
    gold ? `≈ ${String(gold)} зм` : '',
    things ? `${String(things)} ${plural(things, 'вещь', 'вещи', 'вещей')}` : '',
    ...lasting.slice(0, 2).map((one) => `«${one.title}»`),
    lasting.length > 2 ? `и ещё ${String(lasting.length - 2)}` : '',
  ]
    .filter(Boolean)
    .join(', ');
}

function who(desk: Desk, at: Open): Html {
  const { company } = at;
  if (at.failed) return h`<p>Книга, из которой идут герои, сейчас не открывается: нужна сеть.</p>`;
  if (!company) return h`<p class="soft" role="status">Книга открывает прошлую историю…</p>`;
  const { campaign } = desk;
  const look = lookOf(company.campaign);
  const people = coming(at);
  const base = baseLevel(campaign);
  const magic = hasMagic(campaign);
  const lost = magic ? [] : people.filter(({ hero }) => hero.spells.length);
  const least = Math.min(...partySizes(campaign));
  const lifts = company.level > base && fresh(campaign);
  return h`<ul class="facesl past-who">${company.heroes.map((one) => {
    const { hero } = one;
    const on = !at.out.has(hero.key);
    return h`<li data-k="${hero.key}"><button type="button" class="${cx(on && 'on')}" ${pressing({ act: 'g-past-who', data: { key: hero.key } })} aria-pressed="${String(on)}">${face(look.face(hero.key))}<span><b>${hero.name}</b>${classLine(hero.sheet).replace(' · ', '. ')}${brings(one) ? h`<br />${brings(one)}` : ''}</span><strong>${on ? 'идёт' : 'остаётся'}</strong></button></li>`;
  })}</ul>
  <div class="do1">${seal({ act: 'g-past-bring' }, people.length ? 'Позвать за этот стол' : 'Выберите, кто пойдёт', 'candle', { big: true, off: !people.length, key: 'bring' })}</div>
  ${lifts ? h`<p><b>Придут на ${company.level}-м уровне.</b> Книга начинает с ${base}-го, поэтому поднимется вместе с ними: и бои, и новые уровни станут выше.</p>` : fresh(campaign) ? '' : h`<p>История уже идёт: герои встанут на уровень этого стола.</p>`}
  ${lost.length ? h`<p>В этой книге нет магии. Без заклинаний останутся: ${lost.map(({ hero }) => figureName(hero.name)).join(', ')}.</p>` : ''}
  <p class="soft">Кошелёк, вещи и записи придут с ними, а прошлая история останется как была.${people.length && people.length < least ? ` Книга написана на ${String(least)} и больше: недостающие места займут её герои.` : ''}</p>`;
}

const day = (at: number): string =>
  new Date(at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

export function past(desk: Desk): Spread {
  const tables = pastTables(desk.campaign.id, booksHere());
  const at = openAt(desk.campaign.id, tables);
  if (!at)
    return {
      left: h`<div class="card" data-k="past-l">${pageHead('Из прошлой истории')}<p class="soft">Здесь появятся герои других книг, как только на этом устройстве сыграют хоть один вечер.</p></div>`,
      right: raw(''),
    };
  const table = tables.find((x) => x.id === at.from);
  return {
    left: h`<div class="card" data-k="past-l">${pageHead('Из прошлой истории', 'Герои, с которыми вы уже играли, могут прийти и в эту книгу.')}<ol class="toc past-tables">${tables.map(
      (x) =>
        h`<li data-k="${x.id}" class="${cx(x.id === at.from && 'on')}"><button type="button" ${pressing({ act: 'g-past', data: { from: x.id } })} aria-pressed="${String(x.id === at.from)}"><span>${x.title}</span><em>${[x.group, x.evenings === 1 ? evening(1) : `${String(x.evenings)} ${plural(x.evenings, 'вечер', 'вечера', 'вечеров')}`, day(x.last)].filter(Boolean).join(', ')}</em></button></li>`,
    )}</ol></div>`,
    right: h`<div class="card" data-k="past-r-${at.from}">${pageHead('Кто пойдёт', table?.title ?? '')}<div class="how">${who(desk, at)}</div></div>`,
  };
}

/** The presses of the page: true when it is to be drawn again, null for another's press. */
export function pressPast(
  desk: Desk,
  act: string,
  data: DOMStringMap,
  say: (text: string) => void,
): boolean | null {
  const { campaign, ui } = desk;
  switch (act) {
    case 'g-go-on':
      setGoing(campaign.id);
      location.hash = 'start';
      return false;
    case 'g-past': {
      const table = pastTables(campaign.id, booksHere()).find((x) => x.id === data['from']);
      if (table) choose(campaign.id, table);
      ui.side = 'r';
      return true;
    }
    case 'g-past-who': {
      const key = data['key'] ?? '';
      if (!open) return true;
      if (open.out.has(key)) open.out.delete(key);
      else open.out.add(key);
      return true;
    }
    case 'g-past-bring': {
      const at = open;
      const company = at?.company;
      if (!at || !company) return false;
      const people = coming(at).slice(0, MOST_AT_TABLE);
      void openBook(campaign.id).then(async (book) => {
        await meetFaces(people.map(({ own }) => own.face)).catch(() => undefined);
        const [first] = bring(
          book,
          company,
          people.map(({ hero }) => hero.key),
        );
        open = null;
        setGoing(null);
        Object.assign(ui, { tab: 'gather', hero: first ?? null, side: 'l' });
        keepTab(campaign.id, 'gather', first ?? null);
        openAnew(
          `За столом теперь: ${people.map(({ hero }) => figureName(hero.name)).join(', ')}.`,
        );
      });
      say(`Герои из книги «${company.table.title}» идут к столу.`);
      return false;
    }
    default:
      return null;
  }
}
