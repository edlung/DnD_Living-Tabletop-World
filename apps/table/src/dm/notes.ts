import type { Campaign } from '../data.ts';
import { h, icon, paragraphs } from '../html.ts';
import { castButton } from './cards.ts';
import type { SpreadView } from './leaves.ts';
import { rulesSpread } from './rules-page.ts';
import { foundButton } from './path-ui.ts';

/**
 * How a clue is found, in words: the library's clues name a method (`inspect` for all 804 of them in
 * 2026-12), which the book says in Russian; a sentence the campaign wrote stays as written, and a
 * method the book does not know is not shown in English (offline Stage 1420).
 */
const METHODS: Readonly<Record<string, string>> = {
  inspect: 'Осмотреть место.',
  talk: 'Расспросить людей.',
  search: 'Обыскать место.',
};
function discovery(value: string | undefined): string {
  if (!value) return '';
  if (/^[a-z-]+$/.test(value)) return METHODS[value] ?? '';
  return value;
}

/** Clues and handouts; the reference at the back (rumours, people and places at hand, rules). */
export function cluesSpread(campaign: Campaign): SpreadView {
  return {
    head: 'Улики и раздатки',
    left: h`<span class="eyebrow">Улики</span><h2 class="page-title">Что можно найти</h2>
      <div class="clues">${campaign.clues.map(
        (clue) => h`<article class="clue" id="clue-${clue.key}">
          <h4>${clue.name}${clue.place ? h` <span class="muted">· ${campaign.places[clue.place]?.name ?? ''}</span>` : ''}</h4>
          ${foundButton(campaign, clue.key)}
          ${clue.appearance ? h`<p><b>Что видно.</b> ${clue.appearance}</p>` : ''}
          ${clue.statement ? h`<p><b>Что это значит.</b> ${clue.statement}</p>` : ''}
          ${discovery(clue.discovery) ? h`<p><b>Как найти.</b> ${discovery(clue.discovery)}</p>` : ''}
          ${clue.fallback ? h`<p class="fail"><b>Если не нашли.</b> ${clue.fallback}</p>` : ''}
        </article>`,
      )}</div>`,
    right: h`<span class="eyebrow">Раздатки</span><h2 class="page-title">Что дать в руки</h2>
      <div class="handouts">${campaign.handouts.map(
        (
          x,
        ) => h`<details class="handout"><summary>${icon('scroll')}<span>${x.title}</span>${castButton({ kind: 'handout', handout: x.key }, 'На ТВ', 'is-small', x.title)}</summary>
          <div class="handout-text">${paragraphs(x.text)}</div></details>`,
      )}</div>`,
  };
}

export function referenceSpread(campaign: Campaign, rules = false): SpreadView {
  if (rules) return rulesSpread(campaign.noDeathSaves === true, Boolean(campaign.growth));
  const pocket = campaign.pocket ?? {};
  return {
    head: 'Справочник',
    left: h`<span class="eyebrow">Справочник</span><h2 class="page-title">Слухи</h2>
      <p class="muted">Что говорят люди. Правда ли это — знаете только вы.</p>
      <button type="button" class="cast is-wide is-quiet" data-act="rumour">${icon('dice')}<span>Случайный слух</span></button>
      <ol class="rumours">${(pocket.rumours ?? []).map(
        (r, index) =>
          h`<li data-rumour="${index}"><p>${r.text}</p><p class="muted"><b class="truth truth-${r.truth}">${r.truth === 'true' ? 'Правда' : r.truth === 'false' ? 'Ложь' : 'Отчасти'}</b> ${r.note ?? ''}</p></li>`,
      )}</ol>`,
    right: h`<span class="eyebrow">Под рукой</span><h2 class="page-title">Люди и места без сцены</h2>
      <div class="pocket">${(pocket.people ?? []).map(
        (p) =>
          h`<article><h4>${p.name}</h4>${p.look ? h`<p>${p.look}</p>` : ''}${p.line ? h`<p class="line">${p.line}</p>` : ''}${p.knows ? h`<p class="muted">${p.knows}</p>` : ''}</article>`,
      )}</div>
      <div class="pocket">${(pocket.places ?? []).map((p) => h`<article><h4>${p.name}</h4><p>${p.text}</p></article>`)}</div>
      <section class="rules"><h3>Правила под рукой</h3>
        <dl class="facts compact">
          <div class="fact"><dt>Проверка</dt><dd>к20 + модификатор ≥ сложности. Лёгкая 10, средняя 15, трудная 20.</dd></div>
          <div class="fact"><dt>Преимущество</dt><dd>Два к20, берётся больший; помеха — меньший. Вместе гасят друг друга.</dd></div>
          <div class="fact"><dt>Ход в бою</dt><dd>Перемещение, действие, бонусное действие если есть, одна реакция за раунд.</dd></div>
          <div class="fact"><dt>0 хитов</dt><dd>${campaign.noDeathSaves ? 'Герой без сознания; в этой книге спасброски от смерти не бросают — после боя встаёт с 1 хитом.' : 'Герой падает; спасброски от смерти: к20, 10+ успех, три успеха — стабилен.'}</dd></div>
        </dl>
        <p class="muted small">Подробнее — на следующем развороте: «Как вести игру».</p>
      </section>`,
  };
}

/** «Случайный слух»: one of the reference's rumours, picked and brought into view. */
export function pickRumour(dm: HTMLElement): void {
  const items = dm.querySelectorAll<HTMLElement>('[data-rumour]');
  const pick = items[Math.floor(Math.random() * items.length)];
  for (const item of items) item.classList.remove('is-picked');
  pick?.classList.add('is-picked');
  pick?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
