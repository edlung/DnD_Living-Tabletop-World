import type { CharacterSheet, StatBlock } from '@ltw/contracts';

import type { CreatureGroup, ExportItem, ExportPerson } from './content.ts';
import type { FoundryContext, FoundryDocument } from './foundry-model.ts';
import { escapeHtml, field, heading, paragraphs, plainList } from './html.ts';
import {
  ABILITIES,
  CLASS_RU,
  SIZE_RU,
  SKILL_RU,
  WEAPON_RU,
  actionLinesRu,
  modifierOf,
  signed,
  statLinesRu,
} from './terms-ru.ts';

/**
 * Heroes, people and creatures as Foundry VTT actors of the dnd5e system, and the campaign's
 * items (docs/adr/0076-campaign-export.md §3). Only fields dnd5e has kept since its third version
 * are written: abilities, a flat AC, hit points, walking speed, size, challenge, skills; attacks
 * and save actions are features whose descriptions read as a printed stat block's lines.
 */
const TOKEN_SIZE: Readonly<Record<string, number>> = {
  tiny: 0.5,
  small: 1,
  medium: 1,
  large: 2,
  huge: 3,
  gargantuan: 4,
};

const CR: Readonly<Record<string, number>> = { '1/8': 0.125, '1/4': 0.25, '1/2': 0.5 };
const crOf = (rating: string) => CR[rating] ?? Number(rating);

export const tokenSize = (size: string | undefined): number => TOKEN_SIZE[size ?? 'medium'] ?? 1;

const abilities = (
  scores: Readonly<Record<string, number>>,
  proficient: (a: string) => boolean,
): Record<string, { value: number; proficient: 0 | 1 }> =>
  Object.fromEntries(
    ABILITIES.map((a): [string, { value: number; proficient: 0 | 1 }] => [
      a,
      { value: scores[a] ?? 10, proficient: proficient(a) ? 1 : 0 },
    ]),
  );

function feature(
  context: FoundryContext,
  owner: string,
  index: number,
  name: string,
  text: string,
  img: string,
): FoundryDocument {
  return {
    _id: context.id(`feature:${owner}:${String(index)}`),
    name,
    type: 'feat',
    img,
    system: {
      description: { value: `<p>${escapeHtml(text)}</p>` },
      type: { value: 'monster' },
    },
  };
}

function prototypeToken(
  name: string,
  figure: string | undefined,
  size: string | undefined,
  linked: boolean,
  disposition: -1 | 0 | 1,
) {
  const side = tokenSize(size);
  return {
    name,
    width: side,
    height: side,
    actorLink: linked,
    disposition,
    displayName: 20,
    displayBars: 20,
    bar1: { attribute: 'attributes.hp' },
    ...(figure ? { texture: { src: figure } } : {}),
  };
}

function statSystem(block: StatBlock, biography: string) {
  return {
    abilities: abilities(
      block.abilities,
      (a) =>
        (block.savingThrows as Readonly<Record<string, number>>)[a] !==
        modifierOf((block.abilities as Readonly<Record<string, number>>)[a] ?? 10),
    ),
    attributes: {
      ac: { calc: 'flat', flat: block.armorClass },
      hp: { value: block.hitPoints.max, max: block.hitPoints.max },
      movement: {
        walk: block.speedFt,
        ...(block.speeds?.fly ? { fly: block.speeds.fly } : {}),
        ...(block.speeds?.swim ? { swim: block.speeds.swim } : {}),
        ...(block.speeds?.climb ? { climb: block.speeds.climb } : {}),
        ...(block.speeds?.burrow ? { burrow: block.speeds.burrow } : {}),
        ...(block.speeds?.hover ? { hover: true } : {}),
        units: 'ft',
      },
    },
    details: {
      biography: { value: biography },
      ...(block.challenge ? { cr: crOf(block.challenge.rating) } : {}),
    },
    traits: { size: SIZE_RU[block.size ?? 'medium']?.dnd5e ?? 'med' },
  };
}

const statHtml = (block: StatBlock): string =>
  heading(3, 'Блок характеристик') +
  statLinesRu(block)
    .map((line) => field(line.name, line.text))
    .join('') +
  heading(3, 'Действия') +
  actionLinesRu(block)
    .map((line) => field(line.name, line.text))
    .join('');

const actions = (context: FoundryContext, owner: string, block: StatBlock): FoundryDocument[] =>
  actionLinesRu(block).map((line, i) =>
    feature(
      context,
      owner,
      i,
      line.name,
      line.text,
      i < block.attacks.length + 1 ? 'icons/svg/sword.svg' : 'icons/svg/explosion.svg',
    ),
  );

export function creatureActor(
  context: FoundryContext,
  group: CreatureGroup,
  folder: string,
): FoundryDocument {
  const img = group.image ? context.asset(group.image) : 'icons/svg/mystery-man.svg';
  const figure = group.figure ? context.asset(group.figure) : undefined;
  const block = group.statBlock;
  const biography = paragraphs(group.description) + (block ? statHtml(block) : '');
  return {
    _id: context.id(`actor:creature:${group.key}`),
    name: group.name,
    type: 'npc',
    img,
    folder,
    ...(block
      ? { system: statSystem(block, biography) }
      : { system: { details: { biography: { value: biography } } } }),
    items: block ? actions(context, `creature:${group.key}`, block) : [],
    prototypeToken: prototypeToken(group.name, figure, block?.size, false, -1),
  };
}

export function personActor(
  context: FoundryContext,
  person: ExportPerson,
  folder: string,
): FoundryDocument {
  const img = person.image ? context.asset(person.image) : 'icons/svg/mystery-man.svg';
  const figure = person.figure ? context.asset(person.figure) : undefined;
  const b = person.book;
  const biography = [
    paragraphs(person.description),
    b ? field('Чего хочет', b.want) : '',
    b ? field('Голос', b.voice) : '',
    person.statBlock ? statHtml(person.statBlock) : '',
  ].join('');
  return {
    _id: context.id(`actor:npc:${person.key}`),
    name: person.name,
    type: 'npc',
    img,
    folder,
    system: person.statBlock
      ? statSystem(person.statBlock, biography)
      : { details: { biography: { value: biography } } },
    items: person.statBlock ? actions(context, `npc:${person.key}`, person.statBlock) : [],
    prototypeToken: prototypeToken(person.name, figure, person.statBlock?.size, true, 0),
  };
}

function sheetHtml(sheet: CharacterSheet): string {
  const classes = sheet.classes
    .map(
      (c) =>
        `${CLASS_RU[c.classId] ?? c.classId} ${String(c.level)}${c.subclass ? ` (${c.subclass})` : ''}`,
    )
    .join(', ');
  const skills = [
    ...sheet.skills.proficient.map((s) => SKILL_RU[s]?.ru ?? s),
    ...sheet.skills.expertise.map((s) => `${SKILL_RU[s]?.ru ?? s} (компетентность)`),
  ];
  return [
    field('Класс и уровень', classes),
    field('КД', String(sheet.armorClass)),
    field('Хиты', String(sheet.hitPoints.max)),
    field('Скорость', `${String(sheet.speedFt)} фт.`),
    field(
      'Характеристики',
      ABILITIES.map(
        (a) =>
          `${a.toUpperCase()} ${String(sheet.abilities[a])} (${signed(modifierOf(sheet.abilities[a]))})`,
      ).join(', '),
    ),
    skills.length > 0 ? field('Навыки', skills.join(', ')) : '',
    sheet.weapons.length > 0
      ? field('Оружие', sheet.weapons.map((w) => WEAPON_RU[w] ?? w).join(', '))
      : '',
  ].join('');
}

export function heroActor(
  context: FoundryContext,
  hero: ExportPerson,
  folder: string,
  carried: readonly FoundryDocument[],
): FoundryDocument {
  const img = hero.image ? context.asset(hero.image) : 'icons/svg/mystery-man.svg';
  const figure = hero.figure ? context.asset(hero.figure) : undefined;
  const sheet = hero.sheet;
  const biography =
    paragraphs(hero.description) + (sheet ? heading(3, 'Лист героя') + sheetHtml(sheet) : '');
  const skills: Record<string, { value: number }> = {};
  for (const s of sheet?.skills.proficient ?? []) skills[SKILL_RU[s]?.dnd5e ?? s] = { value: 1 };
  for (const s of sheet?.skills.expertise ?? []) skills[SKILL_RU[s]?.dnd5e ?? s] = { value: 2 };
  return {
    _id: context.id(`actor:hero:${hero.key}`),
    name: hero.name,
    type: 'character',
    img,
    folder,
    system: sheet
      ? {
          abilities: abilities(sheet.abilities, (a) =>
            (sheet.savingThrows as readonly string[]).includes(a),
          ),
          attributes: {
            ac: { calc: 'flat', flat: sheet.armorClass },
            hp: { value: sheet.hitPoints.max, max: sheet.hitPoints.max },
            movement: { walk: sheet.speedFt, units: 'ft' },
          },
          skills,
          details: { biography: { value: biography } },
          traits: { size: SIZE_RU[sheet.size ?? 'medium']?.dnd5e ?? 'med' },
        }
      : { details: { biography: { value: biography } } },
    items: carried,
    prototypeToken: prototypeToken(hero.name, figure, sheet?.size, true, 1),
  };
}

/** A campaign item: in the Items directory, and a copy on the one who carries it. */
export function itemDocument(
  context: FoundryContext,
  item: ExportItem,
  key: string,
  folder: string | null,
): FoundryDocument {
  return {
    _id: context.id(key),
    name: item.name,
    type: 'loot',
    img: item.image ? context.asset(item.image) : 'icons/svg/item-bag.svg',
    ...(folder === null ? {} : { folder }),
    system: {
      description: { value: paragraphs(item.description) },
      quantity: item.quantity,
    },
  };
}

/** The list of a person's ready lines, for the Markdown pack and the journals alike. */
export const linesList = (person: ExportPerson): string =>
  plainList((person.book?.lines ?? []).map((l) => `${l.when}: ${l.say}`));
