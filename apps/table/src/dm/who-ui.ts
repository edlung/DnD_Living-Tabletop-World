import type { Campaign } from '../data.ts';
import { h, raw, type Html } from '../html.ts';
import { canToggle, partySizes } from '../party.ts';
import { CLASSES } from '../words.ts';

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
    <p class="muted who-hint">Отметьте героев, за которых сядут игроки: от ${least} до ${most}. Чтобы заменить героя, сначала добавьте нового, потом уберите прежнего. Бои книга считает по числу игроков.</p>
  </dd></div>`;
}
