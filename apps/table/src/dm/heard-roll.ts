import type { Ability, Campaign, Check } from '../data.ts';
import type { PublicRoll } from '../link.ts';
import { ABILITY, SKILLS } from '../words.ts';
import type { Leaf } from './leaves.ts';

/**
 * A player's roll in the DM's words (playtest 2026-12-09, finding 11): who rolled what and the
 * total — and, when it is the check of the scene the book is open at, the difficulty and whether
 * it is met. Kept in the tray's log and said in a toast; never sent anywhere (the difficulty is
 * the DM's).
 */
export function heardWords(roll: PublicRoll, check: Check | null | undefined): string {
  const [name = '', kind = ''] = (roll.who ?? '').split(' · ');
  const title = roll.title ?? roll.result.label;
  const what = kind && kind !== 'проверка' ? `${title} (${kind})` : title;
  const said = `${name ? `${name} · ` : ''}${what}: ${String(roll.result.total)}`;
  const way = (check?.options ?? []).find((option) => {
    if (!option.dc) return false;
    const { kind: wanted, skill, ability } = option.check;
    if (wanted === 'skill') return !kind && SKILLS[skill ?? '']?.name === title;
    const named = ability && ability in ABILITY ? ABILITY[ability as Ability].name : null;
    return named === title && kind === (wanted === 'save' ? 'спасбросок' : 'проверка');
  });
  if (!way?.dc) return said;
  return `${said} против Сл ${String(way.dc)} — ${roll.result.total >= way.dc ? 'успех' : 'провал'}`;
}

/** The check of the scene a leaf is, if it is a scene with one. */
export function checkAt(campaign: Campaign, leaf: Leaf): Check | null | undefined {
  if (leaf.kind !== 'scene') return null;
  return campaign.chapters.find((c) => c.number === leaf.chapter)?.pages[leaf.page]?.check;
}

/**
 * A roll heard from a phone: into the tray's log and onto the open scene's «Бросок» step. Answers
 * the words, for the book's toast.
 */
export function heardRoll(
  root: HTMLElement,
  tray: { heard: (total: number, words: string) => string },
  roll: PublicRoll,
  check: Check | null | undefined,
): string {
  const words = tray.heard(roll.result.total, heardWords(roll, check));
  const line = root.querySelector<HTMLElement>('.step-heard');
  if (line) {
    line.hidden = false;
    line.textContent = words;
  }
  return words;
}
