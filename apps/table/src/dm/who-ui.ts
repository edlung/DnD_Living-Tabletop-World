import type { Campaign } from '../data.ts';
import { h, raw, type Html } from '../html.ts';
import { canToggle, partySizes } from '../party.ts';
import { CLASSES } from '../words.ts';

/**
 * How many sit at the table: the party sizes the book is written for. A book that can be played by
 * one (ADR 0115) has parties of one and two for that player — alone, or with the DM's companion
 * beside them, never «two players» — and its larger parties for a table of as many.
 */
export function howMany(campaign: Campaign): Html {
  const sizes = partySizes(campaign);
  const choice = (
    of: readonly number[],
    label: string,
    group: string,
    word: (n: number) => string,
  ) =>
    h`<div class="fact"><dt>${label}</dt><dd class="party-sizes" role="group" aria-label="${group}">${of.map(
      (n) =>
        h`<button type="button" data-act="party" data-size="${n}" aria-pressed="${String(n === campaign.heroes.length)}">${word(n)}</button>`,
    )}</dd></div>`;
  if (campaign.solo) {
    const at = campaign.heroes.length;
    const forOne = sizes.filter((n) => n <= 2);
    const tables = sizes.filter((n) => n > 2);
    // «Один» keeps the companion the table already chose; from a larger table it starts with one.
    const one = at <= 2 ? at : Math.max(...forOne);
    return h`${
      tables.length
        ? choice([one, ...tables], 'Игроков', 'Сколько игроков за столом', (n) =>
            n <= 2 ? 'Один' : n === 3 ? 'Трое' : String(n),
          )
        : h`<div class="fact"><dt>Игроков</dt><dd>Один игрок и мастер</dd></div>`
    }
      ${at <= 2 && forOne.length > 1 ? choice(forOne, 'Спутник', 'Идёт ли с героем спутник', (n) => (n > 1 ? 'Идёт рядом' : 'Без спутника')) : ''}`;
  }
  if (sizes.length > 1) return choice(sizes, 'Игроков', 'Сколько игроков за столом', String);
  const written = campaign.brief['partySize'];
  return typeof written === 'number' || typeof written === 'string'
    ? h`<div class="fact"><dt>Игроков</dt><dd>${String(written)}</dd></div>`
    : raw('');
}

const soloHint = (at: number): string =>
  at > 2
    ? 'Каждый игрок ведёт своего героя. Бои книга считает по числу героев.'
    : 'Игрок ведёт одного героя; если отмечены двое, второго ведёт мастер: это спутник. Чтобы заменить героя, сначала добавьте нового, потом уберите прежнего. Бои книга пересчитает сама.';

/**
 * «Кто играет» on the DM's title page (offline Stage 1630, ADR 0101): every hero the book has,
 * the ones at the table pressed. A press takes a hero in or out while the number of players stays
 * one the book is written for; the fights follow the number. Drawn only where there is a choice.
 */
export function whoPlays(campaign: Campaign): Html {
  const roster = campaign.roster ?? [];
  const sizes = partySizes(campaign);
  const least = Math.min(...sizes);
  const most = Math.max(...sizes);
  if (!sizes.length || roster.length <= least) return raw('');
  const playing = new Set(campaign.heroes.map((hero) => hero.key));
  return h`<div class="fact who-plays"><dt>Кто играет</dt><dd>
    <div class="who-list" role="group" aria-label="Кто играет">${roster.map((hero) => {
      const face = hero.mini?.src ?? hero.img?.thumb ?? hero.img?.src;
      return h`<button type="button" class="who-hero" data-act="party" data-key="${hero.key}" aria-pressed="${String(playing.has(hero.key))}" ${canToggle(campaign, hero.key) ? '' : 'disabled'}>
        ${face ? h`<img src="${face}" alt="" loading="lazy" />` : ''}<span><b>${hero.name}</b><small>${CLASSES[hero.sheet.classes[0]?.classId ?? ''] ?? ''}</small></span></button>`;
    })}</div>
    <p class="muted who-hint">${campaign.solo ? soloHint(campaign.heroes.length) : h`Отметьте героев, за которых сядут игроки: от ${least} до ${most}. Чтобы заменить героя, сначала добавьте нового, потом уберите прежнего. Бои книга считает по числу игроков.`}</p>
  </dd></div>`;
}
