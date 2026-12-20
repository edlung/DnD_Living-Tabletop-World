/** Pictures for the heroes' weapons and spells: the product's GPT UI kit (decorative art only). */
export const WEAPON_ART: Readonly<Record<string, string>> = {
  longsword: 'items/arming-sword',
  handaxe: 'items/woodcutter-hatchet',
  rapier: 'items/duelist-rapier',
  shortbow: 'weapons/shortbow',
  quarterstaff: 'items/ash-staff',
  // The builds' weapons (offline Stage 1631).
  battleaxe: 'items/guard-battleaxe',
  warhammer: 'items/smith-warhammer',
  mace: 'items/flanged-mace',
  shortsword: 'items/ranger-shortsword',
  dagger: 'weapons/dagger',
  longbow: 'weapons/longbow',
  'light-crossbow': 'items/guard-crossbow',
  spear: 'items/boar-spear',
  unarmed: 'kinds/class-monk',
};
/** A thing a hero already has that is the armour or the shield of the build. */
export const OWN_ARMOR =
  /куртк|доспех|кольчуг|латы|кирас|жилет|фартук|пальто|шинел|мундир|камзол|накидк|одежд|плащ/i;
export const OWN_SHIELD = /(^|[^а-яё])щит/i;
export const SPELL_ART = new Set(['healing-word', 'detect-magic', 'misty-step']);
