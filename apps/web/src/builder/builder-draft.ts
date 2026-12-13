import type { BackgroundOptions, CharacterChoices, CharacterOptionsResponse } from '@ltw/contracts';

export type Draft = Omit<CharacterChoices, 'classId' | 'speciesId' | 'backgroundId'> & {
  readonly classId: CharacterChoices['classId'] | null;
  readonly speciesId: string | null;
  readonly backgroundId: string | null;
};

export const EMPTY_DRAFT: Draft = {
  classId: null,
  speciesId: null,
  backgroundId: null,
  abilities: {
    method: 'standard-array',
    base: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
  },
  increases: { each: true },
  skills: [],
  moreSkills: [],
  expertise: [],
  tools: [],
  languages: [],
  equipment: { classOption: 'A', backgroundOption: 'A', picks: [] },
  invocations: [],
  weaponMasteries: [],
  cantrips: [],
  spells: [],
  spellbook: [],
};

export const choicesOf = (draft: Draft): CharacterChoices | null =>
  draft.classId === null || draft.speciesId === null || draft.backgroundId === null
    ? null
    : {
        ...draft,
        classId: draft.classId,
        speciesId: draft.speciesId,
        backgroundId: draft.backgroundId,
      };

/** A draft can have a later equipment slot filled first, or just one spell of a feat.
 * The preview accepts the completed part and reports the choices still needed. */
export function previewChoices(draft: Draft): CharacterChoices | null {
  const choices = choicesOf(draft);
  if (!choices) return null;
  const magic = choices.magicInitiate;
  const picks = choices.equipment.picks;
  const gap = picks.findIndex((item) => !item);
  return {
    ...choices,
    magicInitiate: magic?.spell && magic.cantrips.length === 2 ? magic : undefined,
    equipment: gap < 0 ? choices.equipment : { ...choices.equipment, picks: picks.slice(0, gap) },
  };
}

export function initiateList(
  background: Pick<BackgroundOptions, 'featId' | 'feat' | 'magicInitiateList'> | undefined,
) {
  if (background?.magicInitiateList) return background.magicInitiateList;
  // Older tables sent only the words printed on the SRD feat.
  const name = background?.feat.toLowerCase();
  if (!name || background?.featId !== 'magic-initiate') return undefined;
  return (
    [
      ['cleric', 'жрец'],
      ['druid', 'друид'],
      ['wizard', 'волшебник'],
    ] as const
  ).find(([en, ru]) => name.includes(`(${en})`) || name.includes(`(${ru})`))?.[0];
}
export function availableOriginFeat(
  feat: CharacterOptionsResponse['originFeats'][number],
  origin?: BackgroundOptions,
) {
  return feat.featId !== origin?.featId || (feat.repeatable && feat.featId !== 'magic-initiate');
}

/** Equipment picks are stored in class order, then background order. When one kit
 * changes size, carry the other kit's choices to their new positions. */
function keepEquipmentPicks(before: Draft, next: Draft, options: CharacterOptionsResponse) {
  const groups = (draft: Draft) => [
    options.classes
      .find((c) => c.classId === draft.classId)
      ?.equipment.find((kit) => kit.label === draft.equipment.classOption)?.picks ?? [],
    options.backgrounds
      .find((b) => b.backgroundId === draft.backgroundId)
      ?.equipment.find((kit) => kit.label === draft.equipment.backgroundOption)?.picks ?? [],
  ];
  const old = groups(before);
  let offset = 0;
  const picks = groups(next).flatMap((group, i) => {
    const previous = old[i] ?? [];
    const kept = group.map((pick, j) => {
      const item = before.equipment.picks[offset + j];
      return item &&
        previous[j]?.kind === pick.kind &&
        pick.from.some((entry) => entry.catalogId === item)
        ? item
        : '';
    });
    offset += previous.length;
    return kept;
  });
  while (picks.at(-1) === '') picks.pop();
  return picks;
}

/** When an earlier choice changes, keep compatible picks. Hidden picks must never fill
 * a quota or leave a character with a problem the player can no longer reach. */
export function reviseDraft(
  before: Draft,
  change: Partial<Draft>,
  options: CharacterOptionsResponse,
): Draft {
  let draft = { ...before, ...change };
  const classChanged = draft.classId !== before.classId;
  const speciesChanged = draft.speciesId !== before.speciesId;
  const backgroundChanged = draft.backgroundId !== before.backgroundId;
  if (
    classChanged ||
    backgroundChanged ||
    draft.equipment.classOption !== before.equipment.classOption ||
    draft.equipment.backgroundOption !== before.equipment.backgroundOption
  ) {
    draft = {
      ...draft,
      equipment: { ...draft.equipment, picks: keepEquipmentPicks(before, draft, options) },
    };
  }
  if (
    !classChanged &&
    !speciesChanged &&
    !backgroundChanged &&
    draft.originFeat === before.originFeat &&
    draft.skills === before.skills &&
    draft.moreSkills === before.moreSkills
  )
    return draft;
  const cls = options.classes.find((c) => c.classId === draft.classId);
  const origin = options.backgrounds.find((b) => b.backgroundId === draft.backgroundId);
  const species = options.species.find((s) => s.speciesId === draft.speciesId);
  const selectedFeat = options.originFeats.find((feat) => feat.featId === draft.originFeat);
  const originFeat =
    species?.originFeat && selectedFeat && availableOriginFeat(selectedFeat, origin)
      ? selectedFeat.featId
      : undefined;
  const skilled = [originFeat, origin?.featId].filter((f) => f === 'skilled').length * 3;
  const fixed = origin?.skills ?? [];
  const skills = draft.skills
    .filter((s) => cls?.skills.from.includes(s) && !fixed.includes(s))
    .slice(0, cls?.skills.choose ?? 0);
  const racial = species?.skillChoice;
  const remaining = draft.moreSkills.filter((s) => !fixed.includes(s) && !skills.includes(s));
  const fromSpecies = remaining
    .filter((s) => racial?.from.includes(s))
    .slice(0, racial?.count ?? 0);
  const moreSkills = [
    ...fromSpecies,
    ...remaining.filter((s) => !fromSpecies.includes(s)).slice(0, skilled),
  ];
  const proficient = [...fixed, ...skills, ...moreSkills];
  const toolPools = [cls?.tools.pick, origin?.tools.pick];
  const magic = draft.magicInitiate;
  const fixedList = initiateList(origin);
  return {
    ...draft,
    originFeat,
    skills,
    moreSkills,
    expertise:
      draft.classId === 'rogue' ? draft.expertise.filter((s) => proficient.includes(s)) : [],
    tools: draft.tools.filter((id) =>
      toolPools.some((pool) => pool?.from.some((tool) => tool.catalogId === id)),
    ),
    languages:
      classChanged && draft.classId !== 'rogue'
        ? draft.languages
            ?.filter((id) => options.languages.some((l) => l.languageId === id && !l.rare))
            .slice(0, 2)
        : draft.languages,
    magicInitiate:
      [origin?.featId, originFeat].includes('magic-initiate') &&
      (!fixedList || fixedList === magic?.list)
        ? magic
        : undefined,
  };
}
