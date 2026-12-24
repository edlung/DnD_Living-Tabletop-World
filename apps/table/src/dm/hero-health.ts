import type { Campaign, Hero } from '../data.ts';
import type { DeathSaves } from '../fight/rules.ts';
import { h, store, type Html } from '../html.ts';
import { acBonus } from '../player/purse.ts';
import type { HeroCopy } from '../remote/kept.ts';

/**
 * A hero's hit points as the book has them, in a fight and out of it (found 2026-12-24: the wounds of
 * a hero without a phone were kept for the next fight but shown nowhere, and those a phone had told
 * were forgotten by a fight begun without it). The master's own number comes first — it is there only
 * while the master leads the hero — then what the phone said last, then a whole hero.
 */
export interface Copy {
  readonly level: number;
  readonly at: number;
  readonly state: HeroCopy;
  /** Written by the book for a hero of the table's own (ADR 0122), before any phone told of them. */
  readonly by?: 'book';
}
/** What the master keeps for a hero with no phone. */
export interface ByMaster {
  readonly hp: number;
  readonly max: number;
  readonly temp: number;
  readonly saves?: DeathSaves;
  readonly manual?: boolean;
}
export interface Health {
  readonly hp: number;
  readonly max: number;
  readonly temp: number;
  readonly saves?: DeathSaves;
  readonly by: 'master' | 'phone' | 'nobody';
}

export const copyKey = (campaign: string, hero: string): string => `herocopy:${campaign}:${hero}`;
export const copyOf = (campaign: string, hero: string): Copy | null =>
  store.get<Copy | null>(copyKey(campaign, hero), null);

const masterKey = (campaign: Pick<Campaign, 'id'>): string => `herohp:${campaign.id}`;
export const byMaster = (campaign: Pick<Campaign, 'id'>): Readonly<Record<string, ByMaster>> =>
  store.get<Record<string, ByMaster>>(masterKey(campaign), {});
export function keepByMaster(
  campaign: Pick<Campaign, 'id'>,
  all: Readonly<Record<string, ByMaster>>,
): void {
  store.set(masterKey(campaign), all);
}

/** Hit points kept against an older maximum: a new level adds what it gave, a fallen hero stays down. */
const grown = (hp: number, was: number, max: number): number =>
  hp === 0 ? 0 : Math.max(1, Math.min(max, hp + max - was));

export function healthOf(campaign: Pick<Campaign, 'id'>, hero: Hero): Health {
  const max = hero.sheet.hitPoints.max;
  const mine = byMaster(campaign)[hero.key];
  if (mine)
    return {
      ...{ hp: grown(mine.hp, mine.max, max), max, temp: mine.temp, by: 'master' },
      ...(mine.saves ? { saves: mine.saves } : {}),
    };
  const copy = copyOf(campaign.id, hero.key);
  const told = copy?.state;
  if (!told || copy.by === 'book') return { hp: max, max, temp: 0, by: 'nobody' };
  return {
    ...{ hp: grown(told.hp, told.max ?? max, max), max, temp: told.temp ?? 0, by: 'phone' },
    ...(told.saves ? { saves: told.saves } : {}),
  };
}

/** The armour class with what the player wrote down as worn. */
export const armourOf = (campaign: Pick<Campaign, 'id'>, hero: Hero): number =>
  hero.sheet.armorClass + acBonus(copyOf(campaign.id, hero.key)?.state ?? {});

/** Wounds and healing outside a fight, for a hero whose player holds no phone. */
export function mendHero(campaign: Pick<Campaign, 'id'>, hero: Hero, by: number): Health {
  const now = healthOf(campaign, hero);
  const fromTemp = by < 0 ? Math.min(now.temp, -by) : 0;
  const hp = Math.max(0, Math.min(now.max, now.hp + by + fromTemp));
  const next: ByMaster = { hp, max: now.max, temp: now.temp - fromTemp, manual: true };
  keepByMaster(campaign, { ...byMaster(campaign), [hero.key]: next });
  return healthOf(campaign, hero);
}

/** «19 / 24» for the lists of the book. */
export function hitPointsCell(campaign: Campaign, hero: Hero): Html {
  const { hp, max, by } = healthOf(campaign, hero);
  return by === 'nobody'
    ? h`<span data-hp-of="${hero.key}"><b>${max}</b>хиты</span>`
    : h`<span class="hero-hp" data-hp-of="${hero.key}"><b>${hp}<small> / ${max}</small></b>хиты</span>`;
}
