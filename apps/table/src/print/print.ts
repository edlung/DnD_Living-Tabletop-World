import type { Campaign } from '../data.ts';
import { h, icon, must, store } from '../html.ts';
import { evening, plural } from '../words.ts';
import { chronicleEvenings, chroniclePage } from './chronicle.ts';
import { dmMemo, handoutPages, handoutsOf } from './dm-memo.ts';
import { heroSheet } from './hero-sheet.ts';
import { pathSheet } from './path-sheet.ts';

/**
 * Printing to paper (offline Stage 1430, ADR 0087): `#print-<book>` lays the chosen pages out as
 * A4 sheets — the heroes' sheets at the table's level and party, their paths, the handouts, the DM's memo — with
 * a bar to choose them and «Печать» (the browser's own print, or «Сохранить как PDF»). The bar
 * never reaches the paper. The choice stays on the device.
 */
interface Choice {
  readonly heroes: boolean;
  /** A hero's path beside the hero's sheet (ADR 0114). */
  readonly paths: boolean;
  readonly handouts: boolean;
  readonly memo: boolean;
  /** The table's evenings from the journal (offline Stage 1610). */
  readonly chronicle: boolean;
  /** The memo and the handouts of one evening alone; null, of the whole book. */
  readonly evening: number | null;
  /** Heroes left out of the print, by key. */
  readonly skip: readonly string[];
}

const PARTS = ['heroes', 'paths', 'memo', 'handouts', 'chronicle'] as const;
type Part = (typeof PARTS)[number];
const isPart = (part: string | undefined): part is Part => PARTS.some((one) => one === part);

const DEFAULT: Choice = {
  heroes: true,
  paths: true,
  handouts: false,
  memo: true,
  chronicle: false,
  evening: null,
  skip: [],
};

/** The evening the table plays next: where its ribbon lies, else the first. */
function comingEvening(campaign: Campaign): number | null {
  if (campaign.chapters.length < 2) return null;
  const [kind, n] = store.get<string>(`ribbonkey:${campaign.id}`, '').split(':');
  const at = ['chapter', 'scene', 'ending'].includes(kind ?? '') ? Number(n) : 1;
  return campaign.chapters.some((x) => x.number === at) ? at : null;
}

const onceKey = (campaign: string): string => `print-once:${campaign}`;
/** «Напечатать хронику»: the next printing opens with this part alone. */
export function printOnly(campaign: string, part: Part): void {
  store.set(onceKey(campaign), part);
}

export function mountPrint(host: HTMLElement, campaign: Campaign): () => void {
  const key = `print:${campaign.id}`;
  const kept: Choice = {
    ...DEFAULT,
    ...store.get<Partial<Choice>>(key, {}),
    evening: comingEvening(campaign),
  };
  // A link that names one thing opens with that thing alone; what was chosen before stays kept.
  const only = store.get<string | null>(onceKey(campaign.id), null);
  store.drop(onceKey(campaign.id));
  let choice: Choice = isPart(only ?? undefined)
    ? { ...kept, ...Object.fromEntries(PARTS.map((part) => [part, part === only])) }
    : kept;
  const played = chronicleEvenings(campaign);
  host.innerHTML = h`<div class="print-screen">
    <div class="print-bar" role="region" aria-label="Что напечатать">
      <a class="print-back" href="#dm-${campaign.id}">${icon('left')}<span>К книге</span></a>
      <h1>Печать <small>${campaign.title}</small></h1>
      <fieldset class="print-pick"><legend>Что напечатать</legend>
        <label><input type="checkbox" data-part="heroes" /><span>Листы героев</span></label>
        ${campaign.growth ? h`<label><input type="checkbox" data-part="paths" /><span>Пути героев</span></label>` : ''}
        <label><input type="checkbox" data-part="memo" /><span>Памятка мастера</span></label>
        <label><input type="checkbox" data-part="handouts" ${campaign.handouts.length ? '' : 'disabled'} /><span data-handouts>Раздатки</span></label>
        <label><input type="checkbox" data-part="chronicle" ${played ? '' : 'disabled'} /><span>Хроника (${played ? `встреч: ${String(played)}` : 'ещё не играли'})</span></label>
      </fieldset>
      ${
        campaign.chapters.length > 1
          ? h`<label class="print-evening"><span>Памятка и раздатки</span><select data-evening><option value="">на всю книгу</option>${campaign.chapters.map((x) => h`<option value="${x.number}">${evening(x.number).toLowerCase()}: ${x.title}</option>`)}</select></label>`
          : ''
      }
      <fieldset class="print-pick print-heroes"><legend>Герои</legend>
        ${campaign.heroes.map((hero) => h`<label><input type="checkbox" data-hero="${hero.key}" /><span>${hero.name}</span></label>`)}
      </fieldset>
      <p class="print-hint">Бумага A4, книжная. В окне печати можно выбрать «Сохранить как PDF». Код на листе героя открывает его карточку на телефоне.</p>
      <div class="print-foot"><p class="print-count" role="status"></p>
      <button type="button" class="print-go">${icon('scroll')}<span>Печать</span></button></div>
    </div>
    <div class="print-pages"></div>
  </div>`.text;
  const pages = must<HTMLElement>(host, '.print-pages');
  const count = must<HTMLElement>(host, '.print-count');
  const go = must<HTMLButtonElement>(host, '.print-go');
  const paint = () => {
    for (const input of host.querySelectorAll<HTMLInputElement>('[data-part]')) {
      const part = input.dataset['part'];
      input.checked = isPart(part) && choice[part] && !input.disabled;
    }
    for (const input of host.querySelectorAll<HTMLInputElement>('[data-hero]')) {
      input.checked = !choice.skip.includes(input.dataset['hero'] ?? '');
      input.disabled = !choice.heroes && !(choice.paths && campaign.growth);
    }
    const letters = handoutsOf(campaign, choice.evening).length;
    must<HTMLElement>(host, '[data-handouts]').textContent = `Раздатки (${String(letters)})`;
    const which = host.querySelector<HTMLSelectElement>('[data-evening]');
    if (which) {
      which.value = choice.evening === null ? '' : String(choice.evening);
      which.disabled = !choice.memo && !choice.handouts;
    }
    const picked = campaign.heroes.filter((x) => !choice.skip.includes(x.key));
    const heroes = choice.heroes ? picked : [];
    // A hero of the table's own has no path in the book (ADR 0122).
    const paths = choice.paths ? picked.filter((x) => campaign.growth?.heroes[x.key]) : [];
    const handouts = choice.handouts ? letters : 0;
    const chronicle = choice.chronicle && played > 0;
    pages.innerHTML =
      h`${picked.map((hero) => h`${choice.heroes ? heroSheet(campaign, hero) : ''}${paths.includes(hero) ? pathSheet(campaign, hero) : ''}`)}${choice.memo ? dmMemo(campaign, choice.evening) : ''}${choice.handouts ? handoutPages(campaign, choice.evening) : ''}${chronicle ? chroniclePage(campaign) : ''}`.text;
    const parts = [
      heroes.length
        ? `${String(heroes.length)} ${plural(heroes.length, 'лист героя', 'листа героев', 'листов героев')}`
        : '',
      paths.length
        ? `${String(paths.length)} ${plural(paths.length, 'путь героя', 'пути героев', 'путей героев')}`
        : '',
      choice.memo
        ? `памятка мастера${choice.evening === null || campaign.chapters.length < 2 ? '' : ` на ${evening(choice.evening).toLowerCase()}`}`
        : '',
      handouts ? `${String(handouts)} ${plural(handouts, 'раздатка', 'раздатки', 'раздаток')}` : '',
      chronicle ? 'хроника' : '',
    ].filter(Boolean);
    count.textContent = parts.length ? `К печати: ${parts.join(', ')}.` : 'Ничего не выбрано.';
    go.disabled = parts.length === 0;
  };
  const onChange = (event: Event) => {
    if (event.target instanceof HTMLSelectElement) {
      choice = { ...choice, evening: event.target.value ? Number(event.target.value) : null };
      paint();
      return;
    }
    const input = event.target as HTMLInputElement;
    const part = input.dataset['part'];
    const hero = input.dataset['hero'];
    if (isPart(part)) choice = { ...choice, [part]: input.checked };
    if (hero)
      choice = {
        ...choice,
        skip: input.checked ? choice.skip.filter((k) => k !== hero) : [...choice.skip, hero],
      };
    store.set(key, choice);
    paint();
  };
  const onPrint = () => {
    window.print();
  };
  host.addEventListener('change', onChange);
  go.addEventListener('click', onPrint);
  document.title = `Печать · ${campaign.title}`;
  paint();
  return () => {
    host.removeEventListener('change', onChange);
    go.removeEventListener('click', onPrint);
  };
}
