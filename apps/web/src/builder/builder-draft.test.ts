import { characterChoicesSchema } from '@ltw/contracts';
import { describe, expect, it } from 'vitest';

import {
  EMPTY_DRAFT,
  choicesOf,
  initiateList,
  previewChoices,
  type Draft,
} from './builder-draft.ts';

describe('editing an unfinished character', () => {
  it('keeps out-of-order equipment and a half-chosen feat in the draft while the server checks the rest', () => {
    const draft: Draft = {
      ...EMPTY_DRAFT,
      classId: 'bard',
      speciesId: 'dwarf',
      backgroundId: 'acolyte',
      equipment: { classOption: 'A', backgroundOption: 'A', picks: ['', 'srd-amulet-holy-symbol'] },
      magicInitiate: { list: 'cleric', ability: 'wis', cantrips: ['guidance'], spell: '' },
    };
    const preview = previewChoices(draft);
    expect(characterChoicesSchema.safeParse(preview).success).toBe(true);
    expect(preview?.equipment.picks).toEqual([]);
    expect(preview?.magicInitiate).toBeUndefined();
    expect(choicesOf(draft)?.equipment.picks[1]).toBe('srd-amulet-holy-symbol');
    expect(choicesOf(draft)?.magicInitiate?.cantrips).toEqual(['guidance']);

    const complete: Draft = {
      ...draft,
      equipment: {
        ...draft.equipment,
        picks: ['srd-flute-musical-instrument', 'srd-amulet-holy-symbol'],
      },
      magicInitiate: {
        list: 'cleric',
        ability: 'wis',
        cantrips: ['guidance', 'sacred-flame'],
        spell: 'bless',
      },
    };
    expect(previewChoices(complete)).toEqual(choicesOf(complete));
    expect(previewChoices(EMPTY_DRAFT)).toBeNull();
  });

  it('uses the prescribed spell list, including the cards returned by older Russian tables', () => {
    const featId = 'magic-initiate';
    expect(initiateList({ featId, feat: 'Посвящённый в магию (Жрец)' })).toBe('cleric');
    expect(initiateList({ featId, feat: 'Magic Initiate (Druid)' })).toBe('druid');
    expect(initiateList({ featId, feat: 'Посвящённый в магию', magicInitiateList: 'wizard' })).toBe(
      'wizard',
    );
    expect(initiateList({ featId: 'skilled', feat: 'Умелый' })).toBeUndefined();
  });
});
