import type { Campaign, Encounter, Foe } from '../../data.ts';
import { gaugeLine } from '../../dm/fight-gauge.ts';
import {
  foeKinds,
  keepOwnFight,
  MOST_FOES,
  ownEncounter,
  personKinds,
  type OwnFight,
} from '../../dm/own-fight.ts';
import type { Strength } from '../../fight/balance.ts';
import { h, raw, type Html } from '../../html.ts';
import { hush, picture, pressing, seal, sign, word } from '../kit.ts';
import { placeAt, type Desk } from './desk.ts';

/**
 * «Бой не по книге» (ADR 0121): where, with whom and how hard, in three lines of the fight's page.
 * It opens with the field nearest to where the heroes are.
 */
export type Brawl = Omit<OwnFight, 'key'>;
const HARD: readonly (readonly [Strength, string])[] = [
  ['light', 'стычка'],
  ['ordinary', 'обычный бой'],
  ['hard', 'тяжёлый бой'],
];

function draftOf(desk: Desk): Brawl {
  const { campaign, ui } = desk;
  if (ui.brawl) return ui.brawl;
  const place = placeAt(desk);
  const field =
    campaign.encounters.find((e) => e.location === place && e.map) ??
    campaign.encounters.find((e) => e.map) ??
    campaign.encounters[0];
  return { field: field?.key ?? '', strength: 'ordinary', foes: {} };
}
const crowd = (brawl: Brawl): number =>
  Object.values(brawl.foes).reduce((sum, count) => sum + count, 0);

/** A field is its place; two fields of one place go by their fights. */
function fieldName(campaign: Campaign, field: Encounter): string {
  const alone = campaign.encounters.filter((e) => e.location === field.location).length === 1;
  return (alone && campaign.places[field.location]?.name) || field.title;
}

/** One line a kind: the figure, its name (another one, if the table calls it so), how many. */
function crowdList(kinds: readonly Foe[], brawl: Brawl): Html {
  const many = crowd(brawl);
  return h`<ul class="brawlers">${kinds.map((foe) => {
    const n = brawl.foes[foe.key] ?? 0;
    const step = (by: number, sayWhat: string, off: boolean) =>
      h`<button type="button" class="step" data-k="${by > 0 ? 'more' : 'less'}" ${pressing({ act: 'g-brawl', data: { foe: foe.key, by } })} aria-label="${sayWhat}: ${foe.name}" ${off ? 'disabled' : ''}>${by > 0 ? '+' : '−'}</button>`;
    const named = n
      ? h`<input data-brawl-name="${foe.key}" maxlength="40" autocomplete="off" value="${brawl.names?.[foe.key] ?? ''}" placeholder="назвать иначе" aria-label="Назвать иначе: ${foe.name}" />`
      : '';
    return h`<li data-k="${foe.key}" class="${n ? 'on' : ''}">${foe.token ? picture(foe.token.src) : sign('swords')}<span>${foe.name}${named}</span>${step(-1, 'Меньше', n === 0)}<output>${n}</output>${step(1, 'Больше', many >= MOST_FOES)}</li>`;
  })}</ul>`;
}

export function brawlCard(desk: Desk): Html {
  const { campaign, look } = desk;
  if (!campaign.encounters.length) return raw('');
  const brawl = draftOf(desk);
  const many = crowd(brawl);
  const fight = many ? ownEncounter(campaign, { ...brawl, key: 'own-0~draft' }) : null;
  return h`<div class="brawl">
    <p class="soft">Герои полезли в драку, которой в книге нет. Выберите поле и противников, а числа книга посчитает под ваш отряд.</p>
    <h3>С кем</h3>${crowdList(foeKinds(campaign), brawl)}
    ${personKinds(campaign).length ? h`<details data-k="brawl-people"><summary>Кто-то из лиц истории</summary>${crowdList(personKinds(campaign), brawl)}</details>` : ''}
    <h3>Где</h3><ul class="plates fields">${campaign.encounters.map(
      (e) =>
        h`<li data-k="b-${e.key}"><button type="button" class="${e.key === brawl.field ? 'on' : ''}" aria-pressed="${String(e.key === brawl.field)}" ${pressing({ act: 'g-brawl', data: { field: e.key } })}>${picture(e.map?.thumb ?? e.map?.src ?? look.place(e.location))}<span>${fieldName(campaign, e)}</span></button></li>`,
    )}</ul>
    <h3>Насколько трудно</h3><p class="words">${HARD.map(([strength, name]) =>
      word({ act: 'g-brawl', data: { strength } }, name, strength === brawl.strength),
    )}</p>
    ${fight ? hush(gaugeLine(campaign, fight)) : ''}
  </div>`;
}

/** Lays the table's own fight out, at the foot of its page: from the first foe that was chosen on. */
export function brawlSeal(desk: Desk): Html {
  const many = crowd(draftOf(desk));
  return many
    ? seal({ act: 'g-brawl-begin' }, `Разложить свой бой: ${String(many)} против вас`, 'swords', {
        big: true,
        key: 'brawl',
      })
    : raw('');
}

/** Null when the press is not the brawl's; the key of the fight when it begins. */
export function pressBrawl(desk: Desk, act: string, data: DOMStringMap): string | true | null {
  if (act !== 'g-brawl' && act !== 'g-brawl-begin') return null;
  const { campaign, ui } = desk;
  const brawl = draftOf(desk);
  if (act === 'g-brawl-begin') {
    if (!crowd(brawl)) return true;
    ui.brawl = null;
    return keepOwnFight(campaign, brawl);
  }
  const { foe, field, strength } = data;
  const count = Math.max(0, (brawl.foes[foe ?? ''] ?? 0) + Number(data['by'] ?? 0));
  ui.brawl = {
    ...brawl,
    field: field ?? brawl.field,
    strength: HARD.find(([x]) => x === strength)?.[0] ?? brawl.strength,
    foes:
      foe && crowd(brawl) + Number(data['by']) <= MOST_FOES
        ? { ...brawl.foes, [foe]: count }
        : brawl.foes,
  };
  return true;
}

/** Another name for a kind, written into its line; true when the field was one of these. */
export function brawlNamed({ ui }: Desk, field: EventTarget | null): boolean {
  if (!(field instanceof HTMLInputElement) || !ui.brawl) return false;
  const key = field.dataset['brawlName'];
  if (!key) return false;
  const names = Object.fromEntries(
    Object.entries(ui.brawl.names ?? {}).filter(([kind]) => kind !== key),
  );
  const name = field.value.replace(/\s+/g, ' ').trim();
  ui.brawl = { ...ui.brawl, names: name ? { ...names, [key]: name } : names };
  return true;
}
