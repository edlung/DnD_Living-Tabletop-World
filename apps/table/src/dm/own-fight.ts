import type { Campaign, Encounter, Foe } from '../data.ts';
import { balanced, STRENGTHS, type HeroLike, type Stats, type Strength } from '../fight/balance.ts';
import { kindName, oneByOne, stationed } from '../fight/stations.ts';
import { store } from '../html.ts';
import { chosenLevel } from '../party.ts';
import { gridOf } from './fight-lineup.ts';

/**
 * A fight the book did not foresee (ADR 0121): the master takes a field of the book, some of its
 * creatures and how hard it should be; the numbers are counted for the heroes at the table as the
 * book's own are (`fight/balance.ts`). What it is made of is kept on the master's device. Its key
 * names its field, so a TV and a phone, which know only the pack, still draw the right board.
 */
export interface OwnFight {
  readonly key: string;
  readonly field: string;
  readonly strength: Strength;
  /** How many of each creature, by its key in the book. */
  readonly foes: Readonly<Record<string, number>>;
  /** What the table calls them: «Головорез» with a guard's figure. */
  readonly names?: Readonly<Record<string, string>>;
}
export const MOST_FOES = 8;

const KEY = /^own-[a-z0-9]+~(.+)$/;

export const isOwnFight = (key: string): boolean => KEY.test(key);
/** The fight in the chronicle's words. */
export const fightName = ({ key, title }: Pick<Encounter, 'key' | 'title'>): string =>
  isOwnFight(key) ? title : `Бой «${title}»`;
const storeKey = (campaign: Campaign): string => `ownfights:${campaign.id}`;
const kept = (campaign: Campaign): readonly OwnFight[] =>
  store.get<OwnFight[]>(storeKey(campaign), []);

/** Every creature the book has numbers for, once each. */
export function bookFoes(campaign: Campaign): Foe[] {
  const seen = new Map<string, Foe>();
  for (const e of campaign.encounters)
    for (const foe of Object.values(e.foes)) if (!seen.has(foe.key)) seen.set(foe.key, foe);
  return [...seen.values()];
}

/** Keeps the fight and answers its key. */
export function keepOwnFight(campaign: Campaign, made: Omit<OwnFight, 'key'>): string {
  const list = kept(campaign);
  // Never the key of a fight put away before: its field may be the same, its crowd is not.
  let n = Date.now();
  while (list.some((x) => x.key.startsWith(`own-${n.toString(36)}~`))) n += 1;
  const key = `own-${n.toString(36)}~${made.field}`;
  store.set(storeKey(campaign), [...list, { ...made, key }]);
  return key;
}
export function forgetOwnFight(campaign: Campaign, key: string): void {
  store.set(
    storeKey(campaign),
    kept(campaign).filter((x) => x.key !== key),
  );
}

/** The kinds of creatures to choose from: «Водонос 1», «Водонос 2» of a fight are one kind. */
export function foeKinds(campaign: Campaign): Foe[] {
  const seen = new Map<string, Foe>();
  for (const foe of bookFoes(campaign)) {
    const name = kindName(foe.name);
    if (!seen.has(name)) seen.set(name, { ...foe, name });
  }
  return [...seen.values()];
}

/** A plain fighter: the count gives the numbers their size, this gives them their shape. */
const PLAIN: Foe['statBlock'] = {
  ...{
    armorClass: 12,
    hitPoints: { max: 20 },
    speedFt: 30,
    initiativeBonus: 1,
    attacksPerAction: 1,
  },
  abilities: { str: 12, dex: 12, con: 12, int: 10, wis: 10, cha: 10 },
  savingThrows: { str: 1, dex: 1, con: 1, int: 0, wis: 0, cha: 0 },
  attacks: [
    {
      ...{ name: 'Удар', bonus: 3, reachFt: 5 },
      damage: { count: 1, sides: 8, bonus: 1, type: 'bludgeoning' },
    },
  ],
};

/** The people of the story as fighters: a talk that ended in a brawl. */
export function personKinds(campaign: Campaign): Foe[] {
  return campaign.people.flatMap((person) => {
    const token = person.mini ?? person.img;
    return token
      ? [
          {
            key: `person:${person.key}`,
            name: person.name,
            description: '',
            statBlock: PLAIN,
            token,
          },
        ]
      : [];
  });
}

/** The creatures one by one, under the names the table gave them. */
const crowd = (campaign: Campaign, { foes, names }: Pick<OwnFight, 'foes' | 'names'>): Foe[] =>
  oneByOne(
    [...foeKinds(campaign), ...personKinds(campaign)].map((kind) => ({
      ...{ ...kind, name: names?.[kind.key] ?? kind.name },
      count: foes[kind.key] ?? 0,
    })),
  );

/**
 * The figure of whoever stands on a board, by the key the book tells the phones: a creature of any
 * fight, the second of its kind («…#2»), a person of the story who came to blows.
 */
export function figureOf(campaign: Campaign, key: string): string | null {
  const [kind = ''] = key.split('#');
  return (
    [...bookFoes(campaign), ...personKinds(campaign)].find((foe) => foe.key === kind)?.token?.src ??
    null
  );
}

export function ownEncounter(campaign: Campaign, made: OwnFight): Encounter | null {
  const field = campaign.encounters.find((e) => e.key === made.field);
  if (!field) return null;
  const foes = crowd(campaign, made);
  const { kind, ...target } = STRENGTHS[made.strength];
  const counted = balanced(
    campaign.heroes as unknown as HeroLike[],
    chosenLevel(campaign),
    Object.fromEntries(foes.map((foe) => [foe.key, foe.statBlock as unknown as Stats])),
    kind,
    target,
  );
  const heroes = field.combatants.filter((c) => c.side === 'party');
  const seated = stationed(
    foes,
    field.combatants.filter((c) => c.side === 'hostile').map((c) => c.position),
    heroes.map((c) => c.position),
    gridOf(field),
  );
  return {
    ...field,
    key: made.key,
    title: 'Бой не по книге',
    trigger: '',
    combatants: [...heroes, ...seated],
    foes: Object.fromEntries(
      foes.map((foe) => [
        foe.key,
        {
          ...foe,
          statBlock: (counted.foes[foe.key] ?? foe.statBlock) as unknown as Foe['statBlock'],
        },
      ]),
    ),
    gauge: counted.gauge,
  };
}

const made = new WeakMap<Campaign, Map<string, Encounter>>();

/** A fight by its key: the book's, or one of the table's own. */
export function fightOf(campaign: Campaign, key: string | null | undefined): Encounter | null {
  if (!key) return null;
  const written = campaign.encounters.find((e) => e.key === key);
  if (written) return written;
  const field = KEY.exec(key)?.[1];
  if (field === undefined) return null;
  const known = made.get(campaign)?.get(key);
  if (known) return known;
  const own = kept(campaign).find((x) => x.key === key);
  // Another device knows the pack only: the field is enough to lay the board.
  const fight = ownEncounter(campaign, own ?? { key, field, strength: 'ordinary', foes: {} });
  if (fight && own) {
    const list = made.get(campaign) ?? new Map<string, Encounter>();
    made.set(campaign, list.set(key, fight));
  }
  return fight;
}

/** The book's fights and the table's own, in that order. */
export function allFights(campaign: Campaign): readonly Encounter[] {
  return [
    ...campaign.encounters,
    ...kept(campaign).flatMap((own) => fightOf(campaign, own.key) ?? []),
  ];
}
