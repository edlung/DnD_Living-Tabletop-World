import { z } from 'zod';

import { bootstrapCampaignCommandSchema } from '../campaign/bootstrap.ts';
import { createCharacterCommandSchema } from '../rules/character-choices.ts';
import { rollCharacterAbilityCommandSchema } from '../rules/ability-rolls.ts';
import { setCampaignOptionsCommandSchema } from '../campaign/options.ts';

import {
  alignBattleMapCommandSchema,
  approveAssetCommandSchema,
  askPortraitCommandSchema,
  cancelAssetRequestCommandSchema,
  completeAssetJobCommandSchema,
  failAssetJobCommandSchema,
  requestAssetCommandSchema,
  retractAssetCommandSchema,
  startAssetJobCommandSchema,
} from '../assets/commands.ts';
import { languageSchema } from '../language/language.ts';
import {
  attuneItemCommandSchema,
  dawnRechargeCommandSchema,
  dropItemCommandSchema,
  equipItemCommandSchema,
  giveItemCommandSchema,
  grantItemCommandSchema,
  identifyItemCommandSchema,
  buyItemCommandSchema,
  sellItemCommandSchema,
  setMerchantCommandSchema,
  splitCoinsCommandSchema,
  takeItemCommandSchema,
  unequipItemCommandSchema,
  useItemCommandSchema,
} from '../items/commands.ts';
import {
  abandonCraftingCommandSchema,
  startCraftingCommandSchema,
  workDowntimeCommandSchema,
} from '../items/crafting.ts';
import { setWeatherCommandSchema } from '../visual/commands.ts';
import {
  setMapPinsCommandSchema,
  setRouteCommandSchema,
  travelCommandSchema,
} from '../travel/travel.ts';
import { setQuestCommandSchema, setQuestStepCommandSchema } from '../quest/hand-quests.ts';
import { generateChronicleCommandSchema } from '../chronicle/commands.ts';
import { applyAuthoringCommandSchema } from '../authoring/commands.ts';
import {
  addKnowledgeCommandSchema,
  assignCharacterCommandSchema,
  releaseCharacterCommandSchema,
} from '../knowledge/commands.ts';
import {
  endSessionCommandSchema,
  recordMemoryCommandSchema,
  startSessionCommandSchema,
} from '../memory/commands.ts';
import {
  addClueCommandSchema,
  askAboutCommandSchema,
  enterLocationCommandSchema,
  insightCheckCommandSchema,
  showEvidenceCommandSchema,
  examineEntityCommandSchema,
  formHypothesisCommandSchema,
  setDisclosureCommandSchema,
} from '../investigation/commands.ts';
import {
  paintTerrainCommandSchema,
  placeCombatantCommandSchema,
  setFogCommandSchema,
} from '../combat/board-commands.ts';
import {
  addCombatantCommandSchema,
  adjustHitPointsCommandSchema,
  attackCommandSchema,
  commandCreatureCommandSchema,
  delayTurnCommandSchema,
  removeCombatantCommandSchema,
  setInitiativeCommandSchema,
  setLightCommandSchema,
  exposeToHazardCommandSchema,
  castSpellCommandSchema,
  endCombatCommandSchema,
  endTurnCommandSchema,
  makeReadiedAttackCommandSchema,
  moveCombatantCommandSchema,
  spendInspirationCommandSchema,
  setConditionCommandSchema,
  setExhaustionCommandSchema,
  setInspirationCommandSchema,
  startCombatCommandSchema,
  takeActionCommandSchema,
  useCreatureActionCommandSchema,
} from '../combat/commands.ts';
import {
  closeReactionWindowCommandSchema,
  declineReactionCommandSchema,
  useReactionCommandSchema,
} from '../combat/reactions.ts';
import { addObjectCommandSchema } from '../combat/objects.ts';
import { useFeatureCommandSchema } from '../combat/features.ts';
import {
  contagionCourseCommandSchema,
  infectWithContagionCommandSchema,
  inflictMentalStressCommandSchema,
  springTrapCommandSchema,
} from '../combat/toolbox.ts';
import { setStatBlockCommandSchema } from '../combat/stat-block.ts';
import { setClaimCommandSchema } from '../knowledge/claims.ts';
import { setRelationshipCommandSchema } from '../relationships/commands.ts';
import { setCharacterSheetCommandSchema } from '../rules/character-sheet.ts';
import { commandIdSchema, entityIdSchema, sceneIdSchema } from './identifiers.ts';
import {
  advanceWorldTimeCommandSchema,
  changeEntityStatusCommandSchema,
  createEntityCommandSchema,
  entityNameSchema,
  placeEntityCommandSchema,
  updateEntityProfileCommandSchema,
  worldCommandIssue,
} from './world-commands.ts';
import { worldTimeSchema } from './world-time.ts';

export {
  ENTITY_KINDS,
  ENTITY_STATUSES,
  LOCATION_TYPES,
  advanceWorldTimeCommandSchema,
  changeEntityStatusCommandSchema,
  createEntityCommandSchema,
  entityNameSchema,
  placeEntityCommandSchema,
  updateEntityProfileCommandSchema,
  worldCommandIssue,
  type EntityKind,
  type EntityStatus,
  type LocationType,
} from './world-commands.ts';

/** A ready adventure's content key: its quest book and prepared encounters (ADR 0058 §5). */
export const adventureKeySchema = z
  .string()
  .regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/)
  .max(40);

/**
 * World Kernel commands (docs/adr/0007-world-kernel-model-and-event-store.md).
 * Schemas validate shape only; legality is decided by the World Engine.
 * Every object is strict: unknown fields are rejected, never ignored.
 */
const createCampaign = z
  .object({
    type: z.literal('CreateCampaign'),
    name: entityNameSchema,
    worldName: entityNameSchema,
    startsAt: worldTimeSchema,
    /** Play language (ADR 0031); `en` when omitted. */
    language: languageSchema.optional(),
    /**
     * The ready adventure whose quest book and prepared encounters the campaign reads
     * (docs/adr/0058-campaign-content.md §5); Ravenford's when omitted.
     */
    adventure: adventureKeySchema.optional(),
  })
  .strict();

const startScene = z
  .object({
    type: z.literal('StartScene'),
    sceneId: sceneIdSchema.optional(),
    title: z.string().trim().min(1).max(200),
    locationId: entityIdSchema,
  })
  .strict();

const endScene = z.object({ type: z.literal('EndScene'), sceneId: sceneIdSchema }).strict();

const undoCommand = z
  .object({ type: z.literal('UndoCommand'), targetCommandId: commandIdSchema })
  .strict();

export const kernelCommandSchema = z
  .discriminatedUnion('type', [
    createCampaign,
    bootstrapCampaignCommandSchema,
    createEntityCommandSchema,
    placeEntityCommandSchema,
    updateEntityProfileCommandSchema,
    changeEntityStatusCommandSchema,
    startScene,
    endScene,
    advanceWorldTimeCommandSchema,
    undoCommand,
    addKnowledgeCommandSchema,
    recordMemoryCommandSchema,
    startSessionCommandSchema,
    endSessionCommandSchema,
    assignCharacterCommandSchema,
    releaseCharacterCommandSchema,
    setCharacterSheetCommandSchema,
    enterLocationCommandSchema,
    askAboutCommandSchema,
    showEvidenceCommandSchema,
    insightCheckCommandSchema,
    examineEntityCommandSchema,
    formHypothesisCommandSchema,
    addClueCommandSchema,
    setDisclosureCommandSchema,
    setClaimCommandSchema,
    setStatBlockCommandSchema,
    startCombatCommandSchema,
    moveCombatantCommandSchema,
    attackCommandSchema,
    castSpellCommandSchema,
    endTurnCommandSchema,
    takeActionCommandSchema,
    useCreatureActionCommandSchema,
    makeReadiedAttackCommandSchema,
    spendInspirationCommandSchema,
    useFeatureCommandSchema,
    endCombatCommandSchema,
    useReactionCommandSchema,
    declineReactionCommandSchema,
    closeReactionWindowCommandSchema,
    applyAuthoringCommandSchema,
    setRelationshipCommandSchema,
    requestAssetCommandSchema,
    askPortraitCommandSchema,
    startAssetJobCommandSchema,
    completeAssetJobCommandSchema,
    failAssetJobCommandSchema,
    cancelAssetRequestCommandSchema,
    retractAssetCommandSchema,
    approveAssetCommandSchema,
    alignBattleMapCommandSchema,
    setWeatherCommandSchema,
    generateChronicleCommandSchema,
    grantItemCommandSchema,
    equipItemCommandSchema,
    unequipItemCommandSchema,
    useItemCommandSchema,
    giveItemCommandSchema,
    dropItemCommandSchema,
    takeItemCommandSchema,
    splitCoinsCommandSchema,
    setMerchantCommandSchema,
    buyItemCommandSchema,
    sellItemCommandSchema,
    startCraftingCommandSchema,
    abandonCraftingCommandSchema,
    workDowntimeCommandSchema,
    setMapPinsCommandSchema,
    setRouteCommandSchema,
    travelCommandSchema,
    setQuestCommandSchema,
    setQuestStepCommandSchema,
    attuneItemCommandSchema,
    identifyItemCommandSchema,
    dawnRechargeCommandSchema,
    adjustHitPointsCommandSchema,
    setConditionCommandSchema,
    setExhaustionCommandSchema,
    setInspirationCommandSchema,
    addCombatantCommandSchema,
    removeCombatantCommandSchema,
    delayTurnCommandSchema,
    setInitiativeCommandSchema,
    placeCombatantCommandSchema,
    paintTerrainCommandSchema,
    setFogCommandSchema,
    commandCreatureCommandSchema,
    addObjectCommandSchema,
    setLightCommandSchema,
    exposeToHazardCommandSchema,
    springTrapCommandSchema,
    inflictMentalStressCommandSchema,
    infectWithContagionCommandSchema,
    contagionCourseCommandSchema,
    createCharacterCommandSchema,
    rollCharacterAbilityCommandSchema,
    setCampaignOptionsCommandSchema,
  ])
  .superRefine((command, context) => {
    const issue = worldCommandIssue(command);
    if (issue !== null) context.addIssue({ code: 'custom', message: issue });
  });

export type KernelCommand = z.infer<typeof kernelCommandSchema>;
export type KernelCommandType = KernelCommand['type'];
export type KernelCommandOf<T extends KernelCommandType> = Extract<KernelCommand, { type: T }>;

export const KERNEL_COMMAND_TYPES = [
  'CreateCampaign',
  'BootstrapCampaign',
  'CreateEntity',
  'PlaceEntity',
  'UpdateEntityProfile',
  'ChangeEntityStatus',
  'StartScene',
  'EndScene',
  'AdvanceWorldTime',
  'UndoCommand',
  'AddKnowledge',
  'AssignCharacter',
  'ReleaseCharacter',
  'RecordMemory',
  'StartSession',
  'EndSession',
  'SetCharacterSheet',
  'EnterLocation',
  'AskAbout',
  'ShowEvidence',
  'InsightCheck',
  'ExamineEntity',
  'FormHypothesis',
  'AddClue',
  'SetDisclosure',
  'SetClaim',
  'SetStatBlock',
  'StartCombat',
  'MoveCombatant',
  'Attack',
  'CastSpell',
  'UseCreatureAction',
  'EndTurn',
  'TakeAction',
  'MakeReadiedAttack',
  'SpendInspiration',
  'UseFeature',
  'EndCombat',
  'UseReaction',
  'DeclineReaction',
  'CloseReactionWindow',
  'ApplyAuthoring',
  'SetRelationship',
  'RequestAsset',
  'StartAssetJob',
  'CompleteAssetJob',
  'FailAssetJob',
  'CancelAssetRequest',
  'RetractAsset',
  'ApproveAsset',
  'AlignBattleMap',
  'SetWeather',
  'GenerateChronicle',
  'GrantItem',
  'EquipItem',
  'UnequipItem',
  'UseItem',
  'GiveItem',
  'DropItem',
  'TakeItem',
  'SplitCoins',
  'SetMerchant',
  'BuyItem',
  'SellItem',
  'StartCrafting',
  'AbandonCrafting',
  'WorkDowntime',
  'SetMapPins',
  'SetRoute',
  'Travel',
  'SetQuest',
  'SetQuestStep',
  'AttuneItem',
  'IdentifyItem',
  'DawnRecharge',
  'AdjustHitPoints',
  'SetCondition',
  'SetExhaustion',
  'SetInspiration',
  'AddCombatant',
  'RemoveCombatant',
  'DelayTurn',
  'SetInitiative',
  'PlaceCombatant',
  'PaintTerrain',
  'SetFog',
  'CommandCreature',
  'AddObject',
  'SetLight',
  'ExposeToHazard',
  'SpringTrap',
  'InflictMentalStress',
  'InfectWithContagion',
  'ContagionCourse',
  'CreateCharacter',
  'RollCharacterAbility',
  'SetCampaignOptions',
  'AskPortrait',
] as const satisfies readonly KernelCommandType[];

export const kernelCommandTypeSchema = z.enum(KERNEL_COMMAND_TYPES);

/** Compile-time guard: every command in the union is listed above. */
type AssertNever<T extends never> = T;
export type KernelCommandTypesAreExhaustive = AssertNever<
  Exclude<KernelCommandType, (typeof KERNEL_COMMAND_TYPES)[number]>
>;
