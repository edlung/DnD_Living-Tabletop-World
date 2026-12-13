import { SKILLS, type Check } from '@ltw/contracts';
import { useContext } from 'react';

import { SkillEngraving } from '../character/skill-engraving.tsx';
import { CampaignThemeContext } from '../visual/campaign-themes/index.ts';
import { Glyph } from '../visual/glyph.tsx';
import { ABILITY_GLYPHS } from '../visual/glyph-map.ts';

export const checkAbility = (check: Check) =>
  check.kind === 'skill' ? SKILLS[check.skill] : check.ability;

export function CheckIcon({ check }: { readonly check: Check }) {
  const lighthouse = useContext(CampaignThemeContext) === 'lighthouse';
  return lighthouse && check.kind === 'skill' ? (
    <SkillEngraving skill={check.skill} />
  ) : (
    <Glyph name={ABILITY_GLYPHS[checkAbility(check)]} />
  );
}
