import type { Leaf } from '../../dm/leaves.ts';
import type { Desk } from './desk.ts';
import type { Part } from './script.ts';

/** What lies open in the story, asked of the desk alone: no browser is needed for it. */
export const leafAt = (desk: Desk, index = desk.ui.index): Leaf =>
  desk.leaves[index] ?? { kind: 'title' };

export const spreadOf = (desk: Desk, index: number): readonly (readonly Part[])[] =>
  desk.pages.get(index) ?? [[]];
