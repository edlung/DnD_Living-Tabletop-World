import type { Skill } from '@ltw/contracts';
import { useContext, type CSSProperties } from 'react';

import { CampaignThemeContext } from '../visual/campaign-themes/index.ts';

/** Nine engraved printer's marks per plate, in reading order. */
const MARK = {
  athletics: 0,
  acrobatics: 1,
  'sleight-of-hand': 2,
  stealth: 3,
  arcana: 4,
  history: 5,
  investigation: 6,
  nature: 7,
  religion: 8,
  'animal-handling': 9,
  insight: 10,
  medicine: 11,
  perception: 12,
  survival: 13,
  deception: 14,
  intimidation: 15,
  performance: 16,
  persuasion: 17,
} as const satisfies Record<Skill, number>;

export function SkillEngraving({ skill }: { readonly skill: Skill }) {
  const lighthouse = useContext(CampaignThemeContext) === 'lighthouse';
  if (!lighthouse) return null;
  const mark = MARK[skill];
  const position = `${(mark % 3) * 50}% ${Math.floor((mark % 9) / 3) * 50}%`;
  return (
    <span
      aria-hidden="true"
      className="skill-engraving"
      data-skill={skill}
      data-plate={mark < 9 ? 'first' : 'second'}
      style={{ '--skill-position': position } as CSSProperties}
    />
  );
}
